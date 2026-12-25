// MADAME PHILOMEL'S MIND: a glass marble with a live weather system inside (Paul, 25 Dec). Clouds turn round a slow storm eye, rain falls under them,
// lightning goes off inside, and now and then it clears to a small sunset. Everything is worked out in the shader; no textures, no extra lights.
import * as THREE from 'three';
const FS = `uniform float t, flash, mood; uniform vec3 fp; uniform mat4 invM; varying vec3 vP; varying vec3 vC;
float h(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.07+vec3(1.7,9.2,3.1); a*=.5; } return s; }
float cloud(vec3 p){ float r=length(p.xz), a=t*.16/(r+.28)+r*2.2; float c=cos(a), s=sin(a); vec3 q=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);
  float d=fbm(q*vec3(5.6,7.4,5.6)+vec3(0.,-t*.05,t*.03)+.7*n(q*3.1+t*.05)); float deck=smoothstep(.56,.0,abs(p.y-.12-.16*n(vec3(q.xz*2.6,t*.06)))); float eye=smoothstep(.03,.2,r);
  return smoothstep(.57-mood*.10,.80,d*(.52+.70*deck))*deck*eye*1.7; }
void main(){ vec3 ro=vC, rd=normalize(vP-vC); float b=dot(ro,rd), c=dot(ro,ro)-.975, D=b*b-c; vec3 N=normalize(vP); float fr=pow(1.-max(dot(N,-rd),0.),3.2);
  vec3 col=vec3(0.); float T=1.;
  if(D>0.){ float s=sqrt(D), t0=max(-b-s,0.), t1=-b+s, st=(t1-t0)/30.; float x=t0+st*h(vec3(gl_FragCoord.xy,1.)+fract(t)*3.);
    vec3 sun=normalize(vec3(-.75,.12,-.45));
    for(int i=0;i<30;i++){ vec3 p=ro+rd*x; float dn=cloud(p);
      if(dn>.01){ float sh=cloud(p+sun*.14); vec3 lit=mix(vec3(.045,.055,.11),vec3(1.05,.70,.55),exp(-sh*3.6)); lit=mix(lit,vec3(.26,.32,.46)*(.35+exp(-sh*2.)),.5*mood);
        lit+=vec3(.75,.85,1.3)*flash*1.5*exp(-26.*dot(p-fp,p-fp)); float a=1.-exp(-dn*st*17.); col+=T*a*lit; T*=1.-a; }
      if(p.y<.12&&p.y>-.62){ float rn=step(.86,h(floor(vec3(p.x*46.,p.y*5.+t*9.,p.z*46.)))); float under=cloud(vec3(p.x,.2,p.z)); col+=T*rn*under*vec3(.35,.45,.62)*st*2.6*mood; }
      x+=st; if(T<.02) break; }
    vec3 e=ro+rd*t1; float y=e.y; vec3 sky=mix(vec3(.95,.42,.22),vec3(.10,.12,.30),smoothstep(-.28,.5,y)); sky=mix(sky,vec3(.03,.05,.09),smoothstep(-.18,-.5,y)*.9);
    float sea=smoothstep(-.16,-.2,y); sky+=sea*vec3(.8,.4,.22)*pow(max(0.,n(vec3(e.x*26.,t*.7,e.z*9.))-.45),2.)*2.2; sky+=vec3(1.4,.75,.35)*exp(-26.*dot(e-vec3(sun.x*.9,-.02,sun.z*.9),e-vec3(sun.x*.9,-.02,sun.z*.9))); sky*=mix(1.,.5,mood); sky+=vec3(.3,.36,.6)*flash*.16; col+=T*sky; }
  col+=fr*vec3(.45,.6,.85)*.5; vec3 L=normalize(vec3(.5,.9,.6)); vec3 H=normalize(L-rd); col+=pow(max(dot(N,H),0.),1400.)*2.2; col+=pow(max(dot(reflect(rd,N),normalize(vec3(-.6,-.5,.6))),0.),60.)*vec3(.10,.09,.16);
  gl_FragColor=vec4(col,1.); }`;
export function makeMind(size = .06) {
  const U = { t: { value: 0 }, flash: { value: 0 }, mood: { value: .7 }, fp: { value: new THREE.Vector3() }, invM: { value: new THREE.Matrix4() } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FS,
    vertexShader: 'uniform mat4 invM; varying vec3 vP; varying vec3 vC; void main(){ vP=position; vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }' }));
  m.scale.setScalar(size); m.name = 'mind'; let next = 1.2, f = 0;
  /* the weather: stormy most of the time, clearing for a few seconds every half minute; lightning comes in twos and threes while it storms */
  m.userData.tick = dt => { U.t.value += dt; const T = U.t.value; U.mood.value = .25 + .75 * THREE.MathUtils.smoothstep(Math.sin(T * .21) + .55, 0, .7); next -= dt;
    if (next < 0) { f = .7 + Math.random() * .6; U.fp.value.set((Math.random() - .5) * .9, .1 + Math.random() * .25, (Math.random() - .5) * .9); next = Math.random() < .55 ? .09 + Math.random() * .12 : 1.6 + Math.random() * 4; if (U.mood.value < .4) f *= .15; }
    f *= Math.exp(-dt * 11); U.flash.value = f; }; m.userData.U = U;
  return m; }
