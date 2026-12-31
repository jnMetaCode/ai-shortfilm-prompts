// Parse the visible copy, including wrapped field values and unlabelled prose.
function templateBeat(text,seconds,defaults) {
  const parts={action:[],camera:[],sound:[]};
  let key='action';
  for (const line of text.split('\n')) {
    const label=line.match(/^(Camera|镜头|运镜|Sound|声音|Action|动作|画面|Close|收尾|Detail|细节|Texture|质地|Beat)[:：]\s*/i);
    if (label) {
      key=/^(Camera|镜头|运镜)$/i.test(label[1])?'camera':/^(Sound|声音)$/i.test(label[1])?'sound':'action';
    } else if (!/^\s/.test(line) && line) key='action';
    // Keep qualifiers like "Close" and "Beat" with the action.
    parts[key].push(key!=='action' && label ? line.slice(label[0].length) : line);
  }
  const value=k=>parts[k].join('\n').trim() || defaults[k] || '';
  return {seconds,action:value('action'),camera:value('camera'),sound:value('sound')};
}

// Shared adapter for the full English and Chinese templates.
function setupTemplateEditor({genres, current, choose, render, checkPrompt}) {
  const get = id => document.getElementById(id);
  const prompt = get('output'), negative = get('neg-output');
  const reset = get('restore-template');
  const fields = () => [...get('var-form').querySelectorAll('input')];
  const session = new Map();
  const read = () => ({
    genre: current().id,
    data: {
      fields: Object.fromEntries(current().vars.map(v => [v.name, get('var-' + v.name).value])),
      prompt: prompt.value, negative: negative.value
    }
  });

  function lock(custom) {
    reset.hidden = !custom;
    for (const input of fields()) input.disabled = custom;
    checkPrompt();
  }
  prompt.oninput = () => lock(true);
  reset.onclick = () => {
    if (!confirm(document.documentElement.lang === 'en' ? 'Replace your edited prompt with the filled template?' : '用填空结果替换手写正文？')) return;
    render();
    lock(false);
    document.dispatchEvent(new Event('shortfilm-edit'));
  };
  function show(genre, data) {
    session.set(current().id, {data:read().data, name:get('project-name').value});
    const draft = session.get(genre.id);
    choose(genre);
    get('project-name').value = draft?.name || '';
    get('project-status').textContent = '';
    data = data || draft?.data;
    lock(false);
    if (data) {
      for (const v of genre.vars) get('var-' + v.name).value = data.fields[v.name];
      render();
      const manual = data.prompt !== prompt.value;
      prompt.value = data.prompt;
      lock(manual);
      negative.value = data.negative;
    }
    document.dispatchEvent(new Event('shortfilm-edit'));
  }

  attachProjects({
    genres, read, restore: show, switchGenre: show,
    output: () => [prompt.value, negative.value],
    shotPlan: () => {
      // Use the visible, possibly hand-edited text. Only numbered beats start a new card.
      const text = prompt.value;
      const stages = {};
      const sections=text.split(/^([1-5]) · [^\n]*$/m);
      for (let i=1;i<sections.length;i+=2) stages[sections[i]]=sections[i+1].trim();
      const story = stages[5] || '';
      const rules=(stages[4] || '').split('\n').filter(Boolean);
      const defaults={
        camera:rules.filter(line=>!line.startsWith('- ')).join('\n'),
        sound:rules.find(line=>/^- (声音|Sound)/i.test(line))?.replace(/^- (声音|Sound)[^:：]*[:：]\s*/i,'')
      };
      const headers = [...story.matchAll(/^(?:(\d+(?:\.\d)?)\s*[-–]\s*(\d+(?:\.\d)?)s\s*·\s*|(?:Shot\s*\d+|分镜[一二三四五六七八九十]+|镜\s*\d+)[^\n]*?—+\s*)/gm)];
      const beats = headers.map((m,i) => {
        const action = story.slice(m.index + m[0].length, headers[i+1]?.index).trim();
        const seconds = m[1] ? String(Math.round((+m[2]-m[1])*10)/10) : '4';
        return templateBeat(action,seconds,defaults);
      });
      // Hand edits may have superseded the form values.
      const fields = reset.hidden ? read().data.fields : {};
      const subjects = 'animal product car figure subject a b protagonist artist dancer athlete model traveler character dish'.split(' ')
        .map(key=>fields[key]?.trim()).filter(Boolean);
      const place = 'setting road surface vista world space venue set place city_flavour'.split(' ')
        .map(key=>fields[key]?.trim()).find(Boolean);
      // Keep conditions needed across cuts separate from mutable cast and locations.
      const zh=document.documentElement.lang==='zh-CN';
      const labels={voice:['声线','Voice'],weather:['天气','Weather'],wear:['磨损','Wear'],
        light:['光线','Light'],genre_tempo:['曲风与节奏','Music and tempo'],style_tempo:['舞种与节奏','Dance and tempo'],
        time_arc:['时间变化','Time progression'],material:['材质','Material'],cam_type:['拍摄设备','Camera type']};
      const common=Object.entries(labels).filter(([key])=>Object.hasOwn(fields,key))
        .map(([key,label])=>label[zh?0:1]+' · '+(fields[key].trim() || '{{'+key+'}}'));
      if (!reset.hidden || !current().vars.length) {
        common.push(stages[2]);
        // A hand edit can move constraints into the theme or camera notes.
        if (!reset.hidden) common.push(stages[1],stages[4]);
      }
      return {beats,subjects,place,look:stages[3],direction:common.filter(Boolean).join('\n')};
    },
    validate: (d, genre) => d && typeof d.prompt === 'string' && typeof d.negative === 'string'
      && (genre.negative || !d.negative) && d.fields && typeof d.fields === 'object'
      && !Array.isArray(d.fields) && Object.keys(d.fields).length === genre.vars.length
      && genre.vars.every(v => typeof d.fields[v.name] === 'string' && !/[\r\n]/.test(d.fields[v.name]))
  });
  return show;
}
