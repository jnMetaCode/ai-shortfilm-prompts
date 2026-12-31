// Prefer the same generated, separated fields used by the editor.
// Non-editor modules and archives retain their prose or fenced examples.
function libraryCopy(path,md) {
  const ja=path.match(/^templates\/ja\/([\w-]+)\.md$/);
  if (ja) return window.JA_GENRES?.find(g=>g.id===ja[1]) || null;
  const match=path.match(/^templates\/([\w-]+)(\.zh)?\.md$/);
  const genre=match && window.BUILDER_DATA?.[match[2]?'zh':'en'].find(g=>g.id===match[1]);
  if (genre) return genre;
  return md?.trim() ? {prompt:extractPrompt(md),negative:''} : null;
}
async function libraryFetch(url) {
  const response=await fetch(url);
  if (!response.ok) throw Error(String(response.status));
  const md=await response.text();
  if (!md.trim() || /^\s*<(?:!doctype html|html)\b/i.test(md)) throw Error('Invalid document');
  return md;
}
async function libraryWrite(text) {
  if (!text?.trim()) throw Error('Empty selection');
  await navigator.clipboard.writeText(text);
}
function extractPrompt(md){
  // 1) 优先抓「完整提示词 / complete prompt」整段（worked example：含正文段 + 围栏块）
  const lines=md.split("\n");
  const re=/^#{1,4}\s.*(完整提示词|complete prompt|copy-paste|可直接复制)/i;
  let start=-1;
  for(let i=0;i<lines.length;i++){if(re.test(lines[i])){start=i+1;break;}}
  if(start>=0){
    let end=lines.length;
    for(let i=start;i<lines.length;i++){if(/^##\s/.test(lines[i])){end=i;break;}}
    const region=lines.slice(start,end).join("\n").replace(/^\s*-{3,}\s*$/gm,"").trim();
    if(region)return region;
  }
  // 2) 退而求其次：所有围栏代码块
  const blocks=[...md.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map(m=>m[1].trim());
  if(blocks.length)return blocks.join("\n\n");
  // 3) 全文
  return md.trim();
}
