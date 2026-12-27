/* tells.js: find the phrases that make writing sound like a chat model.
   Pure functions, no DOM: the same file runs in the page and in the tests. */
(function (root) {
  var RULES = [
    { id: 'delve', pattern: /\bdelve(s|d| into)?\b/gi, why: 'a word almost nobody uses in speech, and models love it', plainer: 'look at, go into' },
    { id: 'leverage', pattern: /\bleverag(e|es|ed|ing)\b/gi, why: 'business filler for "use"', plainer: 'use' },
    { id: 'seamless', pattern: /\bseamless(ly)?\b/gi, why: 'a claim, not a description', plainer: 'works without fuss' },
    { id: 'robust', pattern: /\brobust(ly)?\b/gi, why: 'says nothing you can check', plainer: 'reliable, or say what it survives' },
    { id: 'comprehensive', pattern: /\bcomprehensive(ly)?\b/gi, why: 'usually a promise the text does not keep', plainer: 'complete, or say what it covers' },
    { id: 'holistic', pattern: /\bholistic(ally)?\b/gi, why: 'jargon that hides a missing point', plainer: 'say the parts' },
    { id: 'pivotal', pattern: /\bpivotal\b/gi, why: 'inflated "important"', plainer: 'important, or say what changed' },
    { id: 'underscore', pattern: /\bunderscor(e|es|ed|ing)\b/gi, why: 'inflated "shows"', plainer: 'shows' },
    { id: 'garner', pattern: /\bgarner(s|ed|ing)?\b/gi, why: 'inflated "got"', plainer: 'got' },
    { id: 'elevate', pattern: /\belevat(e|es|ed|ing)\b/gi, why: 'marketing verb where "improve" or "raise" works', plainer: 'improve, raise' },
    { id: 'foster', pattern: /\bfoster(s|ed|ing)?\b/gi, why: 'vague "help grow"', plainer: 'help, encourage' },
    { id: 'navigate', pattern: /\bnavigat(e|es|ed|ing)\b/gi, why: 'metaphor for "deal with"', plainer: 'deal with, handle' },
    { id: 'realm', pattern: /\brealm\b/gi, why: 'decorative "area"', plainer: 'area, field' },
    { id: 'tapestry', pattern: /\btapestry\b/gi, why: 'the classic model metaphor', plainer: 'say what you mean' },
    { id: 'testament', pattern: /\b(a|is a) testament to\b/gi, why: 'inflated "shows"', plainer: 'shows' },
    { id: 'not-just', pattern: /\bnot just\b[^.!?\n]{1,80}?\bbut\b/gi, why: 'the "not just X, but Y" shape models reach for', plainer: 'say the one thing plainly' },
    { id: 'fast-paced', pattern: /\bin today'?s fast-paced\b/gi, why: 'an opening that says nothing', plainer: 'start with the point' },
    { id: 'ever-evolving', pattern: /\bever-(evolving|changing)\b/gi, why: 'filler', plainer: 'changing' },
    { id: 'dive-in', pattern: /\b(let'?s dive in|dive into)\b/gi, why: 'chat framing, not writing', plainer: 'start with' },
    { id: 'hope-helps', pattern: /\bi hope this helps\b/gi, why: 'chat sign-off pasted into a document', plainer: 'cut it' },
    { id: 'as-an-ai', pattern: /\bas an ai( language model)?\b/gi, why: 'the model talking about itself', plainer: 'cut it' },
    { id: 'moreover', pattern: /(^|[.!?]\s+)(moreover|furthermore|additionally)\b/gi, why: 'a linking word models overuse at the start of a sentence', plainer: 'and, also, or nothing' },
    { id: 'crucial', pattern: /\bcrucial(ly)?\b/gi, why: 'overused intensifier', plainer: 'needed, or say why' },
    { id: 'showcase', pattern: /\bshowcas(e|es|ed|ing)\b/gi, why: 'inflated "shows"', plainer: 'shows' },
    { id: 'groundbreaking', pattern: /\bgroundbreaking\b/gi, why: 'a claim, not a description', plainer: 'say what is new' },
    { id: 'game-changer', pattern: /\bgame[- ]chang(er|ing)\b/gi, why: 'a claim, not a description', plainer: 'say what changed' },
    { id: 'in-conclusion', pattern: /\bin conclusion\b/gi, why: 'school-essay padding', plainer: 'cut it, or just conclude' }
  ];

  function words(text) {
    var m = String(text || '').trim().match(/[A-Za-z']+/g);
    return m ? m.length : 0;
  }

  function lineOf(text, index) {
    var count = 1;
    for (var i = 0; i < index && i < text.length; i++) if (text[i] === '\n') count++;
    return count;
  }

  function scan(text) {
    var source = String(text == null ? '' : text);
    var hits = [];

    RULES.forEach(function (rule) {
      var re = new RegExp(rule.pattern.source, rule.pattern.flags);
      var match;
      while ((match = re.exec(source)) !== null) {
        hits.push({
          id: rule.id,
          phrase: match[0].trim(),
          why: rule.why,
          plainer: rule.plainer,
          line: lineOf(source, match.index),
          index: match.index
        });
        if (match.index === re.lastIndex) re.lastIndex++;
      }
    });

    hits.sort(function (a, b) { return a.index - b.index; });

    var total = words(source);
    var per1000 = total ? Math.round((hits.length / total) * 1000 * 10) / 10 : 0;

    var byRule = {};
    hits.forEach(function (hit) {
      if (!byRule[hit.id]) byRule[hit.id] = { id: hit.id, phrase: hit.phrase, why: hit.why, plainer: hit.plainer, count: 0, lines: [] };
      byRule[hit.id].count++;
      if (byRule[hit.id].lines.indexOf(hit.line) === -1) byRule[hit.id].lines.push(hit.line);
    });

    var groups = Object.keys(byRule).map(function (key) { return byRule[key]; });
    groups.sort(function (a, b) { return b.count - a.count; });

    return {
      hits: hits,
      groups: groups,
      words: total,
      per1000: per1000,
      verdict: verdictFor(hits.length, per1000, total)
    };
  }

  function verdictFor(hits, per1000, total) {
    if (total < 40) return 'too-short';
    if (hits === 0) return 'clean';
    if (per1000 <= 2) return 'few';
    if (per1000 <= 6) return 'some';
    return 'many';
  }

  var VERDICT_TEXT = {
    'too-short': 'Too short to say anything. A handful of words cannot show a style.',
    clean: 'No phrase from the list turned up.',
    few: 'A few, which any writer can hit by accident.',
    some: 'Enough that a reader might notice the pattern.',
    many: 'This reads the way a chat model writes.'
  };

  var api = { RULES: RULES, scan: scan, words: words, verdictText: function (v) { return VERDICT_TEXT[v] || ''; } };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tells = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
