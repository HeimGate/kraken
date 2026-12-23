(() => {
  'use strict';
  const candidates = JSON.parse(document.querySelector('#candidate-data').textContent);
  const frame=document.querySelector('#design-frame');
  frame.addEventListener('load',()=>frame.contentWindow?.postMessage({type:'asgard:measure'},'*'));
  let selected=Number(document.querySelector('[data-candidate][aria-pressed="true"]')?.dataset.candidate||0);
  function choose(index,writeURL=true){
    if(!candidates[index])return;
    selected=index;const item=candidates[index];
    document.querySelectorAll('[data-candidate]').forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.candidate)===index?'true':'false'));
    document.querySelector('#selected-name').textContent=item.name;
    document.querySelector('#selected-description').textContent=item.description;
    document.querySelector('#selected-fonts').textContent=item.fonts.join(' / ');
    document.querySelector('#selected-keywords').textContent=item.keywords.join(' · ');
    document.querySelector('#preview-title').textContent=`${item.number} / ${item.english}`;
    document.querySelector('#open-design').href=item.file;
    frame.title=item.name+' 디자인 미리보기';frame.style.height='1000px';frame.src=item.file+'?embed=1';
    if(writeURL){try{history.replaceState(null,'','#'+item.id);}catch{}}
  }
  document.querySelectorAll('[data-candidate]').forEach(button=>button.addEventListener('click',()=>choose(Number(button.dataset.candidate))));
  document.querySelectorAll('[data-select-preview]').forEach(button=>button.addEventListener('click',()=>{choose(Number(button.dataset.selectPreview));document.querySelector('.gallery-layout').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}));
  document.querySelectorAll('[data-device]').forEach(button=>button.addEventListener('click',()=>{
    document.querySelectorAll('[data-device]').forEach(node=>node.setAttribute('aria-pressed',node===button?'true':'false'));
    document.querySelector('.preview-stage').classList.toggle('is-mobile',button.dataset.device==='mobile');frame.style.height='1000px';
    setTimeout(()=>frame.contentWindow?.postMessage({type:'asgard:measure'},'*'),220);
  }));
  document.querySelector('#show-tokens').addEventListener('click',()=>frame.contentWindow?.postMessage({type:'asgard:tokens'},'*'));
  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||event.data?.type!=='asgard:height')return;
    const height=Number(event.data.height);if(Number.isFinite(height))frame.style.height=Math.ceil(Math.min(5000,Math.max(700,height)))+'px';
  });
  const hash=decodeURIComponent(location.hash.slice(1));const initial=candidates.findIndex(item=>item.id===hash);if(initial>=0)choose(initial,false);
  window.addEventListener('hashchange',()=>{const index=candidates.findIndex(item=>item.id===location.hash.slice(1));if(index>=0&&index!==selected)choose(index,false);});
})();
