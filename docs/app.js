(function () {
  var input = document.getElementById('input');
  var summaryEl = document.getElementById('summary');
  var groupsEl = document.getElementById('groups');
  var statusEl = document.getElementById('status');

  var SAMPLE = [
    "In today's fast-paced world, teams must leverage robust tooling to delve into data.",
    'It is not just a tool but a whole way of working.',
    'Moreover, the seamless workflow elevates the team, and this comprehensive approach underscores one point:',
    'we can navigate the complexities and foster trust across the organisation.',
    '',
    'I hope this helps.'
  ].join(' ');

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function render() {
    var text = input.value;
    if (!text.trim()) {
      summaryEl.textContent = 'Nothing pasted yet.';
      groupsEl.innerHTML = '';
      statusEl.textContent = '';
      return;
    }

    var result = Tells.scan(text);

    summaryEl.textContent = result.words + ' words · ' + result.hits.length +
      (result.hits.length === 1 ? ' hit' : ' hits') + ' · ' + result.per1000 + ' per 1000 words';
    statusEl.textContent = Tells.verdictText(result.verdict);

    if (!result.groups.length) {
      groupsEl.innerHTML = '<li>Nothing from the list turned up. That is the whole result: it does not mean the text is good, only that it does not use these phrases.</li>';
      return;
    }

    groupsEl.innerHTML = result.groups.map(function (group) {
      var lines = group.lines.slice(0, 6).join(', ');
      return '<li><strong>' + escapeHtml(group.phrase) + '</strong> ×' + group.count +
        ' <span class="muted">· line ' + lines + '</span>' +
        '<br><span class="why">' + escapeHtml(group.why) + '</span>' +
        '<br><span class="plainer">plainer: ' + escapeHtml(group.plainer) + '</span></li>';
    }).join('');
  }

  document.getElementById('sample').addEventListener('click', function () {
    input.value = SAMPLE;
    render();
    input.scrollTop = 0;
  });

  document.getElementById('clear').addEventListener('click', function () {
    input.value = '';
    render();
  });

  input.addEventListener('input', render);
  render();
})();
