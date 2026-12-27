import sys
import tempfile
import unittest
from pathlib import Path

import torch
from transformers import AutoConfig, AutoModel

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from manyworld_loom import ManyworldConfig, ManyworldForCausalLM


class ManyworldTests(unittest.TestCase):
    def setUp(self):
        torch.manual_seed(7)
        self.config = ManyworldConfig(vocab_size=19, hidden_size=8, num_heads=2,
                                      num_layers=1, max_position_embeddings=8)
        self.model = ManyworldForCausalLM(self.config).eval()
        self.ids = torch.tensor([[1, 2, 3], [4, 5, 6]])

    def test_no_change_exact_baseline_and_original_weights(self):
        before = {k: v.clone() for k, v in self.model.state_dict().items()}
        with torch.no_grad():
            result = self.model(self.ids, route_override=0)
        torch.testing.assert_close(result["logits"], result["baseline_logits"], rtol=0, atol=0)
        self.assertEqual(result["receipt"]["selected"], [["unchanged"] * 3] * 2)
        for key, value in before.items():
            torch.testing.assert_close(value, self.model.state_dict()[key], rtol=0, atol=0)

    def test_model_selects_route_and_override_is_reversible(self):
        with torch.no_grad():
            self.model.router.weight.zero_()
            self.model.router.bias.copy_(torch.tensor([0., 2., 0.]))
            proposed = self.model(self.ids)
            baseline = self.model(self.ids, route_override=0)
            second = self.model(self.ids, route_override=2)
        self.assertEqual(proposed["receipt"]["selected"], [["path_a"] * 3] * 2)
        self.assertFalse(torch.equal(proposed["logits"], baseline["logits"]))
        self.assertFalse(torch.equal(second["logits"], baseline["logits"]))
        torch.testing.assert_close(proposed["baseline_logits"], baseline["logits"], rtol=0, atol=0)

    def test_versioned_config_and_checkpoint_roundtrip(self):
        with tempfile.TemporaryDirectory() as directory:
            self.model.save_pretrained(directory, safe_serialization=False)
            reloaded = ManyworldForCausalLM.from_pretrained(directory).eval()
            with torch.no_grad():
                expected = self.model(self.ids, route_override=1)["logits"]
                actual = reloaded(self.ids, route_override=1)["logits"]
            torch.testing.assert_close(expected, actual, rtol=0, atol=0)
            self.assertEqual(reloaded.config.routing_version, 1)

    def test_invalid_route_and_padding_rejected(self):
        with self.assertRaises(ValueError):
            self.model(self.ids, route_override=3)
        with self.assertRaises(ValueError):
            self.model(self.ids, attention_mask=torch.tensor([[1, 1, 0], [1, 1, 1]]))

    def test_future_token_cannot_change_earlier_route_or_logits(self):
        altered = self.ids.clone()
        altered[:, -1] = 7
        with torch.no_grad():
            first = self.model(self.ids)
            second = self.model(altered)
        torch.testing.assert_close(first["route_logits"][:, :-1], second["route_logits"][:, :-1])
        torch.testing.assert_close(first["logits"][:, :-1], second["logits"][:, :-1])


if __name__ == "__main__":
    unittest.main()
