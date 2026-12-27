"""Dependency-free unit checks for the GABERIL-001 exploratory adapter."""
import unittest
from phrase_probe import analyse, extract_phrases

class PhraseProbeTests(unittest.TestCase):
    def test_preserves_phrase_groups(self):
        groups = extract_phrases("ka nu: ka mi, nu mi")
        self.assertEqual([g["tokens"] for g in groups],
                         [["ka", "nu"], ["ka", "mi"], ["nu", "mi"]])
        self.assertTrue(all(g["meaning"] is None for g in groups))

    def test_repeated_word_not_meaning(self):
        r = analyse("ka nu: ka mi")
        self.assertEqual(r["metrics"]["repeated_forms"], {"ka": 2})
        self.assertEqual(r["metrics"]["repeated_bigrams"], {})
        self.assertEqual(r["status"], "exploratory_only")

    def test_repeated_bigram(self):
        r = analyse("ka nu ka nu")
        self.assertEqual(r["metrics"]["repeated_bigrams"], {"ka nu": 2})

    def test_empty(self):
        r = analyse("...")
        self.assertEqual(r["metrics"]["token_count"], 0)
        self.assertIsNone(r["metrics"]["type_token_ratio"])

    def test_order_and_spans(self):
        text = "A bc: D e"
        groups = analyse(text)["phrase_ir"]
        self.assertEqual([text[g["span"][0]:g["span"][1]].strip() for g in groups],
                         ["A bc", "D e"])

if __name__ == "__main__":
    unittest.main()
