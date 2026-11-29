"""Rule-based pronunciation fallback (no torch). Run: npm run engine:test"""
import unittest

from kittenvoice_engine.lean import light_g2p, spell

LEX = {"click": "klˈɪk", "effect": "əfˈɛkt", "use": "jˈus", "kitten": "kˈɪtən", "voice": "vˈYs",
       "kite": "kˈIt", "web": "wˈɛb", "pack": "pˈæk", "parse": "pˈɑɹs", "response": "ɹəspˈɑns"}
look = lambda w: LEX.get(w.lower())


class LightG2P(unittest.TestCase):
    def test_camel_case_parts(self):
        self.assertEqual(light_g2p("useEffect", look), "jˈus əfˈɛkt")
        self.assertEqual(light_g2p("KittenVoice", look), "kˈɪtən vˈYs")
        self.assertEqual(light_g2p("parseHTTPResponse", look), "pˈɑɹs " + spell("http") + " ɹəspˈɑns")

    def test_initialisms_and_vowelless_are_spelled(self):
        self.assertEqual(light_g2p("pnpm", look), spell("pnpm"))
        self.assertEqual(light_g2p("API", look), spell("api"))

    def test_compounds_split_into_dictionary_words(self):
        self.assertEqual(light_g2p("webpack", look), "wˈɛb pˈæk")
        self.assertEqual(light_g2p("dblclick", look), spell("dbl") + " klˈɪk")

    def test_rhyme_borrowing(self):
        self.assertEqual(light_g2p("vite", look), "vˈIt")
        self.assertEqual(light_g2p("Chromwell", {**LEX, "tom": "tˈɑm", "well": "wˈɛl"}.get), "kɹˈɑm wˈɛl")

    def test_never_empty_and_never_imports_torch(self):
        import sys
        self.assertTrue(light_g2p("xyzzyqqq", look))
        self.assertNotIn("torch", {k for k, v in sys.modules.items() if v is not None})


if __name__ == "__main__":
    unittest.main()
