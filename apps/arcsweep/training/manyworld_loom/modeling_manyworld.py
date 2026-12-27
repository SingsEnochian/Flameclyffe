"""Small, local-only causal LM laboratory. No checkpoint download or training is implied."""
import torch
from torch import nn
from transformers import PreTrainedModel

from .configuration_manyworld import ManyworldConfig


class ManyworldForCausalLM(PreTrainedModel):
    config_class = ManyworldConfig

    def __init__(self, config):
        super().__init__(config)
        self.tokens = nn.Embedding(config.vocab_size, config.hidden_size)
        self.positions = nn.Embedding(config.max_position_embeddings, config.hidden_size)
        layer = nn.TransformerEncoderLayer(config.hidden_size, config.num_heads,
                                           dim_feedforward=4 * config.hidden_size,
                                           dropout=0, batch_first=True)
        self.base = nn.TransformerEncoder(layer, config.num_layers)
        self.router = nn.Linear(config.hidden_size, 3)
        self.paths = nn.ModuleList([nn.Linear(config.hidden_size, config.hidden_size)
                                    for _ in range(2)])
        self.lm_head = nn.Linear(config.hidden_size, config.vocab_size, bias=False)
        self.post_init()

    def forward(self, input_ids, attention_mask=None, labels=None, route_override=None):
        if input_ids.ndim != 2 or input_ids.shape[1] == 0:
            raise ValueError("input_ids must be a nonempty [batch, sequence] tensor")
        batch, length = input_ids.shape
        if length > self.config.max_position_embeddings:
            raise ValueError("sequence exceeds configured positions")
        if attention_mask is not None and (attention_mask.shape != input_ids.shape or
                                           not torch.all(attention_mask == 1)):
            raise ValueError("routing v1 accepts only unpadded sequences")
        positions = torch.arange(length, device=input_ids.device)
        hidden = self.tokens(input_ids) + self.positions(positions)[None, :, :]
        causal = torch.triu(torch.ones(length, length, device=input_ids.device,
                                      dtype=torch.bool), diagonal=1)
        baseline = self.base(hidden, mask=causal)
        # Each token's decision sees only its causal prefix.
        route_logits = self.router(baseline)
        proposed = route_logits.argmax(dim=-1)
        if route_override is None:
            selected = proposed
        else:
            if route_override not in (0, 1, 2):
                raise ValueError("route_override must be 0, 1, or 2")
            selected = torch.full_like(proposed, route_override)
        routed = baseline.clone()
        for route, path in enumerate(self.paths, start=1):
            chosen = selected == route
            if chosen.any():
                routed[chosen] = baseline[chosen] + path(baseline[chosen])
        logits = self.lm_head(routed)
        baseline_logits = self.lm_head(baseline)
        loss = None
        if labels is not None:
            if labels.shape != input_ids.shape:
                raise ValueError("labels must match input_ids")
            loss = nn.functional.cross_entropy(logits[:, :-1].reshape(-1, self.config.vocab_size),
                                               labels[:, 1:].reshape(-1), ignore_index=-100)
        return {"loss": loss, "logits": logits, "baseline_logits": baseline_logits,
                "route_logits": route_logits, "proposed_routes": proposed,
                "selected_routes": selected,
            "receipt": {"routing_version": self.config.routing_version,
                            "route_names": self.config.route_names,
                            "selected": [[self.config.route_names[i] for i in row] for row in selected.tolist()],
                            "baseline_is_recoverable": True}}
