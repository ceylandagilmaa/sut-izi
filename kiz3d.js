// Kız karakter (Three.js, modelsiz). Ölçü metre, yüzü +Z, yerden 1.72 m.
// KIZ.yap('harput'): bordo işlemeli elbise, kemer, başlık, beyaz örtü · KIZ.yap('okul'): okul kıyafeti
window.KIZ=(()=>{
const {MeshStandardMaterial:Mat,Group,Mesh,Vector2:V2,Vector3:V3}=THREE;
const GOLD='#c8a05a';
// ---------- işleme desenleri ----------
function canvas(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const rnd=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)};
function cloth(x,w,h,c,k=0.05){x.fillStyle=c;x.fillRect(0,0,w,h);for(let i=0;i<w*h/90;i++){x.fillStyle=rnd(i)>0.5?`rgba(255,255,255,${k*rnd(i+9)})`:`rgba(0,0,0,${k*2*rnd(i+5)})`;x.fillRect(rnd(i+1)*w,rnd(i+2)*h,1.5,5+rnd(i+3)*10)}}
function flower(x,a,b,r,c){x.fillStyle=c;for(let k=0;k<6;k++){x.beginPath();x.ellipse(a+Math.cos(k*1.047)*r*0.6,b+Math.sin(k*1.047)*r*0.6,r*0.45,r*0.24,k*1.047,0,7);x.fill()}x.beginPath();x.arc(a,b,r*0.2,0,7);x.fill()}
function vine(x,x0,y0,x1,y1,amp,n,c,s=1){const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,P=t=>[x0+dx*t+nx*Math.sin(t*n*Math.PI)*amp,y0+dy*t+ny*Math.sin(t*n*Math.PI)*amp];
  x.strokeStyle=c;x.lineWidth=2.4*s;x.beginPath();for(let i=0;i<=n*12;i++)x.lineTo(...P(i/(n*12)));x.stroke();
  for(let i=0;i<n;i++){const t=(i+0.5)/n,[a,b]=P(t),d=i%2?-1:1;flower(x,a-nx*d*amp*0.9*Math.sign(1),b-ny*d*amp*0.9,8*s,c);
    for(const o of [-0.22,0.22]){const [e,f]=P(t+o/n);x.fillStyle=c;x.beginPath();x.ellipse(e+nx*6*s*d,f+ny*6*s*d,9*s,3.4*s,Math.atan2(dy,dx)+d*0.9,0,7);x.fill()}}}
const line=(x,x0,y0,x1,y1,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke()};
const T={
 skirt:()=>canvas(2048,1024,(x,w,h)=>{cloth(x,w,h,'#5a0c1a');line(x,0,h-14,w,h-14,9,GOLD);line(x,0,h-40,w,h-40,3,GOLD);line(x,0,h-168,w,h-168,4,GOLD);vine(x,0,h-104,w,h-104,34,28,GOLD,1.7);
   for(const u of [0,0.18,0.42,0.58,0.82,1])vine(x,w*u,30,w*u,h-190,16,9,GOLD,1.25);for(const u of [0.395,0.445,0.555,0.605])line(x,w*u,0,w*u,h-170,2.5,GOLD);
   for(let i=0;i<70;i++)flower(x,rnd(i)*w,rnd(i+40)*(h-220),7,'rgba(200,160,90,.55)')}),
 body:()=>canvas(1024,512,(x,w,h)=>{cloth(x,w,h,'#5a0c1a');for(const u of [0,0.5,1]){vine(x,w*u,20,w*u,h,20,5,GOLD,1.3);line(x,w*u-40,0,w*u-40,h,3,GOLD);line(x,w*u+40,0,w*u+40,h,3,GOLD)}
   for(const u of [0.36,0.64])vine(x,w*u,70,w*u+(u<0.5?-30:30),h*0.8,14,3,GOLD,1.1);line(x,0,20,w,20,14,GOLD);for(let i=0;i<22;i++)flower(x,rnd(i)*w,60+rnd(i+30)*380,6,'rgba(200,160,90,.5)')}),
 sleeve:()=>canvas(512,512,(x,w,h)=>{cloth(x,w,h,'#5a0c1a');for(const u of [0.25,0.75])vine(x,w*u,30,w*u,h-90,34,4,GOLD,1.5);line(x,0,h-60,w,h-60,4,GOLD);line(x,0,h-10,w,h-10,10,GOLD);vine(x,0,h-35,w,h-35,9,10,GOLD,0.9)}),
 belt:()=>canvas(1024,96,(x,w,h)=>{x.fillStyle='#3a2a18';x.fillRect(0,0,w,h);line(x,0,7,w,7,9,GOLD);line(x,0,h-7,w,h-7,9,GOLD);for(let i=0;i<16;i++){const a=i*64+32;x.strokeStyle=GOLD;x.lineWidth=4;x.beginPath();x.moveTo(a-28,48);x.lineTo(a,20);x.lineTo(a+28,48);x.lineTo(a,76);x.closePath();x.stroke();flower(x,a,48,14,i%2?'#e4c27a':'#a8323a')}}),
 cap:()=>canvas(1024,128,(x,w,h)=>{cloth(x,w,h,'#6a1020');line(x,0,10,w,10,7,GOLD);line(x,0,h-10,w,h-10,12,GOLD);vine(x,0,64,w,64,20,18,GOLD,1.4)}),
 veil:()=>canvas(1024,2048,(x,w,h)=>{cloth(x,w,h,'#e9dfc9',0.03);const R='#8a2a30';for(const s of [0,1]){const a=s?w-70:70;vine(x,a,40,a,h-40,30,26,s?R:'#a4703a',1.7);line(x,s?w-8:8,0,s?w-8:8,h,10,GOLD);line(x,s?w-134:134,0,s?w-134:134,h,3,GOLD)}
   line(x,0,h-10,w,h-10,14,GOLD);vine(x,130,h-80,w-130,h-80,38,12,R,2);line(x,130,h-160,w-130,h-160,4,GOLD);for(let i=0;i<46;i++)flower(x,190+rnd(i)*(w-380),rnd(i+20)*(h-220),9,'rgba(164,112,58,.5)')}),
 hair:()=>canvas(256,512,(x,w,h)=>{x.fillStyle='#1a100c';x.fillRect(0,0,w,h);for(let i=0;i<420;i++){x.strokeStyle=rnd(i)>0.45?`rgba(92,58,40,${0.35*rnd(i+3)})`:'rgba(0,0,0,.4)';x.lineWidth=1+rnd(i+1);const a=rnd(i+7)*w;x.beginPath();x.moveTo(a,0);x.bezierCurveTo(a+8,h*0.3,a-8,h*0.6,a+4,h);x.stroke()}}),
 plaid:()=>canvas(512,256,(x,w,h)=>{cloth(x,w,h,'#1f2a48');for(let i=0;i<8;i++)line(x,i*64,0,i*64,h,i%2?3:8,i%2?'#8a2a30':'#2f4070');for(let i=0;i<4;i++)line(x,0,i*64,w,i*64,i%2?3:8,i%2?'#8a2a30':'#2f4070')})};
function face(closed){return canvas(1024,512,(x,w,h)=>{x.fillStyle='#d9a583';x.fillRect(0,0,w,h);const c=256;
  for(const s of [-1,1]){let q=x.createRadialGradient(c+s*62,300,2,c+s*62,300,44);q.addColorStop(0,'rgba(200,90,80,.35)');q.addColorStop(1,'rgba(200,90,80,0)');x.fillStyle=q;x.fillRect(c+s*62-50,250,100,100); // yanak
    q=x.createRadialGradient(c+s*48,248,4,c+s*48,248,34);q.addColorStop(0,'rgba(110,60,45,.4)');q.addColorStop(1,'rgba(110,60,45,0)');x.fillStyle=q;x.fillRect(c+s*48-40,210,80,80);
    x.strokeStyle='#23140f';x.lineWidth=6;x.lineCap='round';x.beginPath();x.moveTo(c+s*24,222);x.quadraticCurveTo(c+s*50,206,c+s*76,222);x.stroke(); // kaş
    if(closed){x.lineWidth=5;x.beginPath();x.moveTo(c+s*28,252);x.quadraticCurveTo(c+s*48,264,c+s*70,250);x.stroke()}
    else{x.fillStyle='#f3ece2';x.beginPath();x.ellipse(c+s*48,250,20,10.5,s*-0.06,0,7);x.fill();x.fillStyle='#4a2a17';x.beginPath();x.arc(c+s*47,250,9.5,0,7);x.fill();x.fillStyle='#0d0705';x.beginPath();x.arc(c+s*47,250,5,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(c+s*47+3,246,2.4,0,7);x.fill();
      x.strokeStyle='#160b08';x.lineWidth=5;x.beginPath();x.moveTo(c+s*26,252);x.quadraticCurveTo(c+s*48,233,c+s*73,247);x.stroke()}}
  x.fillStyle='rgba(120,65,50,.35)';x.beginPath();x.ellipse(c,298,12,4,0,0,7);x.fill();
  x.fillStyle='#a3473f';x.beginPath();x.moveTo(c-23,325);x.quadraticCurveTo(c-8,316,c,321);x.quadraticCurveTo(c+8,316,c+23,325);x.quadraticCurveTo(c,342,c-23,325);x.fill();line(x,c-21,325,c+21,325,1.6,'#6a2622')})}
const tx={};const tex=n=>tx[n]||(tx[n]=n==='open'?face(false):n==='shut'?face(true):T[n]());

// ---------- kumaş salınımı: köşe gölgelendiricisinde ----------
function sway(m,u,code){m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='uniform float uT,uW,uP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+code)};m.customProgramCacheKey=()=>code;return m}
const SK=`float k=pow(1.-clamp(position.y/1.02,0.,1.),1.4);
 transformed.x+=k*(sin(uP)*.07*uW+sin(uT*1.3+position.y*4.)*.008);transformed.z+=k*(sin(uP*2.+position.x*7.)*.035*uW-.11*uW);transformed.y+=k*abs(sin(uP+position.x*5.))*.02*uW;`;
const VE=`float k=pow(1.-uv.y,1.35);
 transformed.x+=k*(sin(uP+uv.y*5.)*.07*uW+sin(uT*1.1+uv.y*6.+uv.x*4.)*.018);transformed.z-=k*(.26*uW+.03*sin(uT*1.7+uv.x*7.+uv.y*5.)*(uW*1.6+.4));transformed.y+=k*k*.07*uW;`;
const HA=`float k=smoothstep(1.5,1.,position.y);transformed.x+=k*(sin(uP+.6)*.022*uW+sin(uT*1.2+position.x*9.)*.004);transformed.z-=k*.04*uW;`;

function yap(kind){const H=kind==='harput',b=new Group(),u={uT:{value:0},uW:{value:0},uP:{value:0}};b.rotation.order='YXZ';b.kiyafet=kind;
  const m={skin:new Mat({color:'#d9a583',roughness:0.6}),gold:new Mat({color:GOLD,metalness:0.65,roughness:0.38}),shoe:new Mat({color:'#3a2016',roughness:0.7}),
    hair:sway(new Mat({map:tex('hair'),roughness:0.5,side:THREE.DoubleSide}),u,HA),cap2:new Mat({map:tex('hair'),roughness:0.5}),head:new Mat({map:tex('open'),roughness:0.6}),
    body:new Mat(H?{map:tex('body'),roughness:0.78}:{color:'#e8e6e0',roughness:0.85}),sleeve:new Mat(H?{map:tex('sleeve'),roughness:0.78,side:THREE.DoubleSide}:{color:'#e8e6e0',roughness:0.85}),
    skirt:sway(new Mat({map:tex(H?'skirt':'plaid'),roughness:0.8,side:THREE.DoubleSide}),u,H?SK:'float k=clamp((1.-position.y)/.45,0.,1.);transformed.x+=k*sin(uP)*.03*uW;transformed.z-=k*.03*uW;')};
  const batch=()=>{const L=new Map();return {add(mt,g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){g=g.index?g.toNonIndexed():g;g.applyMatrix4(new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new V3(sx,sy,sz)));L.has(mt)?L.get(mt).push(g):L.set(mt,[g])},
    to(p){for(const [mt,gs] of L){const o=new Mesh(THREE.mergeGeometries(gs),mt);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;p.add(o)}return p}}};
  const Sph=(r,a=20,c=16)=>new THREE.SphereGeometry(r,a,c),Cyl=(a,c,h,n=16,o=false)=>new THREE.CylinderGeometry(a,c,h,n,1,o),Cap=(r,l)=>new THREE.CapsuleGeometry(r,l,4,10),Lat=(p,n=40)=>new THREE.LatheGeometry(p.map(a=>new V2(...a)),n);
  // gövde
  const t=batch();t.add(m.body,Lat([[0.128,1],[0.132,1.06],[0.146,1.15],[0.166,1.25],[0.168,1.32],[0.142,1.385],[0.062,1.435]]),0,0,0,0,0,0,1.1,1,0.76);
  t.add(m.skin,Cyl(0.044,0.052,0.13),0,1.47,0.004);
  if(H){const beltM=new Mat({map:tex('belt'),metalness:0.45,roughness:0.45});t.add(beltM,Cyl(0.147,0.152,0.082,40,true),0,1.0,0,0,0,0,1.08,1,0.82);t.add(m.gold,Cyl(0.034,0.034,0.018,20),0,1.0,0.128,Math.PI/2);t.add(m.gold,Cyl(0.034,0.034,0.018,20),0,1.0,-0.128,Math.PI/2);
    for(let i=0;i<9;i++)t.add(m.gold,Sph(0.0075,8,6),(i-4)*0.017,1.395-Math.pow((i-4)/4,2)*-0.03,0.118-Math.abs(i-4)*0.008)}
  else{const navy=new Mat({color:'#1f2a48',roughness:0.85}),tie=new Mat({color:'#8a2a30',roughness:0.7}),bag=new Mat({color:'#8a5a2a',roughness:0.8});
    t.add(navy,Lat([[0.133,0.98],[0.138,1.06],[0.152,1.15],[0.172,1.25],[0.173,1.31]]),0,0,0,0,0,0,1.1,1,0.77);t.add(tie,new THREE.ConeGeometry(0.028,0.2,4),0,1.3,0.137,0.12,0,0,1,1,0.4);
    t.add(bag,new THREE.CapsuleGeometry(0.13,0.16,6,16),0,1.18,-0.2,0,0,0,1,1,0.6);t.add(bag,new THREE.CapsuleGeometry(0.08,0.06,6,12),0,1.09,-0.285,0,0,Math.PI/2,1,1,0.5);for(const s of [-1,1])t.add(bag,Cyl(0.014,0.014,0.27,8),s*0.095,1.27,0.122,-0.22)}
  t.to(b);
  // etek: pileli, yerde genişler
  const sk=Lat(H?[[0.128,1.02],[0.15,0.95],[0.185,0.82],[0.215,0.66],[0.245,0.48],[0.275,0.3],[0.31,0.14],[0.335,0.02]].reverse():[[0.13,1],[0.17,0.9],[0.21,0.76],[0.245,0.62],[0.262,0.55]].reverse(),120),p=sk.attributes.position,uv=sk.attributes.uv;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),k=Math.pow(Math.max(0,1-p.getY(i)),0.8)*(H?1:1.6),f=1+k*(H?0.075:0.09)*Math.sin(a*(H?15:22)+Math.sin(a*3)*0.8);p.setXYZ(i,p.getX(i)*f*1.05,p.getY(i),p.getZ(i)*f*(0.8+0.2*Math.min(1,k*1.4)))}sk.computeVertexNormals();
  const skirt=new Mesh(sk,m.skirt);skirt.castShadow=skirt.receiveShadow=true;skirt.frustumCulled=false;b.add(skirt);if(!H){m.skirt.map.repeat.set(3,1)}
  // bacaklar
  const sock=new Mat({color:H?'#3a2016':'#ddd8cf',roughness:0.9});b.legs=[-1,1].map(s=>{const l=new Group();l.position.set(s*0.075,0.9,0);const q=batch();if(!H)q.add(m.skin,Cyl(0.06,0.045,0.42),0,-0.21,0);q.add(sock,Cyl(0.045,0.034,0.4),0,-0.62,0);q.add(m.shoe,Cap(0.04,0.13),0,-0.855,0.045,Math.PI/2);q.to(l);b.add(l);return l});
  const sitB=batch();for(const s of [-1,1]){sitB.add(H?m.body:m.skin,Cap(0.066,0.34),s*0.085,0.97,0.22,Math.PI/2);sitB.add(sock,Cyl(0.045,0.034,0.42),s*0.085,0.74,0.43);sitB.add(m.shoe,Cap(0.04,0.13),s*0.085,0.52,0.475,Math.PI/2)}
  b.lap=sitB.to(new Group());{const g=new THREE.CapsuleGeometry(0.155,0.2,6,18),o=new Mesh(g,H?m.body:new Mat({map:tex('plaid'),roughness:0.85}));o.rotation.x=Math.PI/2;o.scale.set(1.1,1,0.62);o.position.set(0,0.985,0.13);b.lap.add(o)}b.lap.visible=false;b.add(b.lap);
  // kollar
  const arm=s=>{const a=new Group();a.position.set(s*0.178,1.345,0);const q=batch();q.add(m.sleeve,Sph(0.056));q.add(m.sleeve,Cyl(0.055,0.047,0.27),0,-0.135,0);q.to(a);const e=a.dirsek=new Group();e.position.y=-0.27;a.add(e);const f=batch();
    f.add(m.sleeve,Sph(0.047));f.add(m.sleeve,Cyl(0.047,H?0.082:0.042,0.23,20,true),0,-0.115,0);if(H)f.add(m.gold,new THREE.TorusGeometry(0.081,0.005,6,24),0,-0.228,0,Math.PI/2);f.add(m.skin,Cyl(0.026,0.022,0.12),0,-0.24,0);
    f.add(m.skin,Sph(0.034),0,-0.325,0.004,0,0,0,0.6,1.15,1);for(let i=0;i<4;i++)f.add(m.skin,Cap(0.0085,0.05),-s*0.004,-0.385+Math.abs(i-1.4)*0.005,-0.02+i*0.0165,0.1,0,s*0.12);f.add(m.skin,Cap(0.0095,0.035),-s*0.01,-0.335,0.04,-0.6,0,s*0.3);f.to(e);b.add(a);return a};
  b.sol=arm(1);b.sag=arm(-1); // arkadan bakınca sağ kol −X
  // süt tulumu: belde asılı, dökerken elde
  const leather=new Mat({color:'#7a4a28',roughness:0.7}),cream=new Mat({color:'#F4F1E4',roughness:0.4}),skinBag=()=>{const q=batch();q.add(leather,Sph(0.075),0,-0.06,0,0,0,0,0.85,1.25,0.7);q.add(leather,Cyl(0.018,0.034,0.06),0,0.05,0);q.add(m.gold,new THREE.TorusGeometry(0.02,0.005,6,14),0,0.075,0,Math.PI/2);q.add(cream,Cyl(0.016,0.016,0.01),0,0.081,0);return q.to(new Group())};
  b.bel=skinBag();b.bel.position.set(-0.215,0.9,0.03);b.bel.rotation.z=-0.12;b.add(b.bel);b.el=skinBag();b.el.position.set(0,-0.36,0.02);b.el.rotation.x=Math.PI;b.el.visible=false;b.sag.dirsek.add(b.el);b.agiz=new THREE.Object3D();b.agiz.position.y=0.09;b.el.add(b.agiz);
  // baş: yüz dokulu küre, saç, başlık
  const h=b.head=new Group();h.position.y=1.475;h.scale.setScalar(1.05);b.add(h);const hb=batch();hb.add(m.head,Sph(0.1,32,24),0,0.1,0.004,0,0,0,0.88,1.14,0.98);hb.add(m.skin,Sph(0.012),0,0.088,0.105,0,0,0,0.75,1.1,0.9);
  hb.add(m.cap2,new THREE.SphereGeometry(0.107,28,20,Math.PI*0.94,Math.PI*1.12),0,0.104,-0.002,0,0,0,0.93,1.15,1.02);hb.add(m.cap2,new THREE.SphereGeometry(0.107,28,10,0,Math.PI*2,0,Math.PI*0.33),0,0.104,0,0,0,0,0.93,1.15,1.02);
  if(H){const cm=new Mat({map:tex('cap'),roughness:0.7});hb.add(cm,Cyl(0.104,0.109,0.066,40,true),0,0.178,-0.004,-0.1,0,0,0.98,1,1.03);hb.add(cm,new THREE.SphereGeometry(0.104,28,8,0,Math.PI*2,0,Math.PI/2),0,0.21,-0.007,-0.1,0,0,0.98,0.34,1.03);
    for(let i=0;i<34;i++){const a=i/34*Math.PI*2;hb.add(m.gold,Sph(0.0068,8,6),Math.sin(a)*0.109,0.138+Math.cos(a)*0.011,Math.cos(a)*0.112-0.004,0,0,0,1,1.25,0.6)}}
  hb.to(h);
  // uzun dalgalı saç: tutamlar
  const hr=batch();for(let i=0;i<46;i++){const a=(-1+2*i/45)*1.95,j=rnd(i),s=Math.sin(a),c=Math.cos(a),end=(H?0.98:1.1)+j*0.13+Math.abs(a)*0.04,w=k=>Math.sin(k*5+i*1.7)*0.013;
    const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(s*0.085,1.665,-c*0.088),new V3(s*0.103,1.58,-c*0.104),new V3(s*0.112+w(1),1.47,-0.025-c*0.09),new V3(s*0.135+w(2),1.35,-0.075-Math.max(0,c)*0.07),new V3(s*0.13+w(3),1.22,-0.1-Math.max(0,c)*0.055),new V3(s*0.115+w(4),end,-0.095-Math.max(0,c)*0.05)]),18,0.0165,6),q=g.attributes.position;
    for(let r=11;r<=18;r++){const f=1-Math.pow((r-10)/8,2)*0.85;let C=new V3();for(let n=0;n<6;n++)C.add(new V3().fromBufferAttribute(q,r*7+n));C.multiplyScalar(1/6);for(let n=0;n<7;n++){const v=new V3().fromBufferAttribute(q,r*7+n).sub(C).multiplyScalar(f).add(C);q.setXYZ(r*7+n,v.x,v.y,v.z)}}hr.add(m.hair,g)}
  hr.to(b);
  // örtü: başlığın tepesinden sol omza ve arkaya dökülür
  if(H){const NU=44,NV=56,P=[],U=[],I=[],mix=(a,c,k)=>a+(c-a)*k,ss=(a,c,x)=>{x=Math.min(1,Math.max(0,(x-a)/(c-a)));return x*x*(3-2*x)};
    for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const v=j/NV,q=i/NU,a=mix(0.02,mix(2.0,1.8,v),q),o=ss(0.1,0.36,v),f=Math.sin(q*34+v*2)*0.016*Math.pow(v,0.5)*(1-0.3*v)+Math.sin(q*13+1)*0.012*v;
      let rx=mix(0.111,0.262,o)+v*0.03+f,rz=mix(0.118,0.195,o)+v*0.05+f,y;if(v<0.09){const k=v/0.09;rx=mix(0.004,0.111,k);rz=mix(0.004,0.118,k);y=mix(0.247,0.2,k*k)+1.5}else y=1.7-(v-0.09)*1.2-ss(1.2,2,a)*0.05*v;
      P.push(Math.sin(a)*rx+v*0.05,y,-Math.cos(a)*rz-0.006-v*0.05);U.push(q,1-v)}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i;I.push(a,a+NU+1,a+1,a+1,a+NU+1,a+NU+2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
    const o=new Mesh(g,sway(new Mat({map:tex('veil'),roughness:0.85,side:THREE.DoubleSide}),u,VE));o.castShadow=o.receiveShadow=true;o.frustumCulled=false;b.add(o)}
  b.phase=0;b.w=0;b.p=0;
  // yürüyüş: walk 0..1, adım ilerlemesi step (metre), pour 0..1
  b.canlandir=(dt,walk=0,step=0,pour=0)=>{b.w+=(walk-b.w)*Math.min(1,dt*6);b.phase+=step*4.3;u.uT.value+=dt;u.uW.value=b.w;u.uP.value=b.phase;b.p+=(pour-b.p)*Math.min(1,dt*12);const s=Math.sin(b.phase)*b.w,br=Math.sin(u.uT.value*1.6)*0.012;
    b.legs[0].rotation.x=s*0.5;b.legs[1].rotation.x=-s*0.5;b.sol.rotation.set(s*0.42+br,0,0.13);b.sol.dirsek.rotation.x=-0.18-Math.max(0,-s)*0.3;b.sag.rotation.set((-s*0.42-br)*(1-b.p)-1.25*b.p,0,-0.13+b.p*0.1);b.sag.dirsek.rotation.x=-0.18-Math.max(0,s)*0.3-0.25*b.p;
    b.el.visible=b.p>0.15;b.bel.visible=H&&!b.el.visible};
  b.poz=(sleepy=0,sit=false)=>{h.rotation.set(sleepy*0.5,0,sleepy*0.16);const w=tex(sleepy>0.5?'shut':'open');if(m.head.map!==w)m.head.map=w;b.lap.visible=sit;for(const l of b.legs)l.visible=!sit;skirt.visible=!sit;b.bel.visible=H&&!sit;
    if(sit){b.sol.rotation.set(-0.5,0,0.1);b.sag.rotation.set(-0.5,0,-0.1);b.sol.dirsek.rotation.x=b.sag.dirsek.rotation.x=-0.75}};
  b.canlandir(0.01);return b}
return {yap}})();
