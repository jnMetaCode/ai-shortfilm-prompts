// Video bytes enter only a separate, explicitly confirmed render kit.
function roughCut(root,{t,id,download,series,read}) {
  const el=studioNode,button=studioButton;
  const box=el(root,'details','',id('cut'));
  box.className='rough-cut';
  el(box,'summary',t('粗剪成片与角色回看','Rough cut and cast review','ラフカットと人物確認'));
  const intro=t('需要 Python 3.9+、FFmpeg 和 ffprobe。选齐视频后解压，Mac 可打开 render.command，也可在解压目录运行 python3 render_cut.py。按首镜画幅等比适配，按实长硬切并保留原声。烧录字幕还需要 pango-view。',
    'Requires Python 3.9+, FFmpeg and ffprobe. Attach all clips, extract and run python3 render_cut.py or open render.command on Mac. Hard cuts use actual durations, first-shot framing and original audio. Burn-in also requires pango-view.',
    'Python 3.9以上、FFmpeg、ffprobe が必要です。全動画を選び、解凍先で python3 render_cut.py を実行します。Macでは render.command も使えます。最初の画角に合わせ、実尺と元音声でつなぎます。字幕の焼き込みには pango-view も必要です。');
  el(box,'p',intro);
  const how=t('打开新生成的 result/index.html，播放 MP4，按角色核对每镜开头、中段和结尾。仅打包已载入的镜头，请先核对是否缺集。',
    'Open the new result/index.html to play the MP4 and review three frames per shot by cast. Only loaded shots are included. Check for missing episodes.',
    '生成した result/index.html でMP4と人物別の各カット3枚を確認できます。読込済みのカットのみが対象です。話の不足にご注意ください。');
  el(box,'p',how);
  el(box,'p',t('支持 MP4、MOV、WebM、MKV 和 AVI，整包最多 512 MB。默认导出独立 SRT。已烧录字幕的源片无需再次烧录。',
    'MP4, MOV, WebM, MKV or AVI. Up to 512 MB per kit. Captions are exported separately as SRT. Skip burn-in for already captioned footage.',
    'MP4、MOV、WebM、MKV、AVI 対応。合計512 MBまで。字幕はSRTで別途保存します。字幕入りの映像には再度焼き込まないでください。'));
  const controls=el(box,'div');controls.className='studio-tools';
  const fps=el(controls,'select','',id('fps'));
  fps.setAttribute('aria-label',t('成片帧率','Output frame rate','出力フレームレート'));
  for (const n of [24,25,30,60]) fps.add(new Option(n+' fps',String(n)));
  const label=el(controls,'label');
  const burn=el(label,'input','',id('burn'));
  burn.type='checkbox';
  el(label,'span',t('烧录字幕','Burn in subtitles','字幕を焼き込む'));
  const save=button(controls,t('导出含视频的粗剪包','Export kit with videos','動画入りキットを書き出す'),build,id('export'));
  const status=el(box,'p','',id('cut-status'));
  status.setAttribute('role','status');
  let busy=false,revision=0;
  const limit=512*1024*1024;
  const tooLarge=t('粗剪包超过 512 MB，请分批处理。','Kit exceeds 512 MB. Split into batches.','512 MBを超えます。分割してください。');
  function refresh() {
    revision++;
    const {rows,files}=read();
    save.disabled=busy || !rows.length || files.size!==rows.length;
    const missing=rows.filter(r=>!files.has(r.shot)).map(r=>r.code);
    status.textContent=missing.length?t('尚缺','Missing','未選択')+' · '+missing.slice(0,10).join(', ')+(missing.length>10?' …':''):'';
  }
  async function build() {
    const {rows,files}=read();
    if (busy || !rows.length || rows.some(r=>!files.has(r.shot))) return;
    const selected=rows.map(r=>files.get(r.shot));
    const bytes=selected.reduce((sum,f)=>sum+f.size,0);
    if (bytes>limit) {status.textContent=tooLarge;return;}
    if (!confirm(t('这个 ZIP 将包含所选视频原文件（含原声和元数据）、角色档案、提示词、字幕和选用记录。请仅在本机或向可信人员交付。继续？',
      'This ZIP includes original videos with audio and metadata, cast profiles, prompts, captions and selected take notes. Keep it private. Continue?',
      '元動画・音声・メタデータ、人物設定、入力文、字幕、採用記録を含みます。共有先にご注意ください。続けますか？')+'\n'+rows.length+' · '+(bytes/1048576).toFixed(1)+' MB')) return;
    const token=revision;
    busy=save.disabled=true;
    try {
      const manifest=JSON.stringify({type:'shortfilm-cut',version:1,lang:document.documentElement.lang,
        fps:Number(fps.value),burn:burn.checked,shots:rows.map(({shot,code,details})=>({
          code,source:shot.source?.id,planned:shot.seconds,action:shot.action,cues:shot.cues || [],...details()
        }))},null,2);
      const zip=projectZip(limit);
      zip.add('cut.json',manifest);
      zip.add('render_cut.py',window.CUT_RENDERER);
      zip.add('render.command',[
        '#!/bin/sh','set -e','cd "$(dirname "$0")"',
        'export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"',
        'python3 ./render_cut.py',''
      ].join('\n'),true);
      zip.add('START.txt',[intro,how,'','python3 render_cut.py','python3 render_cut.py --plain','python3 render_cut.py --burn'].join('\n'));
      for (const [i,file] of selected.entries()) {
        status.textContent=(i+1)+' / '+selected.length;
        const bytes=new Uint8Array(await file.arrayBuffer());
        if (token!==revision) return;
        zip.add('clips/'+String(i+1).padStart(5,'0')+'.media',bytes);
      }
      download(series?'series-cut':'storyboard-cut',zip.finish(),'zip','application/zip');
      status.textContent=how;
    } catch (err) {
      status.textContent=err instanceof RangeError ? tooLarge : t('无法读取选片，请重新选择。','Could not read the clips. Select again.','動画を読み込めません。再選択してください。');
    } finally {
      busy=false;
      if (token!==revision) refresh();
      else save.disabled=false;
    }
  }
  return {refresh};
}
