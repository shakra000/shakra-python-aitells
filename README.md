# aitells: the phrases that make writing sound like a chat model

أداة بتلاقي الكلمات والأشكال اللي بتخلّي النص يبان مكتوب من شات ذكاء اصطناعي، وبتعطي كلمة أبسط بدال كل وحدة.

Paste a draft and see the words and shapes that make it read like an AI chat answer, with the line it is on, why it stands out, and a plainer word to use instead. A style list, not a detector.

**[Try it in the browser](https://shakra000.github.io/shakra-python-aitells/)** — nothing is uploaded, no account, no key.

## Use it

```bash
python3 aitells.py draft.md
cat draft.md | python3 aitells.py
python3 aitells.py draft.md --quiet      # only the summary line
```

Output: word count, hits, hits per 1000 words, a one line verdict, then each phrase with the line number, the reason, and a plainer option.

```text
412 words · 9 hits · 21.8 per 1000 words
This reads the way a chat model writes.

  leverage               x2  line 3, 9
      why: business filler for "use"
      plainer: use
  delve                  x1  line 3
      why: a word almost nobody uses in speech, and models love it
      plainer: look at, go into
```

## What it looks for

Words like *delve*, *leverage*, *seamless*, *robust*, *comprehensive*, *holistic*, *pivotal*, *underscore*, *garner*, *elevate*, *foster*, *navigate*, *showcase*, *groundbreaking*; shapes like "not just X, but Y", "in today's fast-paced world", "it's important to note"; chat leftovers like "let's dive in", "I hope this helps", "as an AI language model"; and the sentence openers *moreover*, *furthermore*, *additionally*.

## What this does not do

- It is a list of phrases, not a detector. It cannot say whether a person or a model wrote a text, and it never claims to.
- It can be wrong about a single word: "robust" in a statistics paper and "crucial" in a safety note are ordinary words.
- The list dates. These are the phrases that read as machine-written now.
- Short texts are not judged at all: under about forty words a single hit proves nothing.
- It does not rewrite your text. Rewriting is your judgement about what you meant.

## Tests

```bash
python3 tests/test_aitells.py    # the command line tool
node tests/tells.test.cjs        # the same rules in the page
```

## Licence

MIT. Copyright (c) 2026 Majida Shakra.
