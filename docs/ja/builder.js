// Genre edits stay in memory. The shared workspace manages local recovery copies.
const byId = id => document.getElementById(id);
const genres = window.JA_GENRES;
const drafts = new Map();
const selected = new URLSearchParams(location.search).get('g');
const timing = new Map([[5, [0, 1, 4, 5]], [8, [0, 2, 6, 8]], [10, [0, 3, 7, 10]], [15, [0, 4, 11, 15]]]);
let active;
let draft;

function makeDraft(genre) {
  const fields = Object.fromEntries(genre.vars.map(v => [v.name, v.example]));
  const stages = genre.prompt.split(/\n\n(?=\d · )/).map(part => {
    const [title, ...lines] = part.split('\n');
    return {title, text: lines.join('\n').trim()};
  });
  // Keep timing separate from the user's text so retiming never rewrites dialogue.
  stages[0].text = stages[0].text.replace(/\s*\|\s*8秒$/, '');
  const shots = stages[4].text.split('\n').map(line => line.replace(/^\d+〜\d+秒\s*/, ''));
  return {fields, stages, seconds: 8, shots, negative: genre.negative};
}

function range(i) {
  const edges = timing.get(draft.seconds);
  return edges[i] + '〜' + edges[i + 1] + '秒';
}

function scene() {
  return draft.stages[1].text.replace(/\{\{([a-z_]+)\}\}/g, (_, name) =>
    draft.fields[name].trim());
}

function update() {
  const parts = draft.stages.map(stage => stage.text.trim());
  parts[0] += ' | ' + draft.seconds + '秒';
  parts[1] = scene();
  parts[4] = draft.shots.map((text, i) => range(i) + '　' + text.trim()).join('\n');
  byId('scene').textContent = parts[1];
  byId('full-text').textContent = parts.map((text, i) =>
    draft.stages[i].title + '\n' + text
  ).join('\n\n');
  byId('copyNeg').disabled = !draft.negative.trim();
  byId('copy').disabled = ![...Object.values(draft.fields), draft.stages[0].text, parts[2], parts[3], ...draft.shots].every(text => text.trim());
  byId('incomplete').hidden = !byId('copy').disabled;
}

function editor(parent, id, labelText, value, onChange, multiline = false) {
  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = labelText;
  const input = document.createElement(multiline ? 'textarea' : 'input');
  input.id = id;
  input.value = value;
  if (multiline) input.rows = Math.max(2, Math.ceil(value.length / 26));
  input.oninput = () => { onChange(input.value); update(); };
  parent.append(label, input);
  return input;
}

function retime(seconds) {
  draft.seconds = seconds;
  for (const button of byId('durations').children) {
    button.setAttribute('aria-pressed', Number(button.value) === seconds);
  }
  byId('title').textContent = active.ico + ' ' + active.label + ' · ' + seconds + '秒';
  draft.shots.forEach((_, i) => byId('shot-' + i).labels[0].textContent = range(i));
  update();
  document.dispatchEvent(new Event('shortfilm-edit'));
}

function show(genre) {
  const name = byId('project-name');
  if (name && draft) draft.name = name.value;
  active = genre;
  if (!drafts.has(genre.id)) drafts.set(genre.id, makeDraft(genre));
  draft = drafts.get(genre.id);
  if (name) {
    name.value = draft.name || '';
    byId('project-status').textContent = '';
  }
  for (const btn of byId('genres').children) btn.setAttribute('aria-pressed', btn.value === genre.id);
  byId('mobile-genre').value = genre.id;
  byId('example').href = 'library.html#' + genre.id;
  byId('source').href = 'https://github.com/jnMetaCode/ai-shortfilm-prompts/blob/main/templates/ja/' + genre.id + '.md';
  byId('en').search = byId('zh').search = '?g=' + genre.id;
  byId('fields').replaceChildren();
  byId('stages').replaceChildren();
  for (const v of genre.vars) {
    editor(byId('fields'), v.name, v.alts, draft.fields[v.name],
      value => draft.fields[v.name] = value).placeholder = v.example;
  }
  draft.stages.forEach((stage, i) => {
    if (i === 1) {
      const label = document.createElement('label');
      label.htmlFor = 'scene';
      label.textContent = stage.title;
      const output = document.createElement('output');
      output.id = 'scene';
      output.setAttribute('for', 'subject place');
      byId('stages').append(label, output);
    } else if (i === 4) {
      const shots = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = stage.title;
      shots.append(legend);
      draft.shots.forEach((text, j) =>
        editor(shots, 'shot-' + j, range(j), text, value => draft.shots[j] = value, true));
      byId('stages').append(shots);
    } else {
      editor(byId('stages'), 'stage-' + i, stage.title, stage.text, value => stage.text = value, true);
    }
  });
  byId('negative').value = draft.negative;
  byId('negative').oninput = e => { draft.negative = e.target.value; update(); };
  retime(draft.seconds);
}

function selectGenre(genre) {
  show(genre);
  if (location.protocol !== 'file:') history.replaceState(null, '', '?g=' + genre.id + location.hash);
}

let notice;
function notify(text) {
  byId('status').textContent = text;
  clearTimeout(notice);
  notice = setTimeout(() => byId('status').textContent = '', 2400);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    notify('コピーしました');
  } catch {
    const box = byId('manual');
    box.hidden = false;
    box.value = text;
    box.focus();
    box.select();
    notify('選択したテキストを手動でコピーしてください');
  }
}

for (const genre of genres) {
  const button = document.createElement('button');
  button.value = genre.id;
  button.textContent = genre.ico + ' ' + genre.label;
  button.onclick = () => selectGenre(genre);
  byId('genres').append(button);
  byId('mobile-genre').add(new Option(button.textContent, genre.id));
}
byId('mobile-genre').onchange = e => selectGenre(genres.find(g => g.id === e.target.value));
for (const seconds of timing.keys()) {
  const button = document.createElement('button');
  button.value = seconds;
  button.textContent = seconds + '秒';
  button.onclick = () => retime(seconds);
  byId('durations').append(button);
}
byId('reset').onclick = () => {
  if (!confirm('このジャンルの編集内容を消して、8秒の作例に戻しますか？')) return;
  drafts.delete(active.id);
  show(active);
};
byId('copy').onclick = () => copy(byId('full-text').textContent);
byId('copyNeg').onclick = () => copy(byId('negative').value);
byId('manual').onblur = e => e.target.hidden = true;
for (const button of document.querySelectorAll('.command button')) {
  button.hidden = false;
  button.onclick = () => copy(button.previousElementSibling.textContent);
}
show(genres.find(g => g.id === selected) || genres[0]);
document.querySelector('.workspace').hidden = false;
byId('loading').hidden = true;

if (typeof attachProjects === 'function') {
  attachProjects({
    genres, switchGenre: selectGenre,
    read: () => ({
      genre: active.id,
      data: {
        fields: draft.fields, seconds: draft.seconds, shots: draft.shots, negative: draft.negative,
        theme: draft.stages[0].text, lighting: draft.stages[2].text, camera: draft.stages[3].text
      }
    }),
    output: () => [byId('full-text').textContent, draft.negative],
    shotPlan: () => {
      const edges = timing.get(draft.seconds);
      return {
        subjects: [draft.fields.subject], place: draft.fields.place, look: draft.stages[2].text,
        beats: draft.shots.map((action,i) => ({
          action, seconds:String(edges[i+1]-edges[i]), camera:draft.stages[3].text
        }))
      };
    },
    validate: d => d && timing.has(d.seconds) && Array.isArray(d.shots) && d.shots.length === 3 &&
      [d.theme, d.lighting, d.camera, d.negative, ...d.shots].every(v => typeof v === 'string') &&
      [d.fields?.subject, d.fields?.place].every(v => typeof v === 'string' && !/[\r\n]/.test(v)),
    restore: (genre, d) => {
      const restored = makeDraft(genre);
      restored.fields = {subject: d.fields.subject, place: d.fields.place};
      restored.seconds = d.seconds;
      restored.shots = d.shots;
      restored.negative = d.negative;
      restored.stages[0].text = d.theme;
      restored.stages[2].text = d.lighting;
      restored.stages[3].text = d.camera;
      drafts.set(genre.id, restored);
      selectGenre(genre);
    }
  });
}
