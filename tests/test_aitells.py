import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import aitells  # noqa: E402

SAMPLE = ("In today's fast-paced world, teams must leverage robust tooling to delve into data. "
          "It is not just a tool but a whole way of working. Moreover, the seamless workflow elevates the team. "
          "This comprehensive approach underscores one point: we can navigate the complexities and foster trust. "
          "I hope this helps.")


class TestScan(unittest.TestCase):
    def test_finds_several(self):
        self.assertGreaterEqual(len(aitells.scan(SAMPLE)["hits"]), 8)

    def test_finds_leverage(self):
        self.assertTrue(any(g["id"] == "leverage" for g in aitells.scan(SAMPLE)["groups"]))

    def test_finds_not_just(self):
        self.assertTrue(any(g["id"] == "not-just" for g in aitells.scan(SAMPLE)["groups"]))

    def test_finds_sign_off(self):
        self.assertTrue(any(g["id"] == "hope-helps" for g in aitells.scan(SAMPLE)["groups"]))

    def test_line_numbers(self):
        self.assertEqual(aitells.scan("one\ntwo\ndelve here")["hits"][0]["line"], 3)

    def test_clean_text(self):
        self.assertEqual(aitells.scan("We fixed the login bug and shipped it on Monday.")["hits"], [])

    def test_short_text_not_judged(self):
        self.assertEqual(aitells.scan("We leverage this.")["verdict"], "too-short")

    def test_heavy_text(self):
        self.assertEqual(aitells.scan(SAMPLE + " " + SAMPLE)["verdict"], "many")

    def test_word_count(self):
        self.assertEqual(aitells.words("one, two. three!"), 3)

    def test_empty(self):
        result = aitells.scan("")
        self.assertEqual(result["hits"], [])
        self.assertEqual(result["words"], 0)

    def test_rules_complete(self):
        for rule in aitells.RULES:
            self.assertEqual(len(rule), 4)
            self.assertTrue(rule[0] and rule[1] and rule[2] and rule[3])

    def test_no_match_inside_a_word(self):
        self.assertEqual(aitells.scan("The leverager came.")["hits"], [])

    def test_counts_repeat(self):
        result = aitells.scan("We leverage this. Then we leverage that.")
        group = [g for g in result["groups"] if g["id"] == "leverage"][0]
        self.assertEqual(group["count"], 2)

    def test_cli(self):
        import io
        import tempfile
        from contextlib import redirect_stdout
        with tempfile.NamedTemporaryFile("w", suffix=".md", delete=False) as fh:
            fh.write(SAMPLE)
            path = fh.name
        out = io.StringIO()
        with redirect_stdout(out):
            code = aitells.main([path])
        os.unlink(path)
        self.assertEqual(code, 0)
        self.assertIn("per 1000 words", out.getvalue())
        self.assertIn("plainer", out.getvalue())


if __name__ == "__main__":
    unittest.main(verbosity=2)
