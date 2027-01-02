import http from 'http'; import fs from 'fs'; import {createRequire} from 'module'; const rq=createRequire('/home/claude/propulsion-lab/'); let pw; for(const p of ['playwright','/usr/lib/node_modules/playwright','/usr/local/lib/node_modules/playwright','/opt/node22/lib/node_modules/playwright','/root/node_modules/playwright','/tmp/node_modules/playwright']){try{pw=rq(p);break}catch(e){}}
const R='/home/claude/propulsion-lab',PORT=+process.env.PORT,SPOT=process.env.SPOT,LEN=+process.env.LEN||490;
http.createServer((q,r)=>{const f=R+q.url.split('?')[0]; if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()} r.setHeader('content-type',/\.js$/.test(f)?'text/javascript':/html$/.test(f)?'text/html':/webp$/.test(f)?'image/webp':'application/octet-stream'); r.end(fs.readFileSync(f))}).listen(PORT);
const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); const p=await b.newPage({viewport:{width:+process.env.W,height:+process.env.H}}); p.setDefaultTimeout(1500000); p.on('pageerror',e=>console.log('PE',e.message)); p.on('requestfailed',r=>/com\//.test(r.url())&&console.log('FAIL',r.url())); p.on('response',r=>r.status()>=400&&/audio|js/.test(r.url())&&console.log(r.status(),r.url()));
await p.addInitScript(s0=>{window.__r_=()=>window.__r;let s=s0;Math.random=()=>{s=s*16807%2147483647;return s/2147483647}},+process.env.SEED||777);
await p.route(/cdn\.jsdelivr\.net\/npm\/three@0\.170\.0\//,r=>{const f=R+'/node_modules/three/'+r.request().url().split('three@0.170.0/')[1].split('?')[0]; r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})}); await p.route(/googleapis/,r=>r.fulfill({contentType:'text/css',body:''}));
await p.route(/surfcom\.js/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(R+'/surfcom.js','utf8').replace('scene: { R, S, cam, who }','scene: { R, S, cam, who, tex: (window.__TEX = THREE.CanvasTexture), act: play, booth: () => booth, beach: BEACH, place: () => PL, lip: v => { lip = v; } }')})); await p.goto('http://localhost:'+PORT+'/surf.html?in&hold&spot='+SPOT); await p.waitForFunction(()=>window.__com&&window.__ok); console.log('com',await p.evaluate(()=>__com.ready),'snakes',await p.evaluate(()=>__com.snakes)); await p.waitForTimeout(1000); await p.evaluate(()=>window.postMessage({surf:'go'},'*')); await p.waitForFunction(()=>__com.full); 

await p.evaluate(()=>{window.__still=true; window.requestAnimationFrame=()=>0; __com.hush(); document.fonts.load('900 40px Orbitron').catch(()=>{}); const C=__com.scene,R=C.R; window.__rr=R.render.bind(R); R.render=()=>{};
 const V=C.booth().seats, B=C.beach, f=C.booth().floor; window.__info=[V.map(v=>[v.x,v.y,v.z]),f,[B.x,B.y,B.z]];
 window.__CAM=(k,t,sd)=>{ const c=C.cam,hx=Math.sin(t*.9+sd)*.010+Math.sin(t*2.3+sd*2)*.004,hy=Math.sin(t*1.1+sd*3)*.007+Math.sin(t*2.9+sd)*.003; let p,l,v;
  if(k==='0'||k==='1'){ const s=V[+k],d=k==='0'?1:-1; p=[s.x+d*.34+hx,f+1.42+hy,3.1-Math.min(.35,t*.05)]; l=[s.x+d*.02+hx*1.5,f+1.31+hy*1.5,s.z]; v=27; }
  else if(k==='2'){ p=[hx,1.86+hy,4.5-t*.03]; l=[hx,1.70+hy,0]; v=51; }
  else if(k==='w'){ p=[-4.3+t*.25,1.75,10.4-t*.3]; l=[.1,1.9,0]; v=50; }
  else { p=[B.x-.22+hx*1.6,1.52+hy*1.6,B.z-2.95+t*.03]; l=[B.x-.02+hx*2.6,1.47+hy*2.6,B.z]; v=39; }
  c.fov=v; c.aspect=innerWidth/innerHeight; c.position.set(...p); c.lookAt(...l); c.updateProjectionMatrix(); c.updateMatrixWorld(); };
 window.__CUT={0:0,1:1,2:'two',w:'two',s:'s'};
});
await p.waitForTimeout(2500); await p.evaluate(()=>{ for(let i=0;i<40;i++) __com.tick(1/24); });

const EX=JSON.parse(fs.readFileSync('/tmp/sn/film.json','utf8')).filter(e=>e.spot===SPOT), FR=process.env.FR?process.env.FR.split(',').map(Number):null, O=process.env.OUT||'/tmp/sn/film';
await p.evaluate(()=>{ const C=__com.scene,R=C.R; R.setPixelRatio(1); R.setSize(810,1440,false); const cs=document.createElement('canvas');
 const kids=C.S.children.filter(c=>c.type==='Group'), tri=c=>{let n=0;c.traverse(m=>{if(m.isMesh)n+=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position?.count||0)/3*(m.count||1)});return n}; window.__big=kids.sort((a,b)=>tri(b)-tri(a))[0]; window.__bigs=[]; __big.traverse(o=>{if(o.isMesh&&o.castShadow)__bigs.push(o)});
 window.__F=(ex,f)=>{ const t=f/24; if(f===0){ window.__st={shot:null,t0:0,said:{}}; C.lip(null); }
  let sh=ex.shots[0]; for(const s of ex.shots) if(t>=s[0]-1e-6) sh=s; if(__st.shot!==sh){ __st.shot=sh; __com.goTo(__CUT[sh[1]]); const ln=ex.lines.find(l=>t>=l.t-.3&&t<l.t+l.d); if(sh[1]==='0'&&ln&&ln.i===1) C.act(0,Math.random()<.5?'joy':'nod'); if(sh[1]==='2'&&t>ex.end-2.5){ C.act(0,'joy'); C.act(1,'nod'); } }
  for(const l of ex.lines) if(t>=l.t&&!__st.said[l.f]){ __st.said[l.f]=1; C.lip({i:l.i,e:l.e,t:t-l.t}); C.act(l.i,l.i===2?(['talk1','talk2','shrug'][ex.k.charCodeAt(0)%3]):['talk1','talk2','talk3'][(ex.k.charCodeAt(0)+l.i)%3]); }
  __com.tick(1/24); const cam=sh[1]; for(const o of __bigs) o.castShadow=cam==='w'||cam==='2'; __CAM(cam,t-sh[0],ex.k.charCodeAt(0)+sh[0]); };
 const keep=new Set([C.booth().g,...C.who.slice(0,2).map(w=>w.m)]), pc=document.createElement('canvas'); pc.width=810; pc.height=1440; let ptex=null,pkey=null;
 window.__G=()=>{ const sh=__st.shot,cam=sh[1]; if(cam==='0'||cam==='1'){ const ob=C.S.children.filter(c=>c.visible&&!c.isLight&&!c.isCamera&&!(c.type==='Object3D'&&!c.children.length)); const bg0=C.S.background;
   if(pkey!==sh){ pkey=sh; const h=ob.filter(c=>keep.has(c)); h.forEach(c=>c.visible=false); __rr(C.S,C.cam); pc.getContext('2d').drawImage(R.domElement,0,0); h.forEach(c=>c.visible=true); if(!ptex){ ptex=new window.__TEX(pc); ptex.colorSpace='srgb'; } ptex.needsUpdate=true; }
   const h=ob.filter(c=>!keep.has(c)); h.forEach(c=>c.visible=false); C.S.background=ptex; __rr(C.S,C.cam); const u=R.domElement.toDataURL('image/jpeg',.94); C.S.background=bg0; h.forEach(c=>c.visible=true); return u; }
   __rr(C.S,C.cam); return R.domElement.toDataURL('image/jpeg',.94); }; });
let t0=Date.now(); for(const ex of EX){ const N=Math.round(ex.end*24); await p.evaluate(()=>{for(let i=0;i<30;i++)__com.tick(1/24)}); for(let f=0;f<N;f++){ await p.evaluate(([e,f])=>__F(e,f),[ex,f]); if(FR&&!FR.includes(f)) continue; const fn=O+'/'+ex.k+'_'+String(f).padStart(4,'0')+'.jpg'; if(!FR&&fs.existsSync(fn)) continue; const d=await p.evaluate(()=>__G()); fs.writeFileSync(fn,Buffer.from(d.split(',')[1],'base64')); } console.log(ex.k,'done',(Date.now()-t0)/1000|0); }
await b.close(); process.exit(0);