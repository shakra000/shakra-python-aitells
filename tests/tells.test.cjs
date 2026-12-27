const assert = require('assert');
const t = require('../docs/tells.js');

let n = 0;
function ok(name, fn) { fn(); n++; console.log('ok ' + n + ' - ' + name); }

const SAMPLE = "In today's fast-paced world, teams must leverage robust tooling to delve into data. " +
  "It is not just a tool but a whole way of working. Moreover, the seamless workflow elevates the team. " +
  "This comprehensive approach underscores one point: we can navigate the complexities and foster trust. " +
  "I hope this helps.";

ok('the sample finds several phrases', () => assert.ok(t.scan(SAMPLE).hits.length >= 8));
ok('leverage is found', () => assert.ok(t.scan(SAMPLE).groups.find(g => g.id === 'leverage')));
ok('the "not just ... but" shape is found', () => assert.ok(t.scan(SAMPLE).groups.find(g => g.id === 'not-just')));
ok('the chat sign-off is found', () => assert.ok(t.scan(SAMPLE).groups.find(g => g.id === 'hope-helps')));
ok('the fast-paced opener is found', () => assert.ok(t.scan(SAMPLE).groups.find(g => g.id === 'fast-paced')));
ok('hits carry a line number', () => assert.strictEqual(t.scan('one\ntwo\ndelve here').hits[0].line, 3));
ok('each group says why and a plainer word', () => {
  const g = t.scan(SAMPLE).groups[0];
  assert.ok(g.why.length > 5);
  assert.ok(g.plainer.length > 1);
});
ok('clean text has no hits', () => assert.strictEqual(t.scan('We fixed the login bug and shipped it on Monday.').hits.length, 0));
ok('clean text is called clean', () => {
  const long = 'We fixed the login bug on Monday. The build is faster now. Nobody has complained since. '.repeat(4);
  assert.strictEqual(t.scan(long).verdict, 'clean');
});
ok('a short text is not judged', () => assert.strictEqual(t.scan('We leverage this.').verdict, 'too-short'));
ok('a heavy text is called many', () => {
  const heavy = SAMPLE + ' ' + SAMPLE;
  assert.strictEqual(t.scan(heavy).verdict, 'many');
});
ok('word count ignores punctuation', () => assert.strictEqual(t.words('one, two. three!'), 3));
ok('empty input is safe', () => {
  const r = t.scan('');
  assert.deepStrictEqual(r.hits, []);
  assert.strictEqual(r.words, 0);
});
ok('every rule has an id, a reason and a plainer option', () => {
  t.RULES.forEach(r => {
    assert.ok(r.id && r.pattern && r.why && r.plainer);
  });
});
ok('the same phrase twice is counted twice in one group', () => {
  const r = t.scan('We leverage this. Then we leverage that.');
  const g = r.groups.find(x => x.id === 'leverage');
  assert.strictEqual(g.count, 2);
});
ok('groups are sorted by count', () => {
  const r = t.scan('leverage leverage leverage. robust.');
  assert.strictEqual(r.groups[0].id, 'leverage');
});
ok('a phrase inside a word is not matched', () => {
  assert.strictEqual(t.scan('The leverager came.').hits.length, 0);
});
ok('verdict text exists for every verdict', () => {
  ['too-short', 'clean', 'few', 'some', 'many'].forEach(v => assert.ok(t.verdictText(v).length > 5));
});

console.log('\n' + n + ' checks passed');
