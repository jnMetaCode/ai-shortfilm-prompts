// Run with Node and jsdom 26. No network or live model access.
const { JSDOM } = require('jsdom');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = file => fs.readFileSync(path.join(__dirname, '..', 'docs', 'ja', file), 'utf8');

function openEditor(url, t) {
  const dom = new JSDOM(read('index.html'), { url, runScripts: 'outside-only' });
  const w = dom.window;
  const $ = id => w.document.getElementById(id);
  const copies = [];
  w.navigator.clipboard = { writeText: async value => copies.push(value) };
  w.eval(read('genres.js'));
  w.eval(read('builder.js'));
  t.after(() => dom.window.close());
  assert.equal(w.document.querySelector('.workspace').hidden, false);
  const type = (id, value) => {
    $(id).value = value;
    $(id).dispatchEvent(new w.Event('input'));
  };
  return { w, $, copies, type };
}

test('all genres and durations preserve manual edits and produce continuous timelines', t => {
  const { w, $, copies, type } = openEditor('https://example.org/ja/?g=travel-vlog', t);
  const library = new JSDOM(read('library.html'));
  t.after(() => library.window.close());
  assert.equal($('mobile-genre').value, 'travel-vlog');
  assert.equal($('genres').children.length, 21);
  assert.equal($('durations').children.length, 4);
  for (const button of $('genres').children) {
    button.click();
    const id = button.value;
    const initial = $('full-text').textContent;
    const example = library.window.document.getElementById(id);
    assert.equal(initial, example.querySelector('pre').textContent);
    assert.equal($('negative').value, example.querySelectorAll('pre')[1].textContent);
    assert.equal($('mobile-genre').value, id);
    assert.equal($('example').hash, '#' + id);
    assert.equal($('zh').search, '?g=' + id);
    assert.equal($('en').search, '?g=' + id);
    type('subject', '黒猫<em>テスト</em>');
    type('place', '小さな港');
    type('shot-2', '「8秒待って」とささやく。');
    type('stage-2', '青い窓明かり');
    type('negative', '余分な文字');
    for (const duration of $('durations').children) {
      duration.click();
      $('copy').click();
      const text = copies.at(-1);
      assert.equal(text, $('full-text').textContent);
      assert.equal(text.match(/^[1-5] · /gm).length, 5);
      assert.ok(text.includes('小さな港。主役は黒猫<em>テスト</em>。'));
      assert.ok(!$('scene').querySelector('em'));
      assert.ok(text.includes('青い窓明かり') && text.includes('「8秒待って」とささやく。'));
      assert.ok(!text.includes('余分な文字') && !text.includes('{{'));
      assert.ok(text.includes('| ' + duration.value + '秒\n'));
      const times = [...text.matchAll(/^(\d+)〜(\d+)秒/gm)];
      assert.equal(times.length, 3);
      let end = 0;
      for (const [, from, to] of times) {
        assert.equal(Number(from), end);
        assert.ok(Number(to) > end);
        end = Number(to);
      }
      assert.equal(end, Number(duration.value));
      assert.equal(w.location.search, '?g=' + id);
    }
    $('copyNeg').click();
    assert.equal(copies.at(-1), '余分な文字');
    const last = $('full-text').textContent;
    $('mobile-genre').value = id === 'dance' ? 'travel-vlog' : 'dance';
    $('mobile-genre').dispatchEvent(new w.Event('change'));
    button.click();
    assert.equal($('full-text').textContent, last);
    w.confirm = () => false;
    $('reset').click();
    assert.equal($('full-text').textContent, last);
    w.confirm = () => true;
    $('reset').click();
    assert.equal($('full-text').textContent, initial);
  }
});

test('offline genre changes, missing fields and clipboard fallback', t => {
  const { w, $, type } = openEditor('file:///docs/ja/index.html?g=unrecognised', t);
  $('genres').children[2].click();
  assert.equal($('mobile-genre').value, 'elderly-cat-companion');
  for (const field of ['subject', 'place']) {
    const before = $(field).value;
    type(field, '  ');
    assert.equal($('copy').disabled, true);
    assert.ok(!$('scene').textContent.includes(before));
    type(field, before);
    assert.equal($('copy').disabled, false);
  }
  type('shot-1', ' ');
  assert.equal($('copy').disabled, true);
  type('shot-1', '猫が伸びをする。');
  assert.equal($('copy').disabled, false);
  type('negative', '');
  assert.equal($('copyNeg').disabled, true);
  w.navigator.clipboard = undefined;
  $('copy').click();
  assert.equal($('manual').hidden, false);
  assert.equal($('manual').value, $('full-text').textContent);
  for (const button of w.document.querySelectorAll('.command button')) {
    button.click();
    assert.equal($('manual').value, button.previousElementSibling.textContent);
  }
});

test('Chinese and English editors retain the genre when opening Japanese offline', t => {
  for (const file of ['build.html', 'en/build.html']) {
    const dom = new JSDOM(read('../' + file), {
      url: 'file:///docs/' + file + '?g=travel-vlog', runScripts: 'outside-only'
    });
    t.after(() => dom.window.close());
    const w = dom.window;
    w.eval(read('../assets/builder-data.js'));
    const script = [...w.document.scripts].find(s => s.textContent.includes('function renderChips()'));
    w.eval(script.textContent);
    const link = w.document.querySelector('a[hreflang="ja"]');
    assert.equal(link.href, 'file:///docs/ja/index.html?g=travel-vlog');
    for (const [index, genre] of w.BUILDER_DATA.en.entries()) {
      w.document.querySelectorAll('.g-chip')[index].click();
      assert.equal(link.search, '?g=' + genre.id);
    }
  }
});
