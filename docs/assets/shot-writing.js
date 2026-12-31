// Editorial layouts for manual use. No API parameters, translation or changes to the source text.
function shotWriting(t) {
  const profileLabels = {
    appearance:t('外貌与辨识特征','Appearance and identifiers','外見・特徴'),
    wardrobe:t('服装与配饰','Wardrobe and accessories','衣装・装飾品'),
    props:t('随身道具','Recurring props','小道具')
  };
  const formats = {
    standard:t('通用','Standard','標準'),
    seedance:'Seedance', kling:t('可灵 Kling','Kling','Kling'), veo:'Veo'
  };
  const tips = {
    standard:t('按分镜表顺序整理。','Uses the shot list order.','絵コンテと同じ順で整理します。'),
    seedance:t('用本镜时间段串起动作和前后状态。主提示只描述希望出现的画面，负面词留作核对。',
      'A local timeline joins the action and states. Negative terms stay separate for review.',
      'カット内の時間と前後の状態をつなぎます。ネガティブ指定は確認用に分けます。'),
    kling:t('先交代主体与动作，再写环境、运镜和首尾状态。按需单独复制负面词。',
      'Subject and motion first, then setting, camera and frame states. Copy negatives separately if needed.',
      '被写体と動作を先に、次に環境・カメラ・前後の状態を記述します。必要に応じてネガティブ指定を別にコピーします。'),
    veo:t('突出构图、光线和声音。负面词请核对为简短的名词或短语。',
      'Emphasize camera, lighting and sound. Check that negative terms are short nouns or phrases.',
      '構図、光、音を重視します。ネガティブ指定は短い名詞や句に整えてください。')
  };
  const fields = Object.keys(profileLabels);
  const line = (label,text) => text?.trim() ? label+'　'+text : '';
  const lines = parts => parts.filter(Boolean).join('\n');
  function valid(board) {
    const profiles = board.profiles;
    return (board.format===undefined || (typeof board.format==='string' && Object.hasOwn(formats,board.format))) &&
      (profiles===undefined || (Array.isArray(profiles) && profiles.length===board.cast.length &&
        profiles.every(profile => profile===null || (profile && fields.every(key=>typeof profile[key]==='string')))));
  }
  function person(board,id) {
    const profile = board.profiles?.[id];
    if (!profile) return board.cast[id];
    return [board.cast[id] || 'P'+String(id+1).padStart(2,'0'),
      ...fields.map(key=>line(profileLabels[key],profile[key]))].filter(Boolean).join(' · ');
  }
  function editor(parent,board,id,number,update) {
    const root = studioNode(parent,'details','','profile-'+id);
    root.className='cast-profile';
    const title = studioNode(root,'summary');
    const count=board.shots.filter(shot=>shot.cast.includes(id)).length;
    title.textContent='P'+number(id)+' · '+t('角色档案','Profile','人物設定')+' · '+count+t(' 镜',' shots','カット');
    for (const key of fields) {
      studioField(root,profileLabels[key],board.profiles?.[id]?.[key] || '',value=>{
        board.profiles ??= board.cast.map(()=>null);
        const profile = board.profiles[id] ??= {appearance:'',wardrobe:'',props:''};
        profile[key]=value;
        if (!fields.some(k=>profile[k])) board.profiles[id]=null;
        if (!board.profiles.some(Boolean)) delete board.profiles;
        update();
      },'profile-'+id+'-'+key,2);
    }
    const links=studioNode(root,'div');
    links.className='profile-links';
    board.shots.forEach((shot,i)=>{
      if (shot.cast.includes(id)) studioButton(links,number(i),()=>document.getElementById('board-strip').children[i].click());
    });
    return root;
  }
  function prompt(board,i,number,labels,heading) {
    const s=board.shots[i];
    const cast=s.cast.map(id=>person(board,id)).filter(Boolean);
    const setting=board.places[s.place];
    const context=lines([board.direction,...['daytime','lighting','propState'].map(key=>line(labels[key],s[key]))]);
    const scene=lines([line(t('场景','Location','場所'),setting),context]);
    const look=line(t('光线与色调','Light and grade','光・色調'),board.look);
    const subject=line(t('主体','Subjects','被写体'),cast.join('\n'));
    const cue=k=>line(labels[k],s[k]);
    const duration=s.seconds+' s';
    switch (board.format) {
      case 'seedance':
        return lines([scene,subject,look,'0–'+duration+'　'+s.action, cue('start'),cue('camera'),cue('end'),cue('sound'),
          cast.length && t('全镜保持主体特征与随身物件一致。','Keep subject features and props consistent throughout the shot.','カット全体で被写体の特徴と持ち物を統一する。')]);
      case 'kling':
        return lines([subject,cue('action'),scene,cue('camera'),look,cue('start'),cue('end'),cue('sound'),
          line(t('时长','Duration','尺'),duration)]);
      case 'veo':
        return lines([line(t('摄影','Cinematography','撮影'),[s.camera, duration].filter(Boolean).join(' · ')),
          look,scene,subject,cue('start'),cue('action'),cue('end'),
          line(t('声音与对白','Audio and dialogue','音声とセリフ'),s.sound)]);
      default:
        return lines([heading+' '+number(i)+' · '+duration,board.look,setting,context,...cast,
          ...['start','action','camera','sound','end'].map(cue)]);
    }
  }
  return {formats,tips,valid,person,editor,prompt};
}
