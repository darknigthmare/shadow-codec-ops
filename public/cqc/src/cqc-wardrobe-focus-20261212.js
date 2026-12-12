/* The native selector highlights the equipped look, but gives focus to the
 * first button on open. Start navigation on the highlighted option without
 * selecting or loading it a second time. */
(function(doc){
  'use strict';
  const initialized=new WeakSet();
  doc.addEventListener('focusin',event=>{
    const dialog=event.target.closest?.('dialog.cqc-wardrobe-dialog[open]');
    if(!dialog||initialized.has(dialog))return;
    initialized.add(dialog);
    // showModal focuses synchronously, before the wardrobe sets aria-selected.
    queueMicrotask(()=>{
      if(!dialog.open)return;
      const list=dialog.querySelector('.cqc-wardrobe-list');
      const selected=()=>list?.querySelector('[aria-selected="true"]');
      const current=selected();
      if(!current)return;
      if(list.contains(doc.activeElement))current.focus({preventScroll:true});
      const reveal=()=>{
        const option=selected();
        if(!option||!dialog.open)return;
        const row=option.getBoundingClientRect(),box=list.getBoundingClientRect();
        if(row.top<box.top)list.scrollTop+=row.top-box.top;
        else if(row.bottom>box.bottom)list.scrollTop+=row.bottom-box.bottom;
      };
      reveal();
      if(typeof ResizeObserver==='function'){
        const resize=new ResizeObserver(reveal);
        resize.observe(list);
        dialog.addEventListener('close',()=>resize.disconnect(),{once:true});
      }
    });
  });
})(document);
