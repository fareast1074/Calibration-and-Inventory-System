/* Presentation-only Three.js layer. No Firebase, equipment, or audit data access. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const shell = document.querySelector('.grid-shell');
  const rail = $('gridRailToggle');
  const motionButton = $('gridMotionToggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const navLinks = [...document.querySelectorAll('[data-grid-nav]')];
  const storage = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key,value); } catch {} } };
  function setRail(collapsed) {
    shell?.classList.toggle('rail-collapsed',collapsed);
    rail?.setAttribute('aria-expanded',String(!collapsed));
    rail?.setAttribute('aria-label',collapsed?'Expand navigation':'Collapse navigation');
    storage.set('grid_glass_rail',collapsed?'collapsed':'expanded');
  }
  setRail(storage.get('grid_glass_rail')==='collapsed');
  rail?.addEventListener('click',()=>setRail(!shell.classList.contains('rail-collapsed')));
  function markNav(id) { navLinks.forEach(link=>{if(link.dataset.gridNav===id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}); }
  markNav('overview');
  // Mirror the existing application's permission-controlled backup panel.
  const backupPanel=$('sqlBackupPanel');
  const backupNav=document.querySelector('[data-grid-nav="sqlBackupPanel"]');
  function syncBackupNav(){if(backupNav)backupNav.hidden=!backupPanel||backupPanel.hidden;}
  syncBackupNav();
  if(backupPanel)new MutationObserver(syncBackupNav).observe(backupPanel,{attributes:true,attributeFilter:['hidden']});
  navLinks.forEach(link=>link.addEventListener('click',event=>{
    const target=$(link.dataset.gridNav); if(!target||target.hidden)return;
    event.preventDefault(); markNav(link.dataset.gridNav);
    target.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'start'});
  }));
  let enabled = storage.get('grid_glass_motion')!=='off' && !reducedMotion.matches;
  let started=false, loading=false, permanentlyUnavailable=false, renderer, scene, camera, root, orbit, littleCubes, dots, rings, host, raf=0, lastTime=0, elapsed=0;
  const loginHost=document.querySelector('.login-scene');
  const dashboardHost=document.querySelector('.hero-scene');
  const login=$('loginOverlay');
  const main=$('mainApp');
  let resizeObserver;
  function setButton(){document.documentElement.classList.toggle('aurora-paused',!enabled||reducedMotion.matches);if(!motionButton)return;motionButton.disabled=reducedMotion.matches;motionButton.setAttribute('aria-pressed',String(enabled&&!reducedMotion.matches));const label=reducedMotion.matches?'Reduced motion enabled':(enabled?'Pause visual animation':'Enable visual animation')+(permanentlyUnavailable?' (static 3D fallback)':'');motionButton.setAttribute('title',label);motionButton.setAttribute('aria-label',label);}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0;host?.classList.remove('scene-active');if(renderer)renderer.domElement.hidden=true;}
  function activeHost(){return main&&!main.hidden?dashboardHost:loginHost;}
  function fit(){if(!host||!renderer||!camera)return;const w=host.clientWidth,h=host.clientHeight;if(w<2||h<2)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function mount(){const next=activeHost();if(!next||!renderer)return;if(host!==next){host?.classList.remove('scene-active');resizeObserver?.disconnect();host=next;host.append(renderer.domElement);resizeObserver?.observe(host);}fit();}
  function frame(time){raf=0;if(!enabled||reducedMotion.matches||document.hidden||!renderer||!host)return;
    if(!lastTime)lastTime=time;
    const delta=Math.min((time-lastTime)/1000,.05);lastTime=time;elapsed+=delta;
    root.rotation.y=-.18+Math.sin(elapsed*.48)*.20;root.rotation.x=-.04+Math.sin(elapsed*.36)*.025;root.position.y=Math.sin(elapsed*.85)*.055;
    orbit.rotation.y=Math.sin(elapsed*.45)*.09;
    littleCubes.forEach((cube,i)=>{cube.rotation.z=(i===0?.12:-.12)+Math.sin(elapsed*.75+i)*.045;cube.position.y=cube.userData.baseY+Math.sin(elapsed*.8+i)*.10;});
    rings.forEach((r,i)=>{r.material.opacity=.55+Math.sin(elapsed*1.2+i)*.12;});
    dots.rotation.y=elapsed*.055;
    try{renderer.render(scene,camera);host.classList.add('scene-active');raf=requestAnimationFrame(frame);}catch(error){permanentlyUnavailable=true;stop();setButton();}
  }
  function kick(){setButton();if(!enabled||reducedMotion.matches||document.hidden||permanentlyUnavailable){stop();return;}if(!started){boot();return;}mount();renderer.domElement.hidden=false;if(!raf)raf=requestAnimationFrame(frame);}
  async function loadThree(){
    // A locally hosted copy is optional for restricted company networks.
    // The two pinned CDN mirrors are attempted only for the decorative scene.
    const sources=['https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js','https://unpkg.com/three@0.160.1/build/three.module.js'];
    if(document.documentElement.dataset.threeLocal==='true')sources.unshift('./three.module.min.js');
    for(const url of sources){try{const module=await Promise.race([import(url),new Promise((_,reject)=>setTimeout(()=>reject(new Error('3D library timeout')),5000))]);if(module.WebGLRenderer)return module;}catch{}}
    throw new Error('Three.js library unavailable');
  }
  async function boot(){if(loading||started||permanentlyUnavailable)return;loading=true;
    try{
      // Avoid loading a library when WebGL is not supported at all.
      const probe=document.createElement('canvas');if(!(probe.getContext('webgl2')||probe.getContext('webgl')))throw new Error('WebGL unavailable');
      const THREE=await loadThree();
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.tabIndex=-1;
      renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();permanentlyUnavailable=true;stop();setButton();});
      scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(35,1,.1,70);camera.position.set(4.2,2.5,10.4);camera.lookAt(0,.15,0);
      scene.add(new THREE.HemisphereLight(0xe4f1ff,0x4b3b97,2.2));const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(-4,7,6);scene.add(light);const fill=new THREE.DirectionalLight(0x5dfce2,2.5);fill.position.set(5,-2,-4);scene.add(fill);
      root=new THREE.Group();scene.add(root);orbit=new THREE.Group();scene.add(orbit);
      // Decorative model of a generic bench measuring instrument. No real asset data.
      const mat=(color,metalness=.10,roughness=.35)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
      const caseMat=mat(0xbac7ef,.35,.32),frontMat=mat(0xcbd7f8,.25,.38),buttonMat=mat(0x6579a9,.2,.4),darkMat=mat(0x162a4f,.12,.55);
      function box(parent,w,h,d,material,x=0,y=0,z=0){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
      function roundCylinder(parent,r,h,material,x,y,z,rotate=false){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,48),material);if(rotate)mesh.rotation.x=Math.PI/2;mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
      box(root,3.0,1.75,1.25,caseMat,0,.17,0);box(root,3.07,1.81,.16,frontMat,0,.17,.66);box(root,1.86,1.35,.075,darkMat,-.48,.26,.78);
      const screen=document.createElement('canvas');screen.width=480;screen.height=340;const ctx=screen.getContext('2d');ctx.fillStyle='#07182e';ctx.fillRect(0,0,480,340);ctx.strokeStyle='#254b66';ctx.lineWidth=1.2;
      for(let i=0;i<=480;i+=40){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,340);ctx.stroke();}for(let i=0;i<=340;i+=34){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(480,i);ctx.stroke();}
      ctx.strokeStyle='#4affdf';ctx.shadowColor='#20f9e1';ctx.shadowBlur=11;ctx.lineWidth=4;ctx.beginPath();for(let x=0;x<480;x++){const y=165+Math.sin(x/39)*73+Math.sin(x/19)*7;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#a5d7e9';ctx.font='16px sans-serif';ctx.fillText('MEASUREMENT / GRID',12,24);
      const screenTex=new THREE.CanvasTexture(screen);screenTex.colorSpace=THREE.SRGBColorSpace;const face=new THREE.Mesh(new THREE.PlaneGeometry(1.73,1.23),new THREE.MeshBasicMaterial({map:screenTex}));face.position.set(-.48,.26,.824);root.add(face);
      for(let row=0;row<3;row++)for(let col=0;col<2;col++)box(root,.21,.15,.08,buttonMat,.66+col*.33,.70-row*.24,.80);
      roundCylinder(root,.25,.10,darkMat, .98,-.16,.78,true);roundCylinder(root,.205,.11,caseMat,.98,-.16,.87,true);box(root,.035,.10,.015,darkMat,.98,-.03,.937);
      for(let i=0;i<3;i++)box(root,.22,.065,.08,buttonMat,-1.12+i*.34,-.58,.79);
      for(let i=0;i<4;i++)box(root,.012,.045,.32,darkMat,1.507,.62-i*.13,-.11);
      [-1.10,1.10].forEach(x=>box(root,.40,.13,.76,darkMat,x,-.76,0));
      roundCylinder(scene,2.42,.19,mat(0x2b4085,.35,.30),0,-1.02,0);roundCylinder(scene,2.08,.12,mat(0x5270b4,.42,.35),0,-.865,0);
      rings=[];for(let i=0;i<2;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry([2.38,2.08][i],.024,8,128),new THREE.MeshBasicMaterial({color:[0x9580ff,0x48ffe1][i],transparent:true,opacity:.8}));ring.rotation.x=Math.PI/2;ring.position.y=[-.92,-.80][i];scene.add(ring);rings.push(ring);}
      littleCubes=[];function tile(symbol,color,x,tilt){const panel=new THREE.Group();const m=new THREE.MeshPhysicalMaterial({color,metalness:.25,roughness:.24,clearcoat:1,transparent:true,opacity:.88});box(panel,.83,.83,.12,m);const label=document.createElement('canvas');label.width=128;label.height=128;const g=label.getContext('2d');g.strokeStyle='#ffffff';g.lineWidth=8;g.lineCap='round';g.lineJoin='round';if(symbol==='scan'){g.beginPath();g.moveTo(39,20);g.lineTo(20,20);g.lineTo(20,39);g.moveTo(89,20);g.lineTo(108,20);g.lineTo(108,39);g.moveTo(20,89);g.lineTo(20,108);g.lineTo(39,108);g.moveTo(89,108);g.lineTo(108,108);g.lineTo(108,89);for(let x=40;x<=88;x+=12){g.moveTo(x,43);g.lineTo(x,85);}g.stroke();}else{g.beginPath();g.arc(64,64,46,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(42,64);g.lineTo(59,81);g.lineTo(88,46);g.stroke();}const tex=new THREE.CanvasTexture(label);tex.colorSpace=THREE.SRGBColorSpace;const icon=new THREE.Mesh(new THREE.PlaneGeometry(.69,.69),new THREE.MeshBasicMaterial({map:tex,transparent:true}));icon.position.z=.067;panel.add(icon);panel.position.set(x,-.02,.88);panel.rotation.z=tilt;panel.userData.baseY=-.02;orbit.add(panel);littleCubes.push(panel);}
      tile('scan',0x7761df,-2.02,.12);tile('pass',0x19bba5,2.02,-.12);
      const coordinates=[];for(let i=0;i<34;i++){const a=i*2.399963;const y=(i/33-.5)*2.8;const radius=2.6+.25*Math.sin(i*7);coordinates.push(Math.cos(a)*radius,y,Math.sin(a)*radius);}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(coordinates,3));dots=new THREE.Points(geo,new THREE.PointsMaterial({color:0x88d9ff,size:.038,transparent:true,opacity:.60}));scene.add(dots);
      resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;started=true;kick();
    }catch(error){permanentlyUnavailable=true;stop();setButton();}finally{loading=false;}
  }
  motionButton?.addEventListener('click',()=>{if(reducedMotion.matches)return;enabled=!enabled;storage.set('grid_glass_motion',enabled?'on':'off');kick();});
  reducedMotion.addEventListener?.('change',()=>{enabled=!reducedMotion.matches&&storage.get('grid_glass_motion')!=='off';kick();});
  document.addEventListener('visibilitychange',kick);
  window.addEventListener('resize',fit,{passive:true});
  if(main)new MutationObserver(()=>{if(started)mount();kick();}).observe(main,{attributes:true,attributeFilter:['hidden','style']});
  if(login)new MutationObserver(()=>{if(started)mount();kick();}).observe(login,{attributes:true,attributeFilter:['style','hidden']});
  kick();
})();
