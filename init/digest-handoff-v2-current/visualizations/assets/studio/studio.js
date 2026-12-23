(() => {
  const designs=window.ASGARD_DESIGNS;
  const sources={'Things':'https://culturedcode.com/things/','Mimestream':'https://mimestream.com/','NASA Eyes':'https://eyes.nasa.gov/apps/solar-system/','Railway':'https://railway.com/','Notion Calendar':'https://www.notion.com/product/calendar','Linear':'https://linear.app/now/behind-the-latest-design-refresh','Spline':'https://spline.design/','Apple Vision Pro':'https://www.apple.com/apple-vision-pro/','Vercel':'https://vercel.com/geist/colors','Lusion':'https://lusion.co/','Resend':'https://resend.com/','Framer':'https://www.framer.com/'};
  let selected=designs.find(d=>d.id===location.hash.slice(1))||designs[1];
  let second=designs[0],comparing=false,mode='all',device=innerWidth<640?'mobile':'desktop';
  const heights={};const $=s=>document.querySelector(s);const path=d=>`candidates/asgard-${d.number}-${d.id}.html`;
  function renderChoices(){
    $('#design-grid').innerHTML=designs.filter(d=>mode==='all'||d.mode===mode).map(d=>`<button class="design-option" data-select="${d.id}" aria-pressed="${selected.id===d.id}" aria-label="${d.number} ${d.name}, ${d.subtitle}"><div class="thumbnail-wrap"><img src="previews/studio/${d.id}-desktop.png" alt="${d.name} 시안의 실제 화면" width="1280" height="860"><span class="selection-check" aria-hidden="true">✓</span></div><div class="option-caption"><span class="option-number">${d.number}</span><strong>${d.name}</strong><small>${d.english}</small></div><p class="option-subtitle">${d.subtitle}</p></button>`).join('');
  }
  function resizeFrame(slot){
    const frame=$(`#preview-${slot}`),shell=$(`#shell-${slot}`),viewport=shell.querySelector('.device-viewport');
    shell.classList.toggle('mobile-frame',device==='mobile');
    const width=device==='mobile'?390:1280,pad=device==='mobile'?(innerWidth<600?12:22):0,available=Math.max(100,shell.clientWidth-pad),scale=Math.min(1,available/width);
    const height=heights[`${frame.dataset.design}-${device}`]||(device==='mobile'?1200:1000);
    frame.style.width=`${width}px`;frame.style.height=`${height}px`;frame.style.transform=`scale(${scale})`;
    viewport.style.width=`${width*scale}px`;viewport.style.height=`${height*scale}px`;
  }
  function loadFrame(slot,design){const frame=$(`#preview-${slot}`);if(frame.dataset.design!==design.id){frame.dataset.design=design.id;frame.src=path(design)}frame.title=`Asgard ${design.name} 디자인 미리보기`;resizeFrame(slot)}
  function renderDetails(){
    $('#selected-number').textContent=selected.number;$('#selected-name').innerHTML=`${selected.name}<small>${selected.english}</small>`;$('#selected-subtitle').textContent=selected.subtitle;$('#open-candidate').href=path(selected);
    $('#note-title').textContent=`${selected.name}에 담은 변화`;$('#note-description').textContent=selected.description;
    $('#reference-links').innerHTML=`<span>참고한 방향</span>${selected.references.map(ref=>`<a href="${sources[ref]}" target="_blank" rel="noopener">${ref} ↗</a>`).join('')}`;
    $('#download-css').href=`tokens/studio/asgard-${selected.number}-${selected.id}.css`;$('#download-css').download=`asgard-${selected.id}.css`;
    $('#color-tokens').innerHTML=[['canvas','배경'],['surface','패널'],['sidebar','탐색 영역'],['ink','본문'],['accent','강조'],['cta','주요 버튼']].map(([key,label])=>`<div class="color-token"><div class="swatch" style="background:${selected.colors[key]}"></div><strong>${label}</strong><code>${selected.colors[key]}</code></div>`).join('');
    $('#type-value').textContent=selected.font.replace(' Variable','');$('#radius-value').textContent=`${selected.radius}px`;$('#compare-a').value=selected.id;$('#compare-b').value=second.id;
  }
  function choose(id){selected=designs.find(d=>d.id===id)||selected;history.replaceState(null,'',`#${selected.id}`);renderChoices();renderDetails();loadFrame('a',selected)}
  function setDevice(value){device=value;document.querySelectorAll('[data-device]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.device===device)));resizeFrame('a');if(comparing)resizeFrame('b')}
  function setCompare(value){comparing=value;$('#compare-toggle').setAttribute('aria-pressed',String(comparing));$('#comparison-controls').hidden=!comparing;$('#shell-b').hidden=!comparing;$('#preview-grid').classList.toggle('comparing',comparing);if(comparing){if(second.id===selected.id)second=designs.find(d=>d.id!==selected.id);loadFrame('b',second);$('#compare-b').value=second.id}resizeFrame('a')}
  for(const id of ['compare-a','compare-b'])$('#'+id).innerHTML=designs.map(d=>`<option value="${d.id}">${d.number} ${d.name} · ${d.english}</option>`).join('');
  document.addEventListener('click',event=>{const option=event.target.closest('[data-select]');if(option){const scrollToPreview=innerWidth<640||!!option.closest('.recommendation');choose(option.dataset.select);if(scrollToPreview)document.querySelector('.preview-section').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});return}const filter=event.target.closest('[data-mode]');if(filter){mode=filter.dataset.mode;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));renderChoices();return}const size=event.target.closest('[data-device]');if(size)setDevice(size.dataset.device)});
  function downloadText(contents,name,type){const url=URL.createObjectURL(new Blob([contents],{type}));const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  $('#download-css').addEventListener('click',event=>{event.preventDefault();downloadText(window.asgardTokenCSS(selected),`asgard-${selected.id}.css`,'text/css;charset=utf-8')});
  $('.json-link').addEventListener('click',event=>{event.preventDefault();downloadText(JSON.stringify(designs,null,2)+'\n','asgard-designs.json','application/json')});
  $('#compare-toggle').addEventListener('click',()=>setCompare(!comparing));$('#compare-a').addEventListener('change',event=>choose(event.target.value));$('#compare-b').addEventListener('change',event=>{second=designs.find(d=>d.id===event.target.value);loadFrame('b',second)});
  window.addEventListener('message',event=>{if(event.data?.type!=='asgard-preview-height')return;const slot=['a','b'].find(slot=>$(`#preview-${slot}`).contentWindow===event.source);if(!slot)return;const frame=$(`#preview-${slot}`);if(frame.dataset.design!==event.data.id)return;const value=Number(event.data.height);if(!Number.isFinite(value)||value<100||value>12000)return;const reportedDevice=event.data.width<640?'mobile':'desktop';heights[`${event.data.id}-${reportedDevice}`]=value;if(reportedDevice===device)resizeFrame(slot)});
  const observer=new ResizeObserver(()=>{resizeFrame('a');if(comparing)resizeFrame('b')});observer.observe($('#preview-grid'));window.addEventListener('resize',()=>{resizeFrame('a');if(comparing)resizeFrame('b')});
  renderChoices();renderDetails();loadFrame('a',selected);setDevice(device);
})();
