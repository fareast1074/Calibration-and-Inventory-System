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
  function setButton(){if(!motionButton)return;const unavailable=permanentlyUnavailable||reducedMotion.matches;motionButton.disabled=unavailable;motionButton.setAttribute('aria-pressed',String(enabled&&!unavailable));const label=permanentlyUnavailable?'3D unavailable — static illustration shown':reducedMotion.matches?'Static illustration — reduced motion enabled':enabled?'Pause 3D animation':'Enable 3D animation';motionButton.setAttribute('title',label);motionButton.setAttribute('aria-label',label);}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0;host?.classList.remove('scene-active');if(renderer)renderer.domElement.hidden=true;}
  function activeHost(){return main&&!main.hidden?dashboardHost:loginHost;}
  function fit(){if(!host||!renderer||!camera)return;const w=host.clientWidth,h=host.clientHeight;if(w<2||h<2)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function mount(){const next=activeHost();if(!next||!renderer)return;if(host!==next){host?.classList.remove('scene-active');resizeObserver?.disconnect();host=next;host.append(renderer.domElement);resizeObserver?.observe(host);}fit();}
  function frame(time){raf=0;if(!enabled||reducedMotion.matches||document.hidden||!renderer||!host)return;
    if(!lastTime)lastTime=time;
    const delta=Math.min((time-lastTime)/1000,.05);lastTime=time;elapsed+=delta;
    root.rotation.y=.35+elapsed*.19;root.rotation.x=-.1+Math.sin(elapsed*.36)*.075;root.position.y=Math.sin(elapsed*.85)*.12;
    orbit.rotation.y=elapsed*.13;
    littleCubes.forEach((cube,i)=>{cube.rotation.x=elapsed*(.23+i*.03);cube.rotation.y=elapsed*(.28+i*.04);cube.position.y=cube.userData.baseY+Math.sin(elapsed*.8+i)*.14;});
    rings.forEach((r,i)=>r.rotation.z+=delta*(i%2===0?.075:-.085));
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
      scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(35,1,.1,70);camera.position.set(5.8,3.8,9);camera.lookAt(0,0,0);
      scene.add(new THREE.HemisphereLight(0xffffff,0x7789bd,2.25));const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(-4,7,6);scene.add(light);const fill=new THREE.DirectionalLight(0x8bb9ff,1.8);fill.position.set(5,-2,-4);scene.add(fill);
      root=new THREE.Group();scene.add(root);orbit=new THREE.Group();scene.add(orbit);
      const glassMat=new THREE.MeshPhysicalMaterial({color:0x99c2ff,metalness:.18,roughness:.20,clearcoat:1,clearcoatRoughness:.12,transparent:true,opacity:.55,side:THREE.FrontSide});
      const edgeMat=new THREE.LineBasicMaterial({color:0xf1f8ff,transparent:true,opacity:.93});
      function cube(size,material,edges=true){const geom=new THREE.BoxGeometry(size,size,size);const g=new THREE.Group();g.add(new THREE.Mesh(geom,material));if(edges)g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom),edgeMat));return g;}
      const big=cube(1.9,glassMat);root.add(big);
      const inner=cube(1.27,new THREE.MeshStandardMaterial({color:0x5788d8,metalness:.32,roughness:.25,transparent:true,opacity:.56}));inner.rotation.set(.08,.08,.08);root.add(inner);
      // Decorative barcode face, not a real equipment code.
      const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=256;const ctx=labelCanvas.getContext('2d');ctx.fillStyle='#eff6ff';ctx.fillRect(0,0,256,256);ctx.fillStyle='#3d66a8';let x=30;[7,11,4,8,4,13,7,5,11,4,8,7,11].forEach((w,i)=>{ctx.fillRect(x,48,w,132);x+=w+5;});ctx.fillStyle='#6285b9';ctx.font='bold 19px sans-serif';ctx.fillText('G R I D',30,215);
      const texture=new THREE.CanvasTexture(labelCanvas);texture.colorSpace=THREE.SRGBColorSpace;
      const face=new THREE.Mesh(new THREE.PlaneGeometry(1.08,1.08),new THREE.MeshBasicMaterial({map:texture,transparent:true,opacity:.92,side:THREE.DoubleSide}));face.position.set(0,0,.963);root.add(face);
      littleCubes=[];const positions=[[-2.25,.55,-.1],[2.15,-.28,.15],[.7,1.65,-1.05]];
      positions.forEach((p,i)=>{const c=cube([.54,.68,.4][i],new THREE.MeshPhysicalMaterial({color:[0xb6d9ff,0x6d97de,0xd4e3ff][i],roughness:.18,metalness:.19,clearcoat:1,transparent:true,opacity:.75}));c.position.set(...p);c.userData.baseY=p[1];orbit.add(c);littleCubes.push(c);});
      rings=[];for(let i=0;i<3;i++){const g=new THREE.TorusGeometry(2.55+i*.30,.012,6,100);const r=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:[0x729fe8,0xa1bdf1,0x83a6e6][i],transparent:true,opacity:.45-i*.06}));r.rotation.set(Math.PI/2.3+i*.32,.35+i*.37,i*.3);scene.add(r);rings.push(r);}
      const coordinates=[];for(let i=0;i<46;i++){const a=i*2.399963;const y=(i/45-.5)*3.8;const radius=2.5+.33*Math.sin(i*7);coordinates.push(Math.cos(a)*radius,y,Math.sin(a)*radius);}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(coordinates,3));dots=new THREE.Points(geo,new THREE.PointsMaterial({color:0x7aa3df,size:.045,transparent:true,opacity:.65}));scene.add(dots);
      resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;started=true;kick();
    }catch(error){permanentlyUnavailable=true;stop();setButton();}finally{loading=false;}
  }
  motionButton?.addEventListener('click',()=>{if(permanentlyUnavailable)return;enabled=!enabled;storage.set('grid_glass_motion',enabled?'on':'off');kick();});
  reducedMotion.addEventListener?.('change',()=>{enabled=!reducedMotion.matches&&storage.get('grid_glass_motion')!=='off';kick();});
  document.addEventListener('visibilitychange',kick);
  window.addEventListener('resize',fit,{passive:true});
  if(main)new MutationObserver(()=>{if(started)mount();kick();}).observe(main,{attributes:true,attributeFilter:['hidden','style']});
  if(login)new MutationObserver(()=>{if(started)mount();kick();}).observe(login,{attributes:true,attributeFilter:['style','hidden']});
  kick();
})();
