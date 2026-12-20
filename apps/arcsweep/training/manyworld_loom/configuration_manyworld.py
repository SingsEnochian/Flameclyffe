from transformers import PreTrainedConfig


class ManyworldConfig(PreTrainedConfig):
    model_type = "wayglass_manyworld_lite"

    def __init__(self, vocab_size=128, hidden_size=32, num_heads=4,
                 num_layers=2, max_position_embeddings=128, route_names=None,
                 routing_version=1, **kwargs):
        route_names = ["unchanged", "path_a", "path_b"] if route_names is None else route_names
        if route_names != ["unchanged", "path_a", "path_b"]:
            raise ValueError("routing v1 requires unchanged, path_a, path_b")
        if hidden_size <= 0 or hidden_size % num_heads or num_layers <= 0:
            raise ValueError("invalid transformer dimensions")
        if routing_version != 1:
            raise ValueError("unsupported routing version")
        self.vocab_size = vocab_size
        self.hidden_size = hidden_size
        self.num_heads = num_heads
        self.num_layers = num_layers
        self.max_position_embeddings = max_position_embeddings
        self.route_names = list(route_names)
        self.routing_version = routing_version
        super().__init__(**kwargs)
