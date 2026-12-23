(() => {
  'use strict';
  const body = document.body;
  const css = getComputedStyle(document.documentElement);
  const get = name => css.getPropertyValue(name).trim();
  const variableNames = ['canvas','surface','surface-raised','ink','ink-muted','line','line-control','accent','accent-hover','accent-active','on-accent','accent-soft','success','warning','danger','focus','font-display','font-body','weight-display','weight-heading','text-xs','text-sm','text-base','text-lg','text-title','text-display','leading-body','leading-heading','space-1','space-2','space-3','space-4','space-5','space-6','space-7','radius-control','radius-panel','radius-pill','control-height','focus-width','focus-offset','shadow-float','duration-fast','duration-normal','easing'];
  ['star-white','star-cold','star-warm','star-opacity','star-opacity-subdued','orbit-duration'].forEach(name=>{if(get('--'+name))variableNames.push(name);});
  const tokenCSS = () => `:root {\n  color-scheme: ${get('color-scheme')};\n${variableNames.map(name=>`  --${name}: ${get('--'+name)};`).join('\n')}\n}\n\n@media (prefers-reduced-motion: reduce) {\n  :root { --duration-fast: 0ms; --duration-normal: 0ms; }\n}\n`;
  let toastTimer;
  function toast(message) {
    let node = document.querySelector('.notice-toast');
    if (!node) { node = document.createElement('div'); node.className = 'notice-toast'; node.setAttribute('role','status'); node.setAttribute('aria-live','polite'); body.append(node); }
    node.textContent = message; node.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(()=>node.hidden=true,2600);
  }
  async function copyCSS() {
    const source = tokenCSS();
    try {
      if (!navigator.clipboard?.writeText) throw new Error('fallback');
      await navigator.clipboard.writeText(source);
      toast('CSS 토큰을 복사했습니다.');
    } catch {
      const dialog = document.querySelector('[data-token-dialog]');
      const holder = dialog?.open ? dialog : body;
      const area=document.createElement('textarea'); area.value=source; area.style.position='fixed'; area.style.inset='0 auto auto -9999px';holder.append(area); area.select();
      const copied=document.execCommand('copy');area.remove();
      toast(copied?'CSS 토큰을 복사했습니다.':'CSS 전체 보기에서 토큰을 선택해 복사하세요.');
    }
  }
  const luminance = hex => {
    const v=hex.match(/[0-9a-f]{2}/gi).map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
    return v[0]*.2126+v[1]*.7152+v[2]*.0722;
  };
  const ratio = (a,b) => {const v=[luminance(a),luminance(b)].sort((x,y)=>x-y);return ((v[1]+.05)/(v[0]+.05)).toFixed(1);};
  function tokenDialog() {
    let dialog=document.querySelector('[data-token-dialog]');
    if (dialog) { if(!dialog.open) dialog.showModal();return; }
    dialog=document.createElement('dialog');dialog.className='showcase-dialog token-dialog';dialog.dataset.tokenDialog='';dialog.setAttribute('aria-labelledby','token-title');
    const palette=[['canvas','앱 배경'],['surface','기본 표면'],['ink','본문'],['ink-muted','보조 글자'],['accent','주요 행동'],['accent-soft','보조 강조'],['success','성공'],['warning','주의'],['danger','오류']];
    dialog.innerHTML=`<div class="between"><div><p class="board-meta">${body.dataset.number} / ${body.dataset.english}</p><h2 id="token-title">${body.dataset.name}</h2></div><button class="dialog-close" data-close-dialog aria-label="토큰 닫기">×</button></div><div class="token-grid">${palette.map(([key,label])=>`<div class="token-swatch"><div class="token-chip" style="background:var(--${key})"></div><strong>${label} · ${key}</strong><code>${get('--'+key)}</code></div>`).join('')}</div><div class="token-type-sample">Asgard · 아스가르드</div><dl class="token-spec"><div><dt>디스플레이 / UI 서체</dt><dd>${body.dataset.fonts}</dd></div><div><dt>모서리 · 컨트롤 / 패널</dt><dd>${get('--radius-control')} / ${get('--radius-panel')}</dd></div><div><dt>간격 스케일</dt><dd>${[1,2,3,4,5,6,7].map(n=>get('--space-'+n)).join(' · ')}</dd></div><div><dt>모션 · 빠른 전환 / 일반 전환</dt><dd>${get('--duration-fast')} / ${get('--duration-normal')}</dd></div></dl><div class="token-components"><button class="button button-primary" data-copy-css>CSS 토큰 복사</button><button class="button button-outline" data-download-css>CSS 저장</button><button class="button button-outline" disabled>비활성 상태</button></div><div><label class="field-label" for="token-field">입력 필드 예시</label><input id="token-field" class="text-input" placeholder="프로젝트 이름"></div><p class="token-contrast">본문 / 배경 ${ratio(get('--ink'),get('--canvas'))}:1 · 보조 글자 / 표면 ${ratio(get('--ink-muted'),get('--surface'))}:1 · 버튼 ${ratio(get('--on-accent'),get('--accent'))}:1</p><details><summary>CSS 전체 보기</summary><pre class="token-code"><code></code></pre></details>`;
    dialog.querySelector('.token-code code').textContent=tokenCSS();
    body.append(dialog);wireDialog(dialog);dialog.showModal();
  }
  function wireDialog(dialog) {
    dialog.querySelectorAll('[data-close-dialog]').forEach(button=>button.addEventListener('click',()=>dialog.close()));
    dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) dialog.close();}});
    dialog.querySelector('[data-copy-css]')?.addEventListener('click',copyCSS);
    dialog.querySelector('[data-download-css]')?.addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([tokenCSS()],{type:'text/css'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`asgard-${body.dataset.theme}-tokens.css`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('CSS 파일을 저장했습니다.');});
  }
  function projectDialog() {
    let dialog=document.querySelector('[data-project-dialog]');
    if(!dialog){
      dialog=document.createElement('dialog');dialog.className='showcase-dialog';dialog.dataset.projectDialog='';dialog.setAttribute('aria-labelledby','project-dialog-title');
      dialog.innerHTML='<form><div class="between"><h2 id="project-dialog-title">새 프로젝트</h2><button type="button" class="dialog-close" data-close-dialog aria-label="닫기">×</button></div><p class="dialog-description">함께할 일에 이름을 붙여보세요.</p><label class="field-label" for="new-project-name">프로젝트 이름</label><input class="text-input" id="new-project-name" name="projectName" placeholder="예: 새로운 항해" required maxlength="40" autocomplete="off"><label class="field-label" for="new-project-area">작업 공간</label><select class="text-input" id="new-project-area"><option>아스가르드</option><option>미드가르드</option><option>알프헤임</option></select><div class="dialog-actions"><button type="button" class="button button-outline" data-close-dialog>취소</button><button class="button button-primary" type="submit">프로젝트 만들기</button></div></form>';
      body.append(dialog);wireDialog(dialog);
      dialog.querySelector('form').addEventListener('submit',event=>{
        event.preventDefault();const input=dialog.querySelector('[name=projectName]');const name=input.value.trim();if(!name){input.setCustomValidity('프로젝트 이름을 입력하세요.');input.reportValidity();return;}input.setCustomValidity('');
        const template=document.querySelector('[data-project-template]');const list=document.querySelector('[data-project-list]');
        if(template&&list){const item=template.content.cloneNode(true);item.querySelector('[data-project-title]').textContent=name;const realm=item.querySelector('.frost-project-realm');if(realm)realm.textContent=dialog.querySelector('#new-project-area').value;list.prepend(item);}
        document.querySelectorAll('[data-search]').forEach(node=>node.value='');
        document.querySelector('[data-filter="all"]')?.click();filterItems();dialog.close();input.value='';toast(`‘${name}’ 프로젝트를 만들었습니다.`);
      });
      dialog.querySelector('[name=projectName]').addEventListener('input',event=>event.target.setCustomValidity(''));
    }
    dialog.showModal();
  }
  function openProject(item) {
    if(!item)return;
    const title=item.querySelector('[data-project-title]')?.textContent.trim()||'프로젝트';
    let dialog=document.querySelector('[data-detail-dialog]');
    if(!dialog){dialog=document.createElement('dialog');dialog.className='showcase-dialog';dialog.dataset.detailDialog='';dialog.setAttribute('aria-labelledby','detail-title');body.append(dialog);}
    dialog.innerHTML='<div class="between"><h2 id="detail-title"></h2><button class="dialog-close" data-close-dialog aria-label="프로젝트 닫기">×</button></div><p class="dialog-description">아스가르드의 프로젝트 기록</p><ul class="details-list"><li><input type="checkbox" id="detail-a" checked><label for="detail-a">프로젝트의 목적과 범위 정리</label></li><li><input type="checkbox" id="detail-b"><label for="detail-b">첫 번째 초안 검토</label></li><li><input type="checkbox" id="detail-c"><label for="detail-c">팀 피드백 반영</label></li></ul><div class="dialog-actions"><button class="button button-outline" data-close-dialog>닫기</button><button class="button button-primary" data-complete-project>완료로 표시</button></div>';
    dialog.querySelector('h2').textContent=title;wireDialog(dialog);
    const complete=dialog.querySelector('[data-complete-project]');complete.disabled=item.dataset.status==='done';if(complete.disabled)complete.textContent='완료한 프로젝트';
    complete.addEventListener('click',()=>{item.dataset.status='done';const status=item.querySelector('[data-project-status]');if(status){status.textContent='완료';status.classList.remove('status-active');status.classList.add('status-done');}const progress=item.querySelector('.frost-progress-track>span');if(progress)progress.style.width='100%';const doneLane=document.querySelector('[data-lane-status="done"] .bridge-lane-items');if(doneLane)doneLane.append(item);filterItems();dialog.close();toast('프로젝트를 완료로 표시했습니다.');});
    dialog.showModal();
  }
  function filterItems() {
    const active=document.querySelector('[data-filter][aria-pressed="true"]')?.dataset.filter||'all';
    const search=(document.querySelector('[data-search]')?.value||'').trim().toLowerCase();
    const items=[...document.querySelectorAll('[data-project-item]')];let visible=0;
    items.forEach(item=>{item.hidden=!(active==='all'||item.dataset.status===active)||!item.textContent.toLowerCase().includes(search);if(!item.hidden)visible++;});
    document.querySelectorAll('[data-filter]').forEach(button=>{const count=button.querySelector('[data-count]');if(count)count.textContent=items.filter(item=>button.dataset.filter==='all'||item.dataset.status===button.dataset.filter).length;});
    document.querySelectorAll('[data-lane]').forEach(lane=>{const count=lane.querySelector('[data-lane-count]');if(count)count.textContent=lane.querySelectorAll('[data-project-item]:not([hidden])').length;});
    const empty=document.querySelector('[data-empty-state]');if(empty)empty.hidden=visible!==0;
  }
  document.querySelectorAll('[data-show-tokens]').forEach(button=>button.addEventListener('click',tokenDialog));
  document.querySelectorAll('[data-copy-css]').forEach(button=>button.addEventListener('click',copyCSS));
  document.querySelectorAll('[data-add-project]').forEach(button=>button.addEventListener('click',projectDialog));
  document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(node=>node.setAttribute('aria-pressed',node===button?'true':'false'));filterItems();}));
  document.querySelectorAll('[data-search]').forEach(input=>input.addEventListener('input',filterItems));
  body.addEventListener('click',event=>{const button=event.target.closest('[data-open-project]');if(button)openProject(button.closest('[data-project-item]'));});
  document.querySelectorAll('[data-choose-world]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-choose-world]').forEach(node=>node.setAttribute('aria-pressed',node===button?'true':'false'));const label=document.querySelector('[data-world-name]');if(label)label.textContent=button.dataset.chooseWorld;toast(`${button.dataset.chooseWorld} 공간을 선택했습니다.`);}));
  function reportHeight(){if(window.parent!==window){const shell=document.querySelector('.app-shell');window.parent.postMessage({type:'asgard:height',height:Math.ceil(shell.getBoundingClientRect().height)},'*');}}
  window.addEventListener('message',event=>{if(event.source!==window.parent)return;if(event.data?.type==='asgard:tokens')tokenDialog();if(event.data?.type==='asgard:copy')copyCSS();if(event.data?.type==='asgard:measure')reportHeight();});
  if(window.parent!==window){new ResizeObserver(reportHeight).observe(document.querySelector('.app-shell'));document.fonts.ready.then(reportHeight);}
  if(location.hash==='#tokens')tokenDialog();
  filterItems();
})();
