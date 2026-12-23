(() => {
  const frames=[document.querySelector('#light'),document.querySelector('#dark')];
  const selector=document.querySelector('#view');
  const requested=new URLSearchParams(location.search).get('view');
  let view=['services','map','servers','jobs'].includes(requested)?requested:'services';
  const heights={light:792,dark:792};
  function resize(){frames.forEach(frame=>{const width=frame.parentElement.parentElement.clientWidth,scale=Math.min(width/1280,1);frame.style.width='1280px';frame.style.height=`${heights[frame.id]}px`;frame.style.transform=`scale(${scale})`;frame.parentElement.style.height=`${heights[frame.id]*scale}px`;});}
  function updateView(next){view=next;selector.value=view;document.querySelector('#back').href=`asgard-halo-orbit.html?view=${view}`;history.replaceState(null,'',`${location.pathname}?view=${view}`);frames.forEach(frame=>frame.contentWindow.postMessage({type:'asgard-unified-navigate',view},'*'));}
  frames.forEach(frame=>{frame.src=`asgard-halo-orbit.html?embed=1&theme=${frame.id}&view=${view}`;});
  selector.value=view;
  document.querySelector('#back').href=`asgard-halo-orbit.html?view=${view}`;
  selector.addEventListener('change',()=>updateView(selector.value));
  window.addEventListener('message',event=>{const frame=frames.find(frame=>frame.contentWindow===event.source);if(!frame)return;if(event.data?.type==='asgard-unified-height'&&Number.isFinite(event.data.height)&&event.data.height>200&&event.data.height<10000){heights[frame.id]=event.data.height;resize();}if(event.data?.type==='asgard-unified-view'&&['services','map','servers','jobs'].includes(event.data.view))updateView(event.data.view);});
  new ResizeObserver(resize).observe(document.querySelector('main'));
  resize();
})();
