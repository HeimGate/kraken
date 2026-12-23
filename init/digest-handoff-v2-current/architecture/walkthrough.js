(() => {
  const data = JSON.parse(document.getElementById('flow-data').textContent);
  const select = document.getElementById('flow-select');
  const range = document.getElementById('flow-position');
  const previous = document.getElementById('flow-previous');
  const next = document.getElementById('flow-next');
  const play = document.getElementById('flow-play');
  const journey = document.getElementById('journey');
  let scene = data.scenarios.find(item => item.id === select.value);
  let position = 0;
  let timer = null;
  const text = (id, value) => { document.getElementById(id).textContent = value; };
  const place = id => {
    const node = data.nodes[id];
    const [network, host] = data.groups[node.group];
    return `${node.name} · ${network} · ${host}`;
  };
  const stop = () => {
    clearInterval(timer); timer = null;
    play.textContent = '흐름 재생'; play.setAttribute('aria-pressed', 'false');
  };
  const render = () => {
    const step = scene.steps[position];
    range.max = scene.steps.length - 1;
    range.value = position;
    range.setAttribute('aria-valuetext', `${position + 1} / ${scene.steps.length}: ${step.title}`);
    previous.disabled = position === 0;
    next.disabled = position === scene.steps.length - 1;
    text('flow-counter', `${position + 1} / ${scene.steps.length}`);
    text('flow-phase', step.phase);
    text('flow-step-title', step.title);
    text('flow-detail', step.detail);
    text('flow-screen', step.screen);
    text('flow-payload', step.payload);
    text('flow-protocol', step.protocol);
    text('flow-sender', place(step.source));
    text('flow-receiver', place(step.target));
    const map = document.querySelector(`[data-flow-scene="${scene.id}"]`);
    const svg = map.querySelector('svg');
    const markers = svg.querySelector('title').id.replace(/-title$/, '');
    const completed = new Set(scene.steps.slice(0, position).flatMap(item => [item.source, item.target]));
    map.querySelectorAll('[data-flow-node]').forEach(node => {
      const active = node.dataset.flowNode === step.source || node.dataset.flowNode === step.target;
      node.setAttribute('opacity', active ? '1' : completed.has(node.dataset.flowNode) ? '.96' : '.88');
      const rect = node.querySelector('rect');
      rect.setAttribute('stroke-width', active ? '3' : '1.5');
    });
    map.querySelectorAll('[data-flow-edge]').forEach(edge => {
      const forward = edge.dataset.source === step.source && edge.dataset.target === step.target;
      const reverse = edge.dataset.target === step.source && edge.dataset.source === step.target;
      const active = forward || reverse;
      edge.setAttribute('stroke', active ? '#285c94' : '#a4b4c3');
      edge.setAttribute('stroke-width', active ? '4' : '1.5');
      edge.setAttribute('opacity', active ? '1' : '.4');
      edge.removeAttribute('marker-start'); edge.removeAttribute('marker-end');
      edge.setAttribute(reverse ? 'marker-start' : 'marker-end', `url(#${markers}-arrow-${active ? 'ops' : 'muted'})`);
    });
    if (dialog.open) refreshExpandedMap();
  };
  const choose = id => {
    stop(); scene = data.scenarios.find(item => item.id === id); position = 0;
    select.value = id;
    document.querySelectorAll('[data-flow-scene]').forEach(map => { map.hidden = map.dataset.flowScene !== id; });
    text('flow-intro', scene.intro);
    text('flow-condition', scene.condition || '명시된 서비스와 라우팅이 준비된 상태를 가정합니다.');
    text('flow-note', scene.note);
    document.getElementById('flow-note').hidden = !scene.note;
    text('flow-references', `설계 근거: ${scene.refs.join(' / ')}`);
    document.querySelectorAll('[data-flow-export]').forEach(button => { button.dataset.diagram = scene.diagram; });
    render();
  };
  const moveStep = direction => {
    stop(); position = Math.max(0, Math.min(scene.steps.length - 1, position + direction)); render();
  };
  previous.addEventListener('click', () => moveStep(-1));
  next.addEventListener('click', () => moveStep(1));
  range.addEventListener('input', () => { stop(); position = Number(range.value); render(); });
  select.addEventListener('change', () => choose(select.value));
  play.addEventListener('click', () => {
    if (timer !== null) { stop(); return; }
    if (position === scene.steps.length - 1) position = 0;
    play.textContent = '일시정지'; play.setAttribute('aria-pressed', 'true'); render();
    timer = setInterval(() => {
      if (position >= scene.steps.length - 1) { stop(); return; }
      position += 1; render();
      if (position === scene.steps.length - 1) stop();
    }, 1400);
  });
  document.querySelectorAll('[data-open-flow]').forEach(button => button.addEventListener('click', () => {
    choose(button.dataset.openFlow);
    document.getElementById('journey').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    journey.querySelector('.diagram-viewport').focus({preventScroll:true});
  }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  const dialog = document.getElementById('flow-dialog');
  const canvas = document.getElementById('flow-dialog-canvas');
  let zoom = 1;
  let expandedScene = null;
  const resizeMap = () => {
    const svg = canvas.querySelector('svg');
    if (svg) svg.style.width = `${Math.max(280, canvas.clientWidth) * zoom}px`;
    text('flow-zoom-value', `${Math.round(zoom * 100)}%`);
  };
  const refreshExpandedMap = () => {
    const sameScene = expandedScene === scene.id;
    const left = sameScene ? canvas.scrollLeft : 0;
    const top = sameScene ? canvas.scrollTop : 0;
    const svg = document.querySelector(`[data-flow-scene="${scene.id}"] svg`);
    const prefix = svg.querySelector('title').id.replace(/-title$/, '');
    canvas.innerHTML = new XMLSerializer().serializeToString(svg).replaceAll(prefix, `${prefix}-expanded`);
    text('flow-dialog-title', `${scene.title} · ${position + 1} / ${scene.steps.length}`);
    expandedScene = scene.id; resizeMap();
    canvas.scrollTo({left, top, behavior:'instant'});
  };
  document.getElementById('flow-open').addEventListener('click', () => {
    stop();
    zoom = 1; expandedScene = null; dialog.showModal(); refreshExpandedMap();
  });
  document.getElementById('flow-dialog-close').addEventListener('click', () => dialog.close());
  document.getElementById('flow-zoom-in').addEventListener('click', () => { zoom = Math.min(3, zoom + .25); resizeMap(); });
  document.getElementById('flow-zoom-out').addEventListener('click', () => { zoom = Math.max(.5, zoom - .25); resizeMap(); });
  window.addEventListener('resize', () => { if (dialog.open) resizeMap(); });
  document.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (target instanceof Element) {
      if (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"], [role="combobox"], [role="slider"]')) return;
      // Other architecture figures retain their own native scrolling behavior.
      if (target.closest('.diagram-viewport') && !journey.contains(target) && !dialog.contains(target)) return;
    }
    const bounds = journey.getBoundingClientRect();
    if (!dialog.open && !journey.contains(document.activeElement) && (bounds.bottom <= 0 || bounds.top >= innerHeight)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      moveStep(event.key === 'ArrowLeft' ? -1 : 1);
    } else {
      const index = data.scenarios.findIndex(item => item.id === scene.id);
      const nextIndex = Math.max(0, Math.min(data.scenarios.length - 1, index + (event.key === 'ArrowUp' ? -1 : 1)));
      if (nextIndex !== index) choose(data.scenarios[nextIndex].id);
    }
  });
  choose(scene.id);
})();
