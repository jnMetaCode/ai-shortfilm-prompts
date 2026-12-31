// Local text checks. Every finding points to an editable field. Nothing rewrites a prompt.
function shotPreflight({t,number,labels,continuity,validDuration,error,castRecord,snapshot}) {
  const fixed=/固定机位|锁定机位|三脚架锁定|固定镜头|静止镜头|固定カメラ|カメラ固定|固定撮影|ロックオフ|\b(?:locked[- ]off|static (?:camera|shot)|fixed camera)\b/i;
  const hand=/手持(?:跟拍|拍摄|镜头|运镜|摄影|相机|摄像|晃动|抖动|(?=，|$))|手持ち(?:撮影|カメラ|で|(?=，|$))|追従撮影|跟拍|摇移|横移|环绕拍摄|ドリー|トラッキング|\b(?:hand[- ]?held|tracking shot|dolly|camera shake|pan(?:ning)? (?:left|right)|orbit shot)\b/i;
  const push=/推近|推进镜头|推镜|向前推进|ズームイン|ドリーイン|\b(?:push|dolly|zoom)(?:es|ing)?[ -]in\b/i;
  const pull=/拉远|拉镜|后拉|ズームアウト|ドリーアウト|\b(?:(?:pull|dolly)(?:s|ing)?[ -]back|(?:zoom|pull|dolly)(?:s|ing)?[ -]out)\b/i;
  const left=/向左(?:摇|平移|横移)|左パン|左へパン|\bpan(?:ning)? left\b/i;
  const right=/向右(?:摇|平移|横移)|右パン|右へパン|\bpan(?:ning)? right\b/i;
  const optical=/ズーム(?:イン|アウト)|\bzoom(?:s|ing)?[ -](?:in|out)\b/gi;
  const phases=/(?:随后|然后|之后|接着|再(?:改为|转为)?|切至|转为|後に|次に|その後|から切り替え|\b(?:then|followed by|afterwards|before switching to)\b)/i;
  function positive(text) {
    return text.split(/[，。、,.;；\n]/).map(part=>part
      .replace(/(?:手持ち|ドリー|ズームイン|ズームアウト|パン)(?:撮影)?(?:は|を)?(?:禁止|なし|しない|避ける)/g,'')
      .replace(/(?:不要|禁止|避免|不许|无需|不做|不使用|没有|无手持|不跟拍|不推近|不拉远|\b(?:no|not|avoid|without|never|do not|don't)\b).*/i,'').trim()).join('，');
  }
  function cameraConflict(board,s,add) {
    const shared=[board.direction,board.look].filter(v=>v && !phases.test(v)).map(positive).join('，');
    for (const part of s.camera.split(phases)) {
      const local=positive(part), text=shared+'，'+local;
      // A fixed camera may still zoom optically.
      const motion=text.replace(optical,'');
      const movement=[hand,push,pull,left,right].some(re=>re.test(motion));
      const message=fixed.test(text) && movement ?
        t('固定与移动运镜同时出现','Fixed and moving camera cues','固定と移動の指示が併存') :
        push.test(text) && pull.test(text) ? t('同一段既推近又拉远','Push in and pull back in one phase','同じ区間で寄りと引き') :
        left.test(text) && right.test(text) ? t('同一段同时向左和向右摇移','Opposing pan directions','同じ区間で左右にパン') : '';
      if (!message) continue;
      const matches=[fixed,hand,push,pull,left,right].map(re=>text.match(re)?.[0]).filter(Boolean);
      const target=matches.some(m=>local.includes(m)) ? 'shot-camera' :
        matches.some(m=>board.direction?.includes(m)) ? 'board-direction' : 'board-look';
      add('camera',target,message+' · '+[...new Set(matches)].join(' ↔ '));
      return;
    }
  }

  // Limit comparisons to explicit color + object pairs, not arbitrary words near a person.
  const colors=['黑|黒|black','白|white','红|赤|red','蓝|青|青い|ブルー|blue','绿|緑|green','黄|黄色|yellow',
    '紫|purple','灰|グレー|gr[ae]y','棕|茶|brown','粉|ピンク|pink','金|gold|blond(?:e)?','银|銀|silver'];
  const objects=['头发|短发|长发|发|短髪|髪|hair','外套|大衣|コート|coat','夹克|ジャケット|jacket','衬衫|シャツ|shirt','围巾|マフラー|scarf',
    '帽子|帽|hat','裙子|连衣裙|ワンピース|dress','雨伞|伞|傘|umbrella','背包|双肩包|リュック|backpack',
    '手提包|提包|包|バッグ|bag','手套|手袋|gloves?','鞋子|鞋|靴|shoes?','手表|腕表|腕時計|watch','手机|スマホ|phone',
    '工牌|社員証|id badge','钢笔|ペン|pen','信封|封筒|envelope','箱子|箱|box','钥匙|鍵|keys?','杯子|杯|カップ|cup'];
  const pairs=new RegExp('('+colors.join('|')+')(?:色の?|い|の|的|色的|\\s){0,3}('+objects.join('|')+')(?![a-z])','gi');
  const index=items=>items.map(v=>new RegExp('^(?:'+v+')$','i'));
  const colorIds=index(colors),objectIds=index(objects);
  function attributes(text) {
    const found=[];
    for (const m of text.matchAll(pairs)) {
      if (m.index && /[a-z]/i.test(m[0][0]) && /[a-z]/i.test(text[m.index-1])) continue;
      if (/(?:不是|没有|避免|不要|并非|\b(?:no|not|without)(?: a)?)\s*$/i.test(text.slice(Math.max(0,m.index-16),m.index))) continue;
      if (/^(?:ではない|なし|禁止)/.test(text.slice(m.index+m[0].length))) continue;
      found.push({color:colorIds.findIndex(r=>r.test(m[1])),object:objectIds.findIndex(r=>r.test(m[2])),text:m[0]});
    }
    return found;
  }
  function profileConflicts(board,s,add) {
    const known=new Map();
    for (const id of s.cast) {
      const p=board.profiles?.[id];
      if (!p) continue;
      const inventory=new Map();
      for (const k of ['appearance','wardrobe','props']) {
        for (const item of attributes(p[k])) {
          const prior=inventory.get(item.object);
          inventory.set(item.object,prior===null || prior && prior.color!==item.color ? null : item);
        }
      }
      if (inventory.size) known.set(id,inventory);
    }
    if (!known.size) return;
    const seen=new Set();
    for (const key of ['start','action','end','propState']) {
      for (const clause of (s[key] || '').split(/[，。.,;；\n、]/)) {
        const names=s.cast.length===1 ? s.cast : s.cast.filter(id=>{
          const name=board.cast[id].trim();
          if (!name) return false;
          const pos=clause.indexOf(name);
          if (pos<0) return false;
          const word=/[a-z0-9]/i;
          return !(word.test(name[0]) && pos && word.test(clause[pos-1])) &&
            !(word.test(name.at(-1)) && word.test(clause[pos+name.length] || ''));
        });
        if (names.length!==1) continue;
        const id=names[0], inventory=known.get(id);
        if (!inventory) continue;
        for (const item of attributes(clause)) {
          const prior=inventory.get(item.object), token=[id,key,item.object].join('-');
          if (!prior || prior.color===item.color || seen.has(token)) continue;
          seen.add(token);
          add('profile','shot-'+key,'P'+number(id)+' '+board.cast[id]+' · '+
            t('档案','Profile','設定')+' '+prior.text+' ↔ '+(labels[key] || continuity[key])+' '+item.text);
        }
      }
    }
  }
  return function inspect(board,i,hasCaptions,now=snapshot(i)) {
    const s=board.shots[i], prev=board.shots[i-1];
    const findings=[];
    const add=(code,target,message)=>findings.push({code,target,message});
    const missing=(text,target,label)=>{
      const tokens=[...new Set(text?.match(/\{\{[^{}]*\}\}/g))];
      if (tokens.length) add('variable',target,label+' · '+tokens.join(' '));
    };
    if (!validDuration(s.seconds)) add('duration','shot-duration',error);
    if (now.text.includes('{{')) {
      const field=t('仍有未填变量','Unfilled fields','未入力の変数');
      for (const k of ['look','direction']) missing(board[k],'board-'+k,field);
      missing(board.places[s.place],'places-'+s.place,field);
      for (const id of s.cast) {
        missing(board.cast[id],'cast-'+id,field);
        for (const k of ['appearance','wardrobe','props']) missing(board.profiles?.[id]?.[k],'profile-'+id+'-'+k,field);
      }
      for (const k of [...Object.keys(labels),...Object.keys(continuity)]) missing(s[k],'shot-'+k,field);
    }
    missing(now.negative,'negative',t('负面词仍有未填变量','Unfilled negative prompt','ネガティブ指定に未入力の変数'));
    if (s.castRecord!==undefined && s.castRecord!==castRecord(s,board))
      add('profile',s.cast.length?'shot-approve':'shot-people',t('出镜人物、外貌、服装或道具与确认时不同','Cast, appearance, outfit or props changed since approval','確認後に人物・外見・衣装・小道具が変更されました'));
    if (s.castImageChanged)
      add('profile',s.cast.length?'shot-approve':'shot-people',t('角色参考图已变动，请重新确认','Cast reference changed. Approve again','人物の参考画像を再確認'));
    const pick=s.takes?.find(v=>v.chosen);
    if (pick) {
      const reason=shotTakes.reason(t,pick,now);
      if (reason) add('take','shot-takes',t('选用版','Selected take','採用版')+' · '+reason);
      if (clipInspection.verdict(pick.assessment)==='fix' || clipInspection.issues(t,pick.assessment).length)
        add('take','shot-takes',t('选用版本有待修项或规格偏差','Selected take has revisions or specification issues','採用版の修正点・仕様を確認'));
    }
    const review=boardDirector.captionReview(s);
    if (review) {
      const excerpt=text=>text?.trim().replace(/\s+/g,' ').slice(0,100) || '—';
      const mismatch=review.changed ?
      t('对白已变化，请核对字幕','Dialogue changed. Review captions','音声変更後の字幕を確認') :
      t('字幕与声音原文不同，请核对或确认保留','Captions differ from audio text. Check or keep them.','字幕と音声の記述が異なります。維持するか確認してください。');
      const detail=review.lines.length!==s.cues.length ?
        t('字幕行数 / 原文行数','Caption / source lines','字幕行数 / 原文行数')+' '+s.cues.length+' / '+review.lines.length :
        t('字幕','Caption','字幕')+' '+(review.at+1)+' · '+excerpt(s.cues[review.at].text)+' ↔ '+excerpt(review.lines[review.at]);
      add('caption','cue-text-'+review.at,mismatch+' · '+detail);
    }
    if (hasCaptions && !s.cues?.length && boardDirector.sourceLines(s,'dialogue').length)
      add('caption','cue-add',t('本镜有对白，尚无字幕','Dialogue without captions','台詞に字幕がありません'));
    s.cues?.forEach((cue,j)=>{
      const target='cue-text-'+j, name=t('字幕','Caption','字幕')+' '+(j+1);
      if (!cue.text.trim()) add('caption',target,name+' · '+t('空行不会导出','Empty cue omitted from export','空欄は出力されません'));
      missing(cue.text,target,name);
    });
    cameraConflict(board,s,add);
    profileConflicts(board,s,add);
    if (board.format==='veo' && !s.camera.trim()) add('format','shot-camera',t('Veo · 补充构图或运镜','Veo · add framing or camera motion','Veo · 構図やカメラを追加'));
    if (board.format==='kling' && !s.cast.some(id=>board.cast[id].trim())) add('format','shot-people',t('Kling · 核对主体','Kling · check subject','Kling · 被写体を確認'));
    if (board.format==='seedance' && !s.start.trim() && !s.end.trim()) add('format','shot-start',t('Seedance · 补充首尾状态','Seedance · add frame states','Seedance · 開始・終了状態を追加'));
    if (!s.action.trim()) add('required','shot-action',t('缺少动作','Missing action','動作が未記入'));
    if (!board.places[s.place].trim()) add('required','places-'+s.place,t('缺少场景','Missing location','場所が未記入'));
    for (const id of s.cast) {
      const name=board.cast[id].trim();
      if (!name) add('required','cast-'+id,t('出镜主体未命名','Unnamed subject','被写体の名前が未記入'));
      else if (board.cast.some((other,j)=>j!==id && other.trim()===name))
        add('profile','cast-'+id,t('存在同名主体，请核对档案','Duplicate subject name. Check profiles.','同じ名前の被写体を確認'));
    }
    if (prev && !s.jump) {
      for (const [key,label] of Object.entries(continuity)) {
        const before=prev[key]?.trim() || '', after=s[key]?.trim() || '';
        if (before!==after) add('cut','shot-'+key,label+' · '+(before||'—')+' → '+(after||'—'));
      }
      if (prev.place!==s.place) add('cut','shot-place',t('场景改变','Location changed','場所が変化'));
      if (prev.cast.length!==s.cast.length || prev.cast.some(id=>!s.cast.includes(id)))
        add('cut','shot-people',t('出镜主体改变','Cast changed','被写体が変化'));
      if (!prev.end.trim() || !s.start.trim()) add('cut',prev.end.trim()?'shot-start':'previous-end',t('补齐前镜结束与本镜开始','Complete both sides of this cut','前後の状態を記入'));
      else if (prev.end.trim()!==s.start.trim()) add('cut','shot-start',t('前后状态文字不同','State descriptions differ','前後の記述が不一致')+' · '+prev.end.trim()+' → '+s.start.trim());
    }
    return findings;
  };
}

// A written exercise with six intentional findings. No footage or model run is implied.
function preflightExample(t) {
  const arrival=t('列车还没到。','The train is not here yet.','電車はまだ来ていない。');
  const name=t('阿宁','Ning','寧');
  const shared={cast:[0],place:0,jump:false,seconds:'3'};
  return {
    cast:[name],places:[t('雨夜的站台','Station platform on a rainy night','雨の夜のホーム')],
    profiles:[{appearance:t('黑发','Black hair','黒髪'),wardrobe:t('蓝色外套','Blue coat','青いコート'),props:t('黑伞','Black umbrella','黒い傘')}],
    look:t('冷白顶灯，地面有积水','Cool overhead lights and puddles','白い天井灯と水たまり'),
    shots:[
      {...shared,cast:[0],action:t('阿宁收起黑伞。','Ning closes a black umbrella.','寧が黒い傘を閉じる。'),
        start:t('伞已打开','Umbrella open','傘は開いている'),end:t('伞已合上','Umbrella closed','傘は閉じている'),
        camera:t('固定机位，中景','Static camera, medium shot','固定カメラ、中景'),sound:t('雨声','Rain','雨音')},
      {...shared,action:t('阿宁穿红色外套，提着白伞看向轨道。','Ning wears a red coat and holds a white umbrella, facing the tracks.','寧は赤いコートを着て白い傘を持ち、線路を見る。'),
        start:t('伞已打开','Umbrella open','傘は開いている'),end:t('望向{{方向}}','Looking {{direction}}','{{方向}}を見る'),
        camera:t('同时推近和拉远','Push in and pull back simultaneously','ズームインとズームアウトを同時に'),
        sound:name+'：'+arrival,cues:[{from:100,to:900,text:t('列车到了。','The train is here.','電車が来た。')}]}
    ]
  };
}
