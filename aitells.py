#!/usr/bin/env python3
"""aitells: find the phrases that make writing sound like a chat model.

Reads a text file (or standard input), finds the words and shapes that models
reach for, and prints each one with the line it is on, why it stands out and a
plainer word to use instead. It is a style list, not a detector: it can flag a
phrase a careful writer used on purpose, and it cannot tell you who wrote
anything.

    python3 aitells.py draft.md
    cat draft.md | python3 aitells.py
    python3 aitells.py draft.md --quiet      # only the summary line
"""

import argparse
import re
import sys

RULES = [
    ('delve', r'\bdelve(s|d| into)?\b', 'a word almost nobody uses in speech, and models love it', 'look at, go into'),
    ('leverage', r'\bleverag(e|es|ed|ing)\b', 'business filler for "use"', 'use'),
    ('seamless', r'\bseamless(ly)?\b', 'a claim, not a description', 'works without fuss'),
    ('robust', r'\brobust(ly)?\b', 'says nothing you can check', 'reliable, or say what it survives'),
    ('comprehensive', r'\bcomprehensive(ly)?\b', 'usually a promise the text does not keep', 'complete, or say what it covers'),
    ('holistic', r'\bholistic(ally)?\b', 'jargon that hides a missing point', 'say the parts'),
    ('pivotal', r'\bpivotal\b', 'inflated "important"', 'important, or say what changed'),
    ('underscore', r'\bunderscor(e|es|ed|ing)\b', 'inflated "shows"', 'shows'),
    ('garner', r'\bgarner(s|ed|ing)?\b', 'inflated "got"', 'got'),
    ('elevate', r'\belevat(e|es|ed|ing)\b', 'marketing verb where "improve" or "raise" works', 'improve, raise'),
    ('foster', r'\bfoster(s|ed|ing)?\b', 'vague "help grow"', 'help, encourage'),
    ('navigate', r'\bnavigat(e|es|ed|ing)\b', 'metaphor for "deal with"', 'deal with, handle'),
    ('realm', r'\brealm\b', 'decorative "area"', 'area, field'),
    ('tapestry', r'\btapestry\b', 'the classic model metaphor', 'say what you mean'),
    ('testament', r'\b(a|is a) testament to\b', 'inflated "shows"', 'shows'),
    ('not-just', r'\bnot just\b[^.!?\n]{1,80}?\bbut\b', 'the "not just X, but Y" shape models reach for', 'say the one thing plainly'),
    ('fast-paced', r'\bin today\'?s fast-paced\b', 'an opening that says nothing', 'start with the point'),
    ('ever-evolving', r'\bever-(evolving|changing)\b', 'filler', 'changing'),
    ('dive-in', r'\b(let\'?s dive in|dive into)\b', 'chat framing, not writing', 'start with'),
    ('hope-helps', r'\bi hope this helps\b', 'chat sign-off pasted into a document', 'cut it'),
    ('as-an-ai', r'\bas an ai( language model)?\b', 'the model talking about itself', 'cut it'),
    ('moreover', r'(^|[.!?]\s+)(moreover|furthermore|additionally)\b', 'a linking word models overuse at the start of a sentence', 'and, also, or nothing'),
    ('crucial', r'\bcrucial(ly)?\b', 'overused intensifier', 'needed, or say why'),
    ('showcase', r'\bshowcas(e|es|ed|ing)\b', 'inflated "shows"', 'shows'),
    ('groundbreaking', r'\bgroundbreaking\b', 'a claim, not a description', 'say what is new'),
    ('game-changer', r'\bgame[- ]chang(er|ing)\b', 'a claim, not a description', 'say what changed'),
    ('in-conclusion', r'\bin conclusion\b', 'school-essay padding', 'cut it, or just conclude'),]

WORD_RE = re.compile(r"[A-Za-z']+")

VERDICT_TEXT = {
    "too-short": "Too short to say anything. A handful of words cannot show a style.",
    "clean": "No phrase from the list turned up.",
    "few": "A few, which any writer can hit by accident.",
    "some": "Enough that a reader might notice the pattern.",
    "many": "This reads the way a chat model writes.",
}


def words(text):
    return len(WORD_RE.findall(text or ""))


def scan(text):
    source = "" if text is None else str(text)
    hits = []
    for rule_id, pattern, why, plainer in RULES:
        for match in re.finditer(pattern, source, re.IGNORECASE):
            hits.append({
                "id": rule_id,
                "phrase": match.group(0).strip(),
                "why": why,
                "plainer": plainer,
                "line": source.count("\n", 0, match.start()) + 1,
                "index": match.start(),
            })

    hits.sort(key=lambda h: h["index"])

    total = words(source)
    per1000 = round((len(hits) / total) * 1000, 1) if total else 0.0

    groups = {}
    for hit in hits:
        group = groups.setdefault(hit["id"], {
            "id": hit["id"], "phrase": hit["phrase"], "why": hit["why"],
            "plainer": hit["plainer"], "count": 0, "lines": [],
        })
        group["count"] += 1
        if hit["line"] not in group["lines"]:
            group["lines"].append(hit["line"])

    ordered = sorted(groups.values(), key=lambda g: -g["count"])

    if total < 40:
        verdict = "too-short"
    elif not hits:
        verdict = "clean"
    elif per1000 <= 2:
        verdict = "few"
    elif per1000 <= 6:
        verdict = "some"
    else:
        verdict = "many"

    return {
        "hits": hits,
        "groups": ordered,
        "words": total,
        "per1000": per1000,
        "verdict": verdict,
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description="Find the phrases that make writing sound like a chat model.")
    ap.add_argument("file", nargs="?", help="file to read (default: standard input)")
    ap.add_argument("--quiet", action="store_true", help="print only the summary")
    args = ap.parse_args(argv)

    if args.file:
        try:
            with open(args.file, "r", encoding="utf-8", errors="replace") as fh:
                text = fh.read()
        except OSError as exc:
            print("cannot read %s: %s" % (args.file, exc), file=sys.stderr)
            return 2
    else:
        text = sys.stdin.read()

    result = scan(text)

    print("%d words · %d hits · %.1f per 1000 words" % (result["words"], len(result["hits"]), result["per1000"]))
    print(VERDICT_TEXT[result["verdict"]])
    print("")

    if not args.quiet:
        for group in result["groups"]:
            lines = ", ".join(str(n) for n in group["lines"][:6])
            print('  %-22s x%d  line %s' % (group["phrase"], group["count"], lines))
            print("      why: %s" % group["why"])
            print("      plainer: %s" % group["plainer"])
        if result["hits"]:
            print("")
            print("A style list, not a detector: a careful writer can use these on purpose, and this cannot say who wrote anything.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
