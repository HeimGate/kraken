(() => {
  'use strict';
  const canvas=document.getElementById('celestial-sky');
  const context=canvas.getContext('2d',{alpha:true});
  if(!context)return;
  const hero=canvas.closest('.cosmic-hero');
  const worldSelect=document.getElementById('cosmic-world-select');
  const pauseButton=document.getElementById('cosmic-pause');
  const dimButton=document.getElementById('cosmic-dim');
  const realmButtons=[...hero.querySelectorAll('[data-realm]')];
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const tokens=getComputedStyle(document.documentElement);
  const color=name=>tokens.getPropertyValue(name).trim();
  const palette=[color('--star-white'),color('--star-cold'),color('--star-warm')];
  const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;};
  function randomGenerator(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let value=Math.imul(seed^seed>>>15,1|seed);value=value+Math.imul(value^value>>>7,61|value)^value;return((value^value>>>14)>>>0)/4294967296;};}
  let random=randomGenerator(819207);
  const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(random(),1e-8)))*Math.cos(2*Math.PI*random());
  const sprites=palette.map(hex=>{
    const sprite=document.createElement('canvas');sprite.width=sprite.height=128;
    const c=sprite.getContext('2d');const gradient=c.createRadialGradient(64,64,0,64,64,64);
    gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.035,'rgba(255,255,255,.95)');gradient.addColorStop(.09,rgba(hex,.62));gradient.addColorStop(.23,rgba(hex,.18));gradient.addColorStop(.5,rgba(hex,.035));gradient.addColorStop(1,rgba(hex,0));
    c.fillStyle=gradient;c.fillRect(0,0,128,128);return sprite;
  });
  const background=document.createElement('canvas');
  const galaxy=document.createElement('canvas');
  let width=0,height=0,ratio=1,radius=1,centerX=0,centerY=0,layerSize=0;
  let animation=0,lastStamp=0,elapsed=0,frames=0;
  let paused=false,visible=true,selected=0;
  let pointer={x:0,y:0},offset={x:0,y:0};
  const brightStars=[];
  const realms=[
    {u:.11,arm:0},{u:.45,arm:0},{u:.64,arm:1},{u:.32,arm:1},{u:.87,arm:0},
    {u:.75,arm:1},{u:.94,arm:1},{u:.64,arm:0},{u:.35,arm:0}
  ];
  const orbitalDuration=Math.max(60,parseFloat(color('--orbit-duration'))||1320);
  function projection(x,y,z=0){const tilt=-.77;return{x:(x*Math.cos(tilt)-y*.64*Math.sin(tilt))*radius,y:(x*Math.sin(tilt)+y*.64*Math.cos(tilt)+z)*radius};}
  function spiral(u,arm=0){const angle=-.95+u*7.7+arm*Math.PI;const r=.026+.98*Math.pow(u,1.35);return{x:Math.cos(angle)*r,y:Math.sin(angle)*r};}
  function sprite(c,index,x,y,size,alpha){c.globalAlpha=alpha;c.drawImage(sprites[index],x-size/2,y-size/2,size,size);}
  function buildScene(){
    const bounds=hero.getBoundingClientRect();const nextWidth=Math.round(bounds.width),nextHeight=Math.round(bounds.height);
    if(!nextWidth||!nextHeight||(nextWidth===width&&nextHeight===height))return;
    width=nextWidth;height=nextHeight;ratio=Math.min(devicePixelRatio||1,1.5);
    const mobile=width<=760;
    centerX=width*(mobile?.59:.68);centerY=height*(mobile?.63:.49);
    radius=Math.min(height*.62,width*(mobile?.7:.37));layerSize=Math.ceil(radius*2.7);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    context.setTransform(ratio,0,0,ratio,0,0);
    background.width=canvas.width;background.height=canvas.height;
    const b=background.getContext('2d');b.setTransform(ratio,0,0,ratio,0,0);b.clearRect(0,0,width,height);
    galaxy.width=galaxy.height=Math.ceil(layerSize*ratio);
    const g=galaxy.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.translate(layerSize/2,layerSize/2);g.globalCompositeOperation='screen';
    random=randomGenerator(819207);brightStars.length=0;
    const ambient=mobile?210:520;
    for(let i=0;i<ambient;i++){
      const x=random()*width,y=random()*height,index=random()<.88?1:2;
      const r=.25+random()*.5;
      b.globalAlpha=.13+random()*.5;b.fillStyle=palette[index];b.beginPath();b.arc(x,y,r,0,Math.PI*2);b.fill();
      if(i%43===0)sprite(b,0,x,y,11+random()*10,.23);
    }
    const count=mobile?4900:8200;
    for(let i=0;i<count;i++){
      const arm=i%2;const u=Math.pow(random(),.88);const path=spiral(u,arm);
      const spread=.006+u*.022;
      const p=projection(path.x+gaussian()*spread,path.y+gaussian()*spread,gaussian()*(.005+u*.013));
      const choice=random(),index=choice<.60?0:choice<.91?1:2;
      const brilliance=random();const size=brilliance>.992?1.6+random()*1.5:brilliance>.94?.85+random()*.65:.28+random()*.55;
      const alpha=.22+Math.pow(random(),.65)*.65;
      g.globalAlpha=alpha;g.fillStyle=palette[index];g.beginPath();g.arc(p.x,p.y,size,0,Math.PI*2);g.fill();
      if(brilliance>.947)sprite(g,index,p.x,p.y,size*(brilliance>.992?21:15),.28+random()*.43);
      if(brilliance>.996)brightStars.push({x:p.x,y:p.y,index,size:28+random()*22,phase:random()*6.28});
    }
    for(let i=0;i<(mobile?1100:2000);i++){
      const p=projection(gaussian()*.039,gaussian()*.039,gaussian()*.012);
      const index=random()<.78?0:1;const size=.35+random()*.7;
      g.globalAlpha=.3+random()*.6;g.fillStyle=palette[index];g.beginPath();g.arc(p.x,p.y,size,0,Math.PI*2);g.fill();
      if(i%43===0)sprite(g,index,p.x,p.y,15+random()*20,.27);
    }
    sprite(g,0,0,0,radius*.67,.42);sprite(g,1,0,0,radius*.28,.46);sprite(g,0,0,0,55,.68);
    // A small number of diffraction spikes keeps the field photographic.
    brightStars.slice(0,11).forEach(star=>{
      g.globalAlpha=.14;g.strokeStyle=palette[star.index];g.lineWidth=.5;
      const length=star.size*.33;
      g.beginPath();g.moveTo(star.x-length,star.y);g.lineTo(star.x+length,star.y);g.moveTo(star.x,star.y-length);g.lineTo(star.x,star.y+length);g.stroke();
    });
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
    canvas.dataset.ready='true';paint();
  }
  function paint(){
    if(!width)return;
    context.setTransform(ratio,0,0,ratio,0,0);context.clearRect(0,0,width,height);
    context.globalAlpha=1;context.drawImage(background,0,0,width,height);
    const motion=elapsed*(2*Math.PI/orbitalDuration);
    if(!reducedMotion.matches&&!paused){offset.x+=(pointer.x-offset.x)*.045;offset.y+=(pointer.y-offset.y)*.045;}
    const cameraX=centerX+offset.x,cameraY=centerY+offset.y;
    context.save();context.translate(cameraX,cameraY);context.rotate(motion);
    context.drawImage(galaxy,-layerSize/2,-layerSize/2,layerSize,layerSize);
    context.globalCompositeOperation='screen';
    brightStars.slice(0,30).forEach(star=>sprite(context,star.index,star.x,star.y,star.size,.055+.075*(.5+.5*Math.sin(elapsed*.36+star.phase))));
    context.restore();context.globalAlpha=1;context.globalCompositeOperation='source-over';
    realms.forEach((realm,index)=>{
      const point=spiral(realm.u,realm.arm);const projected=projection(point.x,point.y);
      let x=cameraX+projected.x*Math.cos(motion)-projected.y*Math.sin(motion);
      let y=cameraY+projected.x*Math.sin(motion)+projected.y*Math.cos(motion);
      x=Math.max(24,Math.min(width-24,x));y=Math.max(80,Math.min(height-125,y));
      const button=realmButtons[index];button.style.left=x.toFixed(2)+'px';button.style.top=y.toFixed(2)+'px';button.classList.toggle('is-label-left',x>width-155);
      if(index===selected){context.save();context.globalCompositeOperation='screen';sprite(context,0,x,y,78,.13);context.restore();context.globalAlpha=1;}
    });
    frames++;canvas.dataset.frames=String(frames);
  }
  function shouldRun(){return visible&&!paused&&!reducedMotion.matches&&!document.hidden;}
  function tick(stamp){animation=0;if(!shouldRun())return;if(lastStamp)elapsed+=Math.min(50,stamp-lastStamp)/1000;lastStamp=stamp;paint();animation=requestAnimationFrame(tick);}
  function refreshMotion(){
    if(animation){cancelAnimationFrame(animation);animation=0;}lastStamp=0;
    const stopped=paused||reducedMotion.matches;
    pauseButton.setAttribute('aria-pressed',stopped?'true':'false');pauseButton.disabled=reducedMotion.matches;
    pauseButton.textContent=reducedMotion.matches?'움직임 정지':paused?'움직임 켜기':'움직임 끄기';
    canvas.dataset.motion=shouldRun()?'playing':'paused';
    if(shouldRun())animation=requestAnimationFrame(tick);else paint();
  }
  function selectRealm(index){
    selected=index;
    realmButtons.forEach((button,i)=>button.setAttribute('aria-pressed',i===index?'true':'false'));
    const name=realmButtons[index].dataset.chooseWorld;worldSelect.value=name;
    document.getElementById('cosmic-selection').textContent='관측 중인 세계는 '+name+'입니다.';
    if(!shouldRun())paint();
  }
  realmButtons.forEach((button,index)=>button.addEventListener('click',()=>selectRealm(index)));
  worldSelect.addEventListener('change',()=>{const index=realmButtons.findIndex(button=>button.dataset.chooseWorld===worldSelect.value);if(index>=0)selectRealm(index);});
  pauseButton.addEventListener('click',()=>{paused=!paused;refreshMotion();});
  dimButton.addEventListener('click',()=>{const dimmed=hero.classList.toggle('is-subdued');dimButton.setAttribute('aria-pressed',dimmed?'true':'false');dimButton.textContent=dimmed?'별빛 복원':'별빛 줄이기';});
  hero.addEventListener('pointermove',event=>{if(reducedMotion.matches||paused||event.pointerType==='touch')return;const bounds=hero.getBoundingClientRect();pointer.x=((event.clientX-bounds.left)/width-.5)*10;pointer.y=((event.clientY-bounds.top)/height-.5)*7;});
  hero.addEventListener('pointerleave',()=>{pointer={x:0,y:0};});
  document.addEventListener('visibilitychange',refreshMotion);
  reducedMotion.addEventListener('change',()=>{offset={x:0,y:0};pointer={x:0,y:0};refreshMotion();});
  new ResizeObserver(buildScene).observe(hero);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refreshMotion();},{threshold:0}).observe(hero);
  buildScene();refreshMotion();
})();
