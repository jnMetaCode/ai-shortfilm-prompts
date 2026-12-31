// OpenShorts Drama input backup v1 + three-shot storyboard backup v2.
// storyKey is the exact [story, lang] JSON. Never invent remote asset IDs or approval.
function openShortsExchange(parent,{t,b,number,person,prompt,negative,validDuration,name,download,fits,commit}) {
  const el=studioNode;
  const root=el(parent,'details','','openshorts');
  el(root,'summary',t('OpenShorts · 三镜短剧互通','OpenShorts · Exchange three shots','OpenShorts · 3カットの受け渡し'));
  if (b.shots.length<3) {
    el(root,'p',t('至少需要三镜。','At least three shots required.','3カット以上必要です。'));
    return;
  }
  const guide=t(
    '解压后，在 OpenShorts 对应语言的短剧页先导入 input.json。保持故事正文不变，再用「恢复分镜备份」打开 storyboard.json 并预览确认。请另行绑定参考图并审核。仅导出当前分镜文字，不含图片、试片或授权。',
    'Unzip, then import input.json in OpenShorts Drama using the selected language. Leave the story unchanged and restore storyboard.json in storyboard review. Preview, link references and review separately. Only current board text is included. No images, takes or approvals.',
    '解凍後、選択言語の OpenShorts 短編ドラマで input.json を読み込み、本文を変えずに storyboard.json を復元してください。画像の関連付けと確認は別途必要です。現在の絵コンテ本文のみを出力し、画像・試写・承認は含みません。');
  el(root,'p',guide);
  const controls=el(root,'div');
  controls.className='shot-fields';
  const range=el(el(controls,'label',t('连续三镜','Three consecutive shots','連続3カット')),'select','','openshorts-range');
  if (b.shots.length>3) el(range,'option',t('请选择范围','Select a range','範囲を選択')).value='';
  for (let i=0;i<=b.shots.length-3;i++) el(range,'option',number(i)+' – '+number(i+2)).value=i;
  const lang=el(el(controls,'label',t('目标语言（不翻译）','Target language (no translation)','対象言語（翻訳なし）')),'select','','openshorts-lang');
  if (document.documentElement.lang==='ja') el(lang,'option','言語を選択').value='';
  el(lang,'option','中文').value='zh';
  el(lang,'option','English').value='en';
  if (document.documentElement.lang==='en') lang.value='en';
  const status=el(root,'p','','openshorts-status');
  status.setAttribute('role','status');
  const storyOf=shots=>shots.map(s=>s.action.trim()).join('\n');
  const badText=v=>v.length<5 || v.length>3000 || /^\s*#{1,6}\s/m.test(v);
  const variables=v=>/\{\{[^{}]+\}\}/.test(v);
  const invalid=t('需 5–3000 字符，不能有 Markdown 标题或未填变量。','Use 5–3000 characters without Markdown headings or placeholders.','5〜3000文字。Markdown 見出し・未入力変数は使えません。');
  studioButton(root,t('下载 OpenShorts ZIP','Download OpenShorts ZIP','OpenShorts ZIP を保存'),()=>{
    if (!lang.value || !range.value) {
      status.textContent=t('请选择镜头范围和目标语言。','Select shots and target language.','範囲と言語を選択してください。');
      return;
    }
    const start=Number(range.value);
    const selected=b.shots.slice(start,start+3);
    const ids=[...new Set(selected.flatMap(s=>s.cast))];
    const cast=ids.map(id=>person(id).trim()).filter(Boolean);
    if (!cast.length || ids.some(id=>!b.cast[id].trim())) {
      status.textContent=t('请关联主体并填写所有出镜主体名称。','Link subjects and name every cast member.','被写体を関連付け、全員の名前を入力してください。');
      return;
    }
    const character=t('出镜主体 · ','Cast · ','被写体 · ')+cast.join('\n');
    if (badText(character) || variables(character)) {
      status.textContent=t('主体','Cast','被写体')+' · '+invalid;
      return;
    }
    const shots=[];
    for (const [i,s] of selected.entries()) {
      const description=prompt(start+i).trim();
      if (!s.action.trim() || !validDuration(s.seconds)) {
        status.textContent=number(start+i)+' · '+t('请检查动作和时长。','Check action and duration.','動作と秒数を確認してください。');
        return;
      }
      if (badText(description) || variables(description)) {
        status.textContent=number(start+i)+' · '+invalid;
        return;
      }
      const outfit=s.cast.length===1 ? b.profiles?.[s.cast[0]]?.wardrobe.trim() : '';
      // Multi-person or long wardrobe notes remain in the full description.
      shots.push({id:'shot'+(i+1),description,...(outfit && outfit.length<=500 && !/^\s*#{1,6}\s/m.test(outfit)?{outfit}:{})});
    }
    const story=storyOf(selected);
    const input={version:1,line:'drama',lang:lang.value,story,articleUrl:''};
    const backup={version:2,storyKey:JSON.stringify([story,input.lang]),board:{character,shots}};
    if (variables(negative())) {
      status.textContent=t('负面词仍有未填变量。','Complete the negative prompt.','ネガティブ指定に未入力の変数があります。');
      return;
    }
    const zip=projectZip();
    zip.add('input.json',JSON.stringify(input,null,2));
    zip.add('storyboard.json',JSON.stringify(backup,null,2));
    zip.add('story.txt',story);
    if (negative()) zip.add('negative.txt',negative());
    const mapping=selected.map((s,i)=>'shot'+(i+1)+' ← '+number(start+i)+' · '+s.seconds+' s · '+
      ['S'+number(s.place),...s.cast.map(id=>'P'+number(id))].join(' / '));
    zip.add('README.txt',[guide,input.lang,...mapping].join('\n'));
    download(name()+'-openshorts-'+input.lang+'-'+number(start)+'-'+number(start+2),zip.finish(),'zip','application/zip');
    status.textContent=input.lang+' · '+number(start)+' – '+number(start+2)+' · input.json → storyboard.json';
  },'openshorts-export');
  el(root,'p',t(
    '回传时选相同范围和语言，载入 OpenShorts 的分镜备份。预览后为每镜新增一版，保留当前分镜。只取描述、主体和服装文字。',
    'To bring edits back, choose the same range and language and preview an OpenShorts storyboard backup. Append one take per shot, keeping the board intact. Only descriptions, cast and outfits are read.',
    '同じ範囲と言語を選び、OpenShorts の絵コンテを確認します。説明・人物・衣装の文章だけを各カットの新しい版に追加し、絵コンテは維持します。'));
  const file=el(root,'input','','openshorts-file');
  file.type='file';
  file.accept='.json,application/json';
  file.hidden=true;
  const load=studioButton(root,t('预览回传分镜','Preview returned shots','戻した絵コンテを確認'),()=>file.click(),'openshorts-load');
  const preview=el(root,'div','','openshorts-preview');
  const feedback=el(root,'p','','openshorts-feedback');
  feedback.setAttribute('role','status');
  const mismatch=t('请选择原镜头范围和语言，核对故事正文与分镜备份格式。','Check original shot range, language, story and backup format.','元の範囲・言語・本文とバックアップ形式を確認してください。');
  let request=0;
  function reset() {
    request++;
    status.textContent=feedback.textContent='';
    preview.replaceChildren();
    load.disabled=!lang.value || !range.value;
  }
  lang.onchange=range.onchange=reset;
  reset();
  file.onchange=async()=>{
    const source=file.files[0];
    file.value='';
    if (!source) return;
    reset();
    const token=request;
    if (source.size>4*1024*1024) {
      feedback.textContent=t('文件超过 4 MiB。','File exceeds 4 MiB.','4 MiB を超えています。');
      return;
    }
    try {
      const raw=await source.text();
      if (!root.isConnected || token!==request || load.disabled) return;
      const data=JSON.parse(raw), board=data.board;
      const start=Number(range.value),selected=b.shots.slice(start,start+3);
      const matches=()=>data.storyKey===JSON.stringify([storyOf(selected),lang.value]);
      const valid=v=>typeof v==='string' && !badText(v.trim()) && v.length<=3000;
      if (data.version!==2 || !matches() || !valid(board.character) ||
          !Array.isArray(board.shots) || board.shots.length!==3 ||
          !board.shots.every((s,i)=>s?.id==='shot'+(i+1) && valid(s.description) &&
            (s.outfit===undefined || (typeof s.outfit==='string' && s.outfit.length<=500 && !/^\s*#{1,6}\s/m.test(s.outfit))))) {
        throw Error();
      }
      el(preview,'pre',board.character);
      const entries=board.shots.map((shot,i)=>{
        const note=['OpenShorts · '+shot.id,board.character,shot.outfit].filter(Boolean).join('\n');
        el(preview,'pre',[number(start+i),shot.description,shot.outfit].filter(Boolean).join('\n'));
        return [selected[i],{prompt:shot.description,context:note}];
      });
      studioButton(preview,t('确认追加三个版本','Append three takes','3件を追加'),()=>{
        if (!root.isConnected || token!==request || !matches()) {
          feedback.textContent=mismatch;
          return;
        }
        feedback.textContent=shotTakes.append(t,b,entries,fits);
        if (feedback.textContent) return;
        commit(start);
        const takes=document.getElementById('shot-takes');
        takes.open=true;
        takes.querySelector('#take-status').textContent=t('已追加三镜记录','Three takes added','3件追加しました')+' · '+number(start)+' – '+number(start+2);
        takes.scrollIntoView?.({block:'nearest'});
      },'openshorts-apply');
      studioButton(preview,t('取消','Cancel','キャンセル'),reset,'openshorts-cancel');
    } catch { feedback.textContent=mismatch; }
  };
}
