// Pointer capture keeps a drag on its original card, including when the strip scrolls.
// A drag only commits on release. Escape, pointer cancellation and redraw discard it.
function attachTimeline(strip,cards,shots,{t,number,commit,pause,validDuration}) {
  const hint=studioNode(strip.parentNode,'p','','timeline-status');
  hint.setAttribute('role','status');
  const help=t('拖动卡片换序，触屏请拖底部秒数栏。拖右边缘调整时长，或在下方输入秒数。',
    'Drag a card to reorder. On touchscreens use the bottom grip. Drag the right edge to retime or enter seconds below.',
    'カードをドラッグして並べ替えます。タッチ操作は下の秒数表示を使います。右端のドラッグか秒数欄で尺を調整します。');
  hint.textContent=help;
  const unit=28;
  const width=seconds=>Math.min(540,126+unit*(Number(seconds)||0))+'px';
  let drag=null, timer=null;
  function refresh(){
    cards.forEach((card,i)=>{
      card.style.flexBasis=width(validDuration(shots[i].seconds)?shots[i].seconds:0);
      card.querySelector('i').textContent=shots[i].seconds+' s';
    });
  }
  function mark(){
    const d=drag;
    if (d.resize) {
      const delta=d.x-d.start;
      d.tenths=Math.min(6000,Math.max(1,d.original+Math.round(delta*10/unit)));
      const seconds=d.tenths/10;
      d.card.style.flexBasis=width(seconds);
      d.card.querySelector('i').textContent=seconds+' s';
      hint.textContent=number(d.index)+'　'+d.original/10+' → '+seconds+' s';
      return;
    }
    let dest=d.index;
    cards.forEach((card,i)=>{
      const r=card.getBoundingClientRect();
      const center=r.left+r.width/2;
      if (i<d.index && d.x<=center) dest=Math.min(dest,i);
      if (i>d.index && d.x>=center) dest=Math.max(dest,i);
    });
    cards[d.target].classList.remove('insert-left','insert-right');
    d.target=dest;
    if (dest!==d.index) cards[dest].classList.add(dest<d.index?'insert-left':'insert-right');
    hint.textContent=number(d.index)+' → '+number(dest);
  }
  function scroll(){
    timer=null;
    if (!drag || !strip.isConnected) return;
    const edge=strip.getBoundingClientRect(), x=drag.x;
    const step=x<edge.left+26 ? -12 : x>edge.right-26 ? 12 : 0;
    if (!step) return;
    const before=strip.scrollLeft;
    strip.scrollLeft+=step;
    if (before!==strip.scrollLeft) {
      mark();
      timer=requestAnimationFrame(scroll);
    }
  }
  function finish(apply) {
    if (!drag) return;
    const d=drag;
    drag=null;
    if (timer!==null) cancelAnimationFrame(timer);
    timer=null;
    document.removeEventListener('keydown',escape);
    window.removeEventListener('blur',cancel);
    if (d.card.hasPointerCapture?.(d.pointer)) d.card.releasePointerCapture(d.pointer);
    d.card.classList.remove('dragging');
    cards[d.target].classList.remove('insert-left','insert-right');
    hint.textContent=help;
    if (d.moved) {
      const suppress=event=>{event.preventDefault();event.stopImmediatePropagation();};
      d.card.addEventListener('click',suppress,true);
      setTimeout(()=>d.card.removeEventListener('click',suppress,true),0);
    }
    if (!apply || !d.moved) return refresh();
    if (d.resize && d.tenths!==d.original) {
      shots[d.index].seconds=String(d.tenths/10);
      commit(d.index);
    } else if (!d.resize && d.target!==d.index) {
      shots.splice(d.target,0,shots.splice(d.index,1)[0]);
      commit(d.target);
    } else refresh();
  }
  function cancel(){finish(false);}
  function escape(event){if (event.key==='Escape') cancel();}
  cards.forEach((card,index)=>{
    const grip=studioNode(card,'i');
    grip.title=t('拖动换序','Drag to reorder','ドラッグで並べ替え');
    const handle=studioNode(card,'b');
    handle.title=t('拖动改变时长','Drag to retime','ドラッグで尺を調整');
    handle.className='retime';
    card.ondragstart=()=>false;
    card.onpointerdown=e=>{
      if (drag || e.button!==0 || e.isPrimary===false) return;
      const resize=e.target===handle;
      if (resize && !validDuration(shots[index].seconds)) return;
      if (e.pointerType==='touch' && !resize && e.target!==grip) return;
      card.setPointerCapture(e.pointerId);
      drag={pointer:e.pointerId,index,card,start:e.clientX,x:e.clientX,target:index,
        resize,moved:false,original:Math.round(Number(shots[index].seconds)*10)};
      document.addEventListener('keydown',escape);
      window.addEventListener('blur',cancel);
    };
    card.onpointermove=e=>{
      if (!drag || drag.pointer!==e.pointerId) return;
      drag.x=e.clientX;
      if (!drag.moved) {
        if (Math.abs(drag.x-drag.start)<4) return;
        drag.moved=true;
        pause();
        card.classList.add('dragging');
      }
      e.preventDefault();
      mark();
      if (!drag.resize && timer===null) timer=requestAnimationFrame(scroll);
    };
    card.onpointerup=e=>{if (drag?.pointer===e.pointerId) finish(true);};
    card.onlostpointercapture=card.onpointercancel=e=>{if (drag?.pointer===e.pointerId) cancel();};
  });
  return {refresh,cancel};
}
