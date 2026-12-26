// A: oyun dünyasının 3D çizimi (Three.js). Kurallar game.js'te; burası yalnızca onun verisini çizer.
// Ölçek: 1 birim = 1 kare (T piksel). Oyundaki x → x, oyundaki y → z.
(()=>{
const {GLTFLoader,cloneModel,EffectComposer,RenderPass,UnrealBloomPass,ShaderPass,OutputPass}=THREE;

// ---------- ayarlar ----------
const V={wallH:1.75,kemer:[1.3,0.62],          // duvar boyu; zindanda kemer başlangıcı ve yükselişi (kare)
  boy:0.385,                                  // metre → kare (kız 1,7 m = 0,65 kare)
  uzak:0.74,omuz:0.17,goz:0.585,fov:52,         // kamera: arkaya uzaklık, sağ omuz payı, yükseklik, açı
  exposure:1.4,moon:1.1,ambient:0.5,torch:7.5,torchLights:5,lamp:18,bloom:0.4,
  maxPixel:1.35};                             // Retina'da en çok bu kadar; yavaşlarsa kendiliğinden düşer

const canvas=document.getElementById('c3d');
const renderer=new THREE.WebGLRenderer({canvas});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=V.exposure;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color();
const camera=new THREE.PerspectiveCamera(V.fov,5/3,0.03,70);scene.add(camera);
const world=new THREE.Group();scene.add(world); // bölüm değişince baştan kurulan her şey
const U=v=>v/T;

// ---------- ışık ----------
const sky=new THREE.HemisphereLight('#8c9ad6','#1c1826',V.ambient);scene.add(sky);
const moon=new THREE.DirectionalLight('#b4c4ff',V.moon);scene.add(moon,moon.target); // ay: gölgeyi yalnızca o düşürür
moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);moon.shadow.radius=4;moon.shadow.bias=-0.0005;moon.shadow.normalBias=0.03;
Object.assign(moon.shadow.camera,{left:-16,right:16,top:12,bottom:-12,near:1,far:45});
scene.fog=new THREE.FogExp2('#000',0.03);moon.shadow.autoUpdate=false;
// Nöbetçi fenerleri: yalnızca en yakın fener gölge düşürür.
const lamps=[0,1].map(i=>{const l=new THREE.SpotLight('#ffb35c',0,6.5,CFG.fov,0.3,1.1);if(!i){l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.camera.near=0.1;l.shadow.bias=-0.002;l.shadow.normalBias=0.02}
  scene.add(l,l.target);return l});
// Tavandan süzülen soğuk ay ışığı (zindan): gölgesiz iki ışık, en yakın iki açıklığa atanır.
const huzme=[0,1].map(()=>{const l=new THREE.SpotLight('#86aaff',0,4,0.3,0.7,0.8);scene.add(l,l.target);return l});
// Oyuncuya en yakın meşaleleri aydınlatan sabit sayıda ışık (sayı değişirse gölgelendirici yeniden derlenir).
const torchPool=Array.from({length:V.torchLights},()=>{const l=new THREE.PointLight('#ff9440',0,6,1.5);scene.add(l);return l});
const lantern=new THREE.PointLight('#ffd9b0',1.6,4.5,1.4);scene.add(lantern); // oyuncunun çevresi hep seçilsin

const sutIsigi=new THREE.PointLight(COL.milk,0,3.5,1.5);scene.add(sutIsigi);
function setLights(list){torchPool.forEach((l,i)=>{const a=list[i];l.intensity=a?a[3]:0;if(a){l.position.set(a[0],a[1],a[2]);l.color.set(a[4]||'#ff9440')}})}
// dawn: 0 gece, 1 şafak. Ayın yönü sahneye göre verilir.
const nightC=new THREE.Color(COL.night).multiplyScalar(0.35),dawnC=new THREE.Color('#7d5a6e'),moonC=new THREE.Color('#b4c4ff'),sunC=new THREE.Color('#ffb27a');
function mood(dawn,x,z,dx=-9,dy=18,dz=-7,open=1,fog=0.012){scene.background.lerpColors(nightC,dawnC,dawn*0.7*open);moon.color.lerpColors(moonC,sunC,dawn);
  moon.intensity=V.moon*(1+dawn*0.5);sky.intensity=V.ambient*(1+dawn*0.9);
  scene.fog.color.copy(scene.background);scene.fog.density=fog;moon.target.position.set(x,0,z);moon.position.set(x+dx,dy,z+dz)}

// ---------- malzemeler ----------
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:0.85,...o});
const texLoader=new THREE.TextureLoader();
function tex(name,srgb){const t=texLoader.load(DOKU[name],()=>t.userData.kopya.forEach(c=>c.needsUpdate=true));t.userData.kopya=[];
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
const stone=(n,o)=>mat('#ffffff',{map:tex(n+'Map',true),normalMap:tex(n+'Normal'),roughnessMap:tex(n+'Rough'),roughness:1,vertexColors:true,...o});
const M={wall:stone('wall',{color:'#dcc7ab'}),floor:stone('floor',{color:'#e6cfb2',roughness:0.72,normalScale:new THREE.Vector2(1.5,1.5)}),
  kemer:stone('wall',{color:'#cdb89c',vertexColors:false}),ahsap:stone('wood',{color:'#c49a72',vertexColors:false}),
  crackWall:mat('#ffffff'),straw:mat('#b08a42',{roughness:1}),gok:new THREE.MeshBasicMaterial({color:'#7fa4f0'}),hole:new THREE.MeshBasicMaterial({color:'#020204'}),steel:mat('#4c4a50',{metalness:0.7,roughness:0.5}),
  rubble:mat('#7d6c5a',{roughness:1}),catlak:mat('#8d8677',{emissive:COL.milk,emissiveIntensity:0.07,roughness:0.5}),milk:mat('#d9d3c2',{emissive:COL.milk,emissiveIntensity:0.12,roughness:0.35}),
  gold:mat(COL.torch,{emissive:COL.torch,emissiveIntensity:0.3,metalness:0.5,roughness:0.4}),
  flame:new THREE.MeshBasicMaterial({color:'#ff6a12'}),
  wood:mat('#6b4322'),darkWood:mat('#4a2f16'),clay:mat('#9a5c2c'),iron:mat('#9a9aa6',{metalness:0.6,roughness:0.45}),
  dress:mat('#2f8f83'),white:mat(COL.milk),sash:mat(COL.torch),skin:mat('#f2c9a0'),hair:mat('#4a2414'),
  bag:mat('#d98a24'),horse:mat('#5a3420'),mane:mat('#1c100a'),canvas:mat('#d8cdb0'),glass:mat('#26345e',{roughness:0.65}),
  outside:new THREE.MeshBasicMaterial({color:'#0c1430'}),road:mat('#24242e'),pave:mat('#5c5b68'),bus:mat('#e6e2d4'),leaf:mat('#1b2440'),ribbon:mat(COL.guard),guard:mat(COL.guard),dark:mat('#221a22'),stoneDark:mat('#77747f')};

Object.assign(M.crackWall,{map:M.wall.map,normalMap:M.wall.normalMap,roughnessMap:M.wall.roughnessMap,color:new THREE.Color('#fff0dc')});

// ---------- basit şekiller ----------
function part(parent,geo,material,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,material);
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
const Box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Ball=r=>new THREE.SphereGeometry(r,20,14),
  Cyl=(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,n);
// Taş kemer halkası: iç yarı genişlik, düz kısım, kalınlık, derinlik
function kemerHalka(w,h,t,d){const o=new THREE.Shape();o.moveTo(-w-t,0);o.lineTo(-w-t,h);o.absarc(0,h,w+t,Math.PI,0,true);o.lineTo(w+t,0);o.lineTo(w,0);o.lineTo(w,h);o.absarc(0,h,w,0,Math.PI,false);o.lineTo(-w,0);
  const g=new THREE.ExtrudeGeometry(o,{depth:d,bevelEnabled:false,curveSegments:14}).translate(0,0,-d/2),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/1.1,u.getY(i)/1.1);return g}
function parmaklik(p,w,h,n,m){const L=[];for(let i=0;i<n;i++){const x=-w+w*2*(i+0.5)/n,H=h+Math.sqrt(Math.max(0,w*w-x*x));L.push(Cyl(0.014,0.014,H,6).translate(x,H/2,0))}
  for(let i=0;i<m;i++){const y=0.08+i*(h+w-0.12)/m,q=y>h?Math.sqrt(Math.max(0,w*w-(y-h)*(y-h))):w;L.push(Box(q*2,0.026,0.014).translate(0,y,0))}const o=part(p,THREE.mergeGeometries(L.map(g=>g.toNonIndexed())),M.steel);return o}
const shapes={
  minaret(){const m=new THREE.Group(),t=new THREE.Group();part(m,Box(0.9,0.9,0.9),M.stoneDark,0,0.45,0);t.position.y=0.8;t.rotation.z=-0.13;m.add(t); // eğri gövde
    part(t,Cyl(0.27,0.33,2.4,12),M.stoneDark,0,1.2,0);for(const y of [0.5,1.1,1.7])part(t,Cyl(0.325,0.335,0.07,12),M.clay,0,y,0);
    part(t,Cyl(0.45,0.3,0.2,12),M.stoneDark,0,2.45,0);part(t,Cyl(0.2,0.2,0.55,12),M.stoneDark,0,2.8,0);part(t,new THREE.ConeGeometry(0.26,0.65,12),M.dark,0,3.4,0);return m},
  key(){const k=new THREE.Group();part(k,new THREE.TorusGeometry(0.13,0.045,10,24),M.gold,0,0.62,0);
    part(k,Box(0.07,0.36,0.07),M.gold,0,0.32,0);part(k,Box(0.13,0.06,0.06),M.gold,0.08,0.17,0);part(k,Box(0.1,0.06,0.06),M.gold,0.07,0.28,0);return k},
  jar(){const j=new THREE.Group(),p=[[0.14,0],[0.27,0.12],[0.31,0.28],[0.25,0.44],[0.17,0.52],[0.21,0.6],[0.17,0.58]].map(a=>new THREE.Vector2(...a));
    part(j,new THREE.LatheGeometry(p,24),M.clay);return j},
  arch(){return new THREE.Mesh(kemerHalka(0.42,0.72,0.17,0.3),M.kemer)},
  door(){const d=new THREE.Group();parmaklik(d,0.41,0.72,7,8);return d},
  guard(){const b=new THREE.Group();b.legs=[-1,1].map(d=>{const l=new THREE.Group();l.position.set(d*0.1,0.6,0);b.add(l);
      part(l,Cyl(0.085,0.065,0.5,12),M.dark,0,-0.27,0);part(l,Box(0.13,0.1,0.26),M.darkWood,0,-0.55,0.05);return l});
    const p=[[0.27,0.42],[0.24,0.62],[0.2,0.8],[0.23,1.0],[0.21,1.1],[0.08,1.16]].map(a=>new THREE.Vector2(...a));
    part(b,new THREE.LatheGeometry(p,24),M.guard);part(b,Cyl(0.215,0.215,0.07,24),M.darkWood,0,0.79,0);part(b,Box(0.08,0.08,0.03),M.steel,0,0.79,0.215);
    for(const d of [-1,1]){part(b,Ball(0.1),M.steel,d*0.23,1.06,0);part(b,Cyl(0.06,0.05,0.34,10),M.guard,d*0.28,0.9,0.1,-0.7);part(b,Cyl(0.045,0.04,0.28,10),M.steel,d*0.28,0.8,0.31,-1.35);part(b,Ball(0.05),M.skin,d*0.28,0.83,0.46)}
    part(b,Cyl(0.13,0.19,0.16,20),M.steel,0,1.18,0);part(b,Ball(0.135),M.skin,0,1.31,0.02);part(b,Box(0.05,0.06,0.05),M.skin,0,1.3,0.155); // zırh yaka, yüz, burun
    part(b,new THREE.SphereGeometry(0.115,16,10,0,Math.PI*2,1.5),M.mane,0,1.27,0.045);for(const d of [-1,1]){part(b,Ball(0.018),M.dark,d*0.05,1.335,0.142);part(b,Box(0.06,0.014,0.02),M.mane,d*0.05,1.365,0.14,0,0,d*0.25)}
    part(b,new THREE.SphereGeometry(0.155,20,12,0,Math.PI*2,0,1.5),M.steel,0,1.35,0);part(b,Cyl(0.16,0.165,0.035,20),M.steel,0,1.365,0);part(b,Cyl(0.005,0.06,0.16,12),M.steel,0,1.55,0);
    part(b,Cyl(0.018,0.018,2,8),M.wood,-0.28,0.95,0.48);part(b,new THREE.ConeGeometry(0.045,0.22,4),M.steel,-0.28,2.05,0.48);
    const f=new THREE.Group();f.position.set(0.28,0.68,0.5);b.add(f);part(f,Cyl(0.065,0.075,0.03,8),M.steel,0,-0.08,0);part(f,Cyl(0.02,0.07,0.06,8),M.steel,0,0.1,0); // fener
    for(let i=0;i<4;i++)part(f,Box(0.01,0.16,0.01),M.steel,Math.cos(i*1.57)*0.06,0,Math.sin(i*1.57)*0.06);part(f,Ball(0.035),M.flame).castShadow=false;return b}};
function buildGirl(kind){const b=KIZ.yap(kind);b.scale.setScalar(V.boy);return b}
const pose=(b,sleepy,sit=false)=>b.poz(sleepy,sit);

// ---------- at arabalı 5 numara, durak, otobüs ----------
function sign(txt,w,h,bg,fg,size=90){const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*h/w);const x=c.getContext('2d');
  x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.strokeStyle=fg;x.lineWidth=8;x.strokeRect(6,6,c.width-12,c.height-12);
  x.fillStyle=fg;x.font=`bold ${size}px Georgia,serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,c.width/2,c.height/2+size*0.05);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}))}
function put(parent,m,x,y,z,rx=0,ry=0){m.position.set(x,y,z);m.rotation.set(rx,ry,0);parent.add(m);return m}
function wheel(parent,x,y,z,r){const w=new THREE.Group();w.position.set(x,y,z);parent.add(w);part(w,new THREE.TorusGeometry(r,0.035,8,24),M.darkWood);
  part(w,Cyl(0.06,0.06,0.1,10),M.darkWood,0,0,0,Math.PI/2);for(let i=0;i<4;i++)part(w,Box(r*2,0.035,0.035),M.wood,0,0,0,0,0,i*Math.PI/4);return w}
// Ön tarafı +X. Kasa, bez tente, "5 NUMARA" tabelası ve at.
function buildCart(){const c=new THREE.Group();
  part(c,Box(1.3,0.1,0.8),M.wood,-0.35,0.42,0);for(const s of [-1,1])part(c,Box(1.3,0.24,0.05),M.wood,-0.35,0.56,s*0.4);part(c,Box(0.05,0.24,0.8),M.wood,-1,0.56,0);
  part(c,new THREE.CylinderGeometry(0.43,0.43,0.8,24,1,true,0,Math.PI),M.canvas.clone(),-0.6,0.68,0,0,0,Math.PI/2).material.side=THREE.DoubleSide;
  put(c,sign('V · 5 NUMARA',0.8,0.24,'#4a2414',COL.milk,30),-0.35,0.56,0.435);put(c,sign('V · 5 NUMARA',0.8,0.24,'#4a2414',COL.milk,30),-0.35,0.56,-0.435,0,Math.PI);
  put(c,sign('5',0.34,0.34,'#4a2414',COL.torch,190),-0.6,1.115,0,-Math.PI/2);
  c.wheels=[];for(const x of [-0.8,0.1])for(const s of [-1,1])c.wheels.push(wheel(c,x,0.27,s*0.48,0.26));
  for(const s of [-1,1])part(c,Cyl(0.025,0.025,1.1,8),M.darkWood,0.75,0.48,s*0.2,0,0,Math.PI/2);
  const h=new THREE.Group();h.position.x=1.1;c.add(h);part(h,new THREE.CapsuleGeometry(0.17,0.5,6,14),M.horse,0,0.62,0,0,0,Math.PI/2);
  part(h,Cyl(0.09,0.14,0.45,12),M.horse,0.42,0.85,0,0,0,-0.6);part(h,Box(0.3,0.14,0.13),M.horse,0.62,1.02,0,0,0,-0.35);
  part(h,Box(0.09,0.42,0.05),M.mane,0.33,0.93,0,0,0,-0.6);part(h,Box(0.06,0.4,0.06),M.mane,-0.46,0.55,0,0,0,-0.2);
  for(const s of [-1,1])part(h,new THREE.ConeGeometry(0.03,0.1,6),M.horse,0.53,1.14,s*0.05);
  c.legs=[[0.27,1],[0.27,-1],[-0.27,1],[-0.27,-1]].map(([x,s],i)=>{const l=new THREE.Group();l.position.set(x,0.52,s*0.1);h.add(l);part(l,Cyl(0.045,0.035,0.5,8),M.horse,0,-0.25,0);l.userData.p=i%3?0:Math.PI;return l});return c}
function rollCart(c,d){for(const w of c.wheels)w.rotation.z=-d/0.26;c.legs.forEach(l=>l.rotation.z=Math.sin(d*5+l.userData.p)*0.45)}
function stopSign(){const s=new THREE.Group();part(s,Cyl(0.03,0.03,1.5,8),M.iron,0,0.75,0);put(s,sign('5',0.44,0.44,'#4a2414',COL.torch,190),0,1.55,0.03,-0.35);return s}
function buildBus(){const b=new THREE.Group();part(b,Box(4.4,1.45,1.3),M.bus,0,1.05,0);part(b,Box(4.42,0.22,1.32),M.bag,0,0.62,0);
  for(let i=0;i<5;i++)part(b,Box(0.68,0.55,1.33),M.glass,-1.75+i*0.78,1.3,0);part(b,Box(0.05,0.75,1.1),M.glass,2.2,1.25,0);part(b,Box(0.5,1.15,1.33),M.glass,1.9,0.95,0);
  for(const x of [-1.4,1.3])for(const s of [-1,1])part(b,Cyl(0.3,0.3,0.2),M.mane,x,0.3,s*0.6,Math.PI/2);
  put(b,sign('5 NUMARA',1.5,0.3,'#14141c',COL.torch,36),-0.2,1.7,0.68);return b}

// Bölüm 2 ve 3: gölge saklanma yeridir (3. bölümde minarenin gölgesi); öbür gölgelerden ayrılsın diye koyu ve çerçeveli.
function hideZone(){for(const s of LEVELS[lv].shadows){const X=s.map(p=>p[0]+0.5),Z=s.map(p=>p[1]+0.5),x0=Math.min(...X)-1,z0=Math.min(...Z)-1,w=Math.max(...X)+1-x0,h=Math.max(...Z)+1-z0,k=36;
    const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const x=c.getContext('2d');x.shadowColor='#000';x.shadowBlur=0.42*k;x.shadowOffsetX=5000; // şekil tuvalin dışında, içeri yalnızca bulanık gölgesi düşer
    x.beginPath();X.forEach((a,i)=>x.lineTo((a-x0)*k-5000,(Z[i]-z0)*k));x.closePath();x.fill();
    const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:lv===2?'#0b1c46':'#02030a',opacity:lv===2?0.74:0.82,transparent:true,depthWrite:false}));f.position.set(x0+w/2,0.012,z0+h/2);f.userData.own=f.userData.noGlow=true;world.add(f)}
  if(lv===1)return harputKalesi();
  // Minare gölgesinin doğrultusunda, son anahtarın arkasında: bölüm başlarken karşıda görünür ve yolu gösterir.
  const mn=make('minaret');mn.position.set(23,0,-3);mn.scale.setScalar(2.4);uzakIsik(mn,'#3b2a22');world.add(mn)}
// Uzaktaki yapılar gece de seçilsin diye kendi malzemesiyle hafifçe parlar.
function uzakIsik(g,renk){g.traverse(o=>{o.castShadow=false;if(o.isMesh&&o.material!==M.flame){o.material=o.material.clone();o.material.emissive.set(renk);o.userData.ownMat=true}})}
// Bölüm 2: surların ardında, sarp kayanın üstünde Harput Kalesi (Süt Kalesi).
function harputKalesi(){const g=new THREE.Group();part(g,new THREE.CylinderGeometry(6.5,10,4,9),M.stoneDark,0,2,0);
  part(g,Box(10,2,0.8),M.stoneDark,0,4.9,2);for(let x=-4.8;x<5;x+=0.8)part(g,Box(0.42,0.4,0.8),M.stoneDark,x,6.1,2);
  for(const [x,h,r] of [[-5,3.4,1],[-1.8,4.6,1.1],[1.9,3.8,1],[5,3,1]]){part(g,Cyl(r*0.9,r,h,12),M.stoneDark,x,4+h/2,2);
    for(let i=0;i<8;i++)part(g,Box(0.36,0.4,0.3),M.stoneDark,x+Math.cos(i*0.785)*r*0.8,4.15+h,2+Math.sin(i*0.785)*r*0.8);
    part(g,Box(0.2,0.42,0.1),M.flame,x,3.4+h,2+r*0.93)}
  uzakIsik(g,'#1c1c30');g.traverse(o=>{if(o.userData.ownMat)o.material.fog=false});g.position.set(42,0,-9);g.rotation.y=-1.07;g.scale.setScalar(2);world.add(g)}
// Bölüm 3: araba surun dışındaki yoldan gelir, gelince kapı açılır ve içeri girer.
function updateCart(){const c=W.cart,on=!!cart;c.visible=on;const up=on&&cart.wait<=0?1:0;W.bars.scale.y+=((up?0.06:1)-W.bars.scale.y)*0.03;W.bars.position.y=1.25*(1-W.bars.scale.y);if(!on)return;
  const dx=U(door.x);if(cart.wait>0){W.in=0;const x=dx+0.5+cart.wait*0.45;W.cartX=W.cartX===undefined?x:W.cartX+(Math.min(W.cartX,x)-W.cartX)*0.1;
    c.position.set(W.cartX,0,16.4);c.rotation.y=Math.PI;rollCart(c,W.cartX)}
  else{W.in=Math.min(1,W.in+0.012);const k=W.in*W.in*(3-2*W.in);c.position.set(W.cartX+(dx-W.cartX)*Math.min(1,k*2),0,16.4-k*2.2);c.rotation.y=Math.PI-Math.PI/2*Math.min(1,k*2);rollCart(c,k*4)}}
function gate(){const g=new THREE.Group();g.position.set(21.5,0,14.5);world.add(g);const m=tiled(M.wall,0.4,1.2);
  for(const s of [-1,1])part(g,Box(0.9,V.wallH,1),m,s*1.05,V.wallH/2,0);part(g,Box(1.2,0.5,1),m,0,V.wallH-0.25,0);
  W.bars=new THREE.Group();g.add(W.bars);for(let i=0;i<8;i++)part(W.bars,Cyl(0.014,0.014,1.25,8),M.steel,-0.525+i*0.15,0.625,0);for(const y of [0.2,0.5,0.8,1.1])part(W.bars,Box(1.2,0.03,0.025),M.steel,0,y,0);
  put(g,sign('5',0.3,0.3,'#4a2414',COL.torch,190),0,1.5,-0.52,0,Math.PI);
  part(world,new THREE.PlaneGeometry(70,24),tiled(M.floor,30,10),12,-0.02,26.9,-Math.PI/2).material.color.set('#6d6458')}
// ---------- yönlendirme: süt damlaları, kapı oku, anahtar halkası (oyun kuralına karışmaz) ----------
const TAS=['#c3c4cf','#f0d09c','#c9cbdc'],damlaMat=mat('#d9d3c2',{emissive:COL.milk,emissiveIntensity:0.3,roughness:0.4}),okMat=mat('#c98a2e',{emissive:COL.torch,emissiveIntensity:0.1,metalness:0.4,roughness:0.4});
function damla(yol){if(W.damla){world.remove(W.damla);W.damla.dispose();W.damla=null}const L=[],o=new THREE.Object3D();
  for(let i=1;i<yol.length;i++)for(let k=0;k<3;k++){const t=k/3,n=noise(i,k,lv+3);o.position.set(U(yol[i-1].x+(yol[i].x-yol[i-1].x)*t)+(n-0.5)*0.16,0.013,U(yol[i-1].y+(yol[i].y-yol[i-1].y)*t)+(noise(k,i,5)-0.5)*0.16);const s=0.012+n*0.018;o.scale.set(s,1,s*0.85);o.updateMatrix();L.push(o.matrix.clone())}
  if(!L.length)return;const im=W.damla=new THREE.InstancedMesh(damlaGeo,damlaMat,L.length);L.forEach((m,i)=>im.setMatrixAt(i,m));im.frustumCulled=false;world.add(im)}
const damlaGeo=new THREE.CircleGeometry(1,10).rotateX(-Math.PI/2);
// Küpten, oradan yürünerek ulaşılan en yakın çatlağın önüne giden yol.
function catlakYolu(){let en=[];for(const j of jars)for(const c of W.cracks)for(const [a,b] of SIDES){if(tile(c.x+a,c.y+b)!=='.')continue;const h=mid(c.x+a,c.y+b),y=path(j,h);if(y.length&&path(P,j).length&&(!en.length||y.length<en.length))en=[j,...y]}return en}
// Altın rota: oyuncudan anahtara, anahtar alınınca kapıya. Yol kapalıysa çatlaktan geçirilir (oraya süt dökülecek).
const ROTA_N=260,rotaGeo=new THREE.CircleGeometry(1,12).rotateX(-Math.PI/2),rotaMat=new THREE.MeshBasicMaterial({color:'#e8851c',transparent:true,opacity:0.9,depthWrite:false}),rotaO=new THREE.Object3D();
function rotaYolu(a,b){if((a.x/T|0)===(b.x/T|0)&&(a.y/T|0)===(b.y/T|0))return [b];const acik=path(a,b);if(acik.length)return acik;
  const s=[a.x/T|0,a.y/T|0],e=[b.x/T|0,b.y/T|0],prev={[s]:null},q=[s];
  while(q.length){const c=q.shift();if(c[0]===e[0]&&c[1]===e[1]){const out=[];for(let n=c;prev[n];n=prev[n])out.unshift(mid(...n));return out}
    for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[c[0]+x,c[1]+y];if(!(n in prev)&&tile(...n)!=='#'){prev[n]=c;q.push(n)}}}return []}
function updateRota(dt){const im=W.rota;W.rotaT=(W.rotaT||0)-dt;const hedef=hasKey?door:key;if(W.rotaT<=0||W.rotaK!==hasKey){W.rotaT=0.2;W.rotaK=hasKey;W.rotaYol=rotaYolu(P,hedef)}
  const yol=[P,...W.rotaYol],ARA=0.3;let n=0,sira=0.45+(clock*0.35)%ARA,gecen=0;W.rotaYon=null; // noktalar hedefe doğru akar
  for(let i=1;i<yol.length;i++){const ax=U(yol[i-1].x),ay=U(yol[i-1].y),dx=U(yol[i].x)-ax,dy=U(yol[i].y)-ay,l=Math.hypot(dx,dy);if(!l)continue;
    if(!W.rotaYon&&gecen+l>=1.1){const t=(1.1-gecen)/l;W.rotaYon=[ax+dx*t,ay+dy*t]}
    while(sira<=gecen+l&&n<ROTA_N){const t=(sira-gecen)/l;rotaO.position.set(ax+dx*t,0.018,ay+dy*t);rotaO.scale.setScalar(0.03*Math.min(1,(sira-0.4)*4+0.2));rotaO.updateMatrix();im.setMatrixAt(n++,rotaO.matrix);sira+=ARA}gecen+=l}
  if(!W.rotaYon)W.rotaYon=[U(hedef.x),U(hedef.y)];W.rotaUzun=gecen;im.count=n;im.instanceMatrix.needsUpdate=true}
function yonlendirme(){W.rota=new THREE.InstancedMesh(rotaGeo,rotaMat,ROTA_N);W.rota.count=0;W.rota.frustumCulled=false;W.rota.renderOrder=1;world.add(W.rota);updateRota(1);
  W.yolCatlak=W.cracks.length;W.yolAnahtar=hasKey;damla(hasKey?[]:catlakYolu());
  const k=W.ok=new THREE.Group();k.position.set(U(door.x),1.3,Math.min(U(door.y)+0.1,13.2));part(k,new THREE.ConeGeometry(0.085,0.15,4),okMat,0,0,0,Math.PI,Math.PI/4);part(k,Box(0.045,0.13,0.045),okMat,0,0.13,0);k.traverse(o=>{o.castShadow=false});world.add(k);
  const h=W.halka=part(world,new THREE.TorusGeometry(0.17,0.008,8,40),M.gold,U(key.x),0.46,U(key.y));h.castShadow=false}
function updateYon(dt){updateRota(dt);if(W.yolAnahtar!==hasKey||(!hasKey&&W.yolCatlak!==W.cracks.length)){W.yolCatlak=W.cracks.length;W.yolAnahtar=hasKey;damla(hasKey?[]:catlakYolu())}
  let y=99;for(const c of W.cracks)y=Math.min(y,Math.hypot(c.x+0.5-U(P.x),c.y+0.5-U(P.y)));const k=Math.max(0,Math.min(1,(2.4-y)/1.2)); // yaklaşık 3-4 metrede belirginleşir
  M.catlak.emissiveIntensity=state==='play'||state==='pause'?0.06+k*(0.62+0.12*Math.sin(clock*3)):0.3;
  M.gold.emissiveIntensity=0.34+0.2*Math.sin(clock*2.2);
  W.halka.visible=!hasKey;W.halka.rotation.set(Math.sin(clock*0.9)*0.35,clock*1.6,0);
  W.ok.position.y=1.27+Math.sin(clock*2.4)*0.045;W.ok.rotation.y=clock*0.9;okMat.emissiveIntensity+=((hasKey?1.1+0.35*Math.sin(clock*5):0.06)-okMat.emissiveIntensity)*Math.min(1,dt*4);W.ok.scale.setScalar(hasKey?1.25:0.85)}
// Anahtar ödülü: altın parlama ve 1,5 sn yazı
let odulBas=-1e9,odulK=false;
function odul(){if(hasKey&&!odulK){odulBas=performance.now();if(lv<2)setTimeout(()=>beep(700,0.3),380)}odulK=hasKey;const odulT=(performance.now()-odulBas)/1000;if(!hasKey||odulT>1.6)return;
  const f=Math.max(0,1-odulT/0.7);if(f>0){const v=g.createRadialGradient(400,240,20,400,240,460);v.addColorStop(0,`rgba(255,214,120,${0.5*f})`);v.addColorStop(1,`rgba(242,160,51,${0.32*f})`);g.fillStyle=v;g.fillRect(0,0,800,480)}
  g.globalAlpha=Math.max(0,Math.min(1,odulT*6,(1.6-odulT)*4));g.shadowColor='#000';g.shadowBlur=14;text('Kapı Açıldı!',400,165,40,'#ffd98a');text(lv<2?'Anahtar sende':'Anahtar sende · 5 numarayı kapıda bekle',400,192,17);g.shadowBlur=0;g.globalAlpha=1}
// Kırılan taş ve süt damlaları (yalnızca görüntü).
const bitGeo=new THREE.DodecahedronGeometry(0.6),dropGeo=new THREE.SphereGeometry(0.5,8,6);
function bit(m,x,y,z,s){const o=new THREE.Mesh(m===M.milk?dropGeo:bitGeo,m);o.scale.set(s,s*(m===M.milk?1:0.75),s);o.position.set(x,y,z);o.v=new THREE.Vector3((x%1-0.5)*1.4,0.8+(x*7%1)*0.9,(z%1-0.5)*1.4);o.castShadow=true;o.life=1.4;world.add(o);W.bits.push(o);return o}
function updateBits(dt){W.bits=W.bits.filter(o=>{if(o.wait>0){o.wait-=dt;o.visible=o.wait<=0;return true}o.life-=dt;if(o.life<=0){world.remove(o);return false}
  o.v.y-=9*dt;o.position.addScaledVector(o.v,dt);if(o.position.y<o.scale.x/2){o.position.y=o.scale.x/2;o.v.set(0,0,0)}else o.rotation.x+=dt*6;return true})}

// ---------- models/*.glb : dosya varsa basit şeklin yerine geçer ----------
// Poly Haven eşyaları (CC0): boyları kare cinsinden. Açılmazsa koddaki fıçı ve sandık kalır, öbürleri görünmez.
const ESYA_BOY={fici:0.32,kutu:0.57,kova:0.21,kalkan:0.54,bakir:0.12},esya={};
async function esyaYukle(loader,ad){try{const o=(await loader.loadAsync(`models/esya/${ad}.glb`)).scene;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),k=ESYA_BOY[ad]/(b.max.y-b.min.y),L=[];
    o.traverse(q=>{if(!q.isMesh)return;q.material.metalness=0.35;L.push([q.geometry.clone().applyMatrix4(q.matrixWorld).translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2).scale(k,k,k),q.material])}); // yansıma haritası yok: tam metal simsiyah görünür
    esya[ad]=L}catch(e){console.warn(ad+' eşyası açılamadı',e)}}
function esyaDiz(ad,list){if(esya[ad])for(const [g,m] of esya[ad])scatter(g.clone(),m,list)}
const yer=(x,y,z,ry=0,s=1)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,s,s));
// Duvardaki kalkanlar: [bölüm, duvar karesi x, y, baktığı yön]
const KALKAN=[[0,14,0,0,1],[0,19,0,0,1],[0,24,5,-1,0],[1,8,0,0,1],[1,24,3,-1,0],[1,14,14,0,-1],[2,24,10,-1,0],[2,12,14,0,-1]];
function esyalar(){esyaDiz('kalkan',KALKAN.filter(([l,x,y,a,b])=>l===lv&&isWall(x,y)&&tile(x+a,y+b)==='.').map(([,x,y,a,b])=>yer(x+0.5+a*0.54,0.52,y+0.5+b*0.54,Math.atan2(a,b))));
  if(esya.kova){const K=jars.map((j,i)=>yer(U(j.x)+0.3,0,U(j.y)+0.2,i*2+0.6));esyaDiz('kova',K);for(const j of jars)part(world,new THREE.CircleGeometry(0.062,20),M.milk,U(j.x)+0.3,0.15,U(j.y)+0.2,-Math.PI/2)}}
const HEIGHT={minaret:4.4,key:0.75,jar:0.6,arch:1.6,door:1.35,guard:1.55},models={};
function fit(obj,sx,sy=sx,sz=sx){const g=new THREE.Group();obj.scale.set(obj.scale.x*sx,obj.scale.y*sy,obj.scale.z*sz);
  const b=new THREE.Box3().setFromObject(obj),c=b.getCenter(new THREE.Vector3());
  obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b.min.y;g.add(obj);return g}
async function loadModels(){if(location.protocol==='file:')return; // tarayıcı çift tıklanan sayfaya .glb okutmaz
  const loader=new GLTFLoader();
  await Promise.all([...Object.keys(ESYA_BOY).map(ad=>esyaYukle(loader,ad)),...['wall',...Object.keys(HEIGHT)].map(async name=>{const url=`models/${name}.glb`;
    try{if(!(await fetch(url,{method:'HEAD'})).ok)return;
      const obj=(await loader.loadAsync(url)).scene,s=new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
      models[name]=name==='wall'?fit(obj,1/s.x,V.wallH/s.y,1/s.z):fit(obj,HEIGHT[name]/s.y);
      models[name].traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
      if(name==='key')models.key.traverse(o=>{if(o.isMesh)o.userData.glow=true})}
    catch(e){console.warn(url+' açılamadı, basit şekil kullanılıyor',e)}})]);
  builtMap=null}
const glowExtra=new Set();
const make=name=>models[name]?cloneModel(models[name]):shapes[name]();

// ---------- bölümü kur ----------
let builtMap=null,W=null;
const at=(o,p)=>{o.position.set(U(p.x),o.position.y,U(p.y));return o};
// Yalnızca görünen yüzler tek parça ağa yazılır; doku dünya koordinatından gelir, köşe kararması köşe renginde.
function mesher(){const P0=[],N=[],T0=[],C=[],I=[];return {
  quad(p,u,v,n,uv,shade){const b=P0.length/3;[[0,0],[1,0],[1,1],[0,1]].forEach(([a,c])=>{const q=p.map((k,i)=>k+u[i]*a+v[i]*c);P0.push(...q);N.push(...n);T0.push(...uv(q));const s=shade(q);C.push(s,s,s)});I.push(b,b+1,b+2,b,b+2,b+3)},
  dome(x,z,s){const y=W.tavan,b=P0.length/3,e=0.02;for(const [a,c] of [[0,0],[s,0],[s,s],[0,s]]){const X=x+a,Z=z+c,h=y(X,Z);P0.push(X,h,Z);const gx=(y(X+e,Z)-y(X-e,Z))/(2*e),gz=(y(X,Z+e)-y(X,Z-e))/(2*e),l=Math.hypot(gx,1,gz)||1;N.push(gx/l,-1/l,gz/l);T0.push((X+(Math.abs(gx)>1.2?h:0))/TS,(Z+(Math.abs(gz)>1.2?h:0))/TS);C.push(0.85,0.85,0.85)}I.push(b,b+1,b+2,b,b+2,b+3)},
  mesh(m){const g=new THREE.BufferGeometry();for(const [k,a,n] of [['position',P0,3],['normal',N,3],['uv',T0,2],['color',C,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));g.setIndex(I);
    const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.userData.ownGeo=true;world.add(o);return o}}}
const TS=1.35; // bir doku tekrarı kaç kare
const SIDES=[[0,1,x=>x,y=>y+1,[1,0,0]],[0,-1,x=>x+1,y=>y,[-1,0,0]],[1,0,x=>x+1,y=>y+1,[0,0,-1]],[-1,0,x=>x,y=>y,[0,0,1]]];
const isWall=(x,y)=>tile(x,y)==='#'&&!inGate(x,y);
const inGate=(x,y)=>lv===2&&y===14&&x>=20&&x<=22; // 3. bölümün büyük kapısı (yalnızca görüntüde açık)
function build(){
  if(W&&W.kiz)W.kiz.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
  world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.own||o.userData.ownGeo)o.geometry.dispose();if(o.userData.own||o.userData.ownMat)o.material.dispose()});world.clear();
  W={cracks:[],torches:[],jars:[],guards:[],bits:[],panolar:[],isik:[],trail:new Map(),dist:{},from:''};builtMap=map;
  const roof=lv===0,H=W.H=roof?V.kemer[0]:V.wallH,walls=mesher(),floor=mesher(),ceil=mesher();
  const corner=(x,z)=>{let d=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=Math.floor(x)+a,Y=Math.floor(z)+b;if(isWall(X,Y))d=Math.min(d,Math.hypot(Math.max(X-x,0,x-X-1),Math.max(Y-z,0,z-Y-1)))}return 0.35+0.65*Math.min(1,d/0.45)};
  const cuts=[0,0.25,0.5,0.75];
  // Kemerli tavan: yükseklik duvara uzaklıktan gelir; her odada kendiliğinden tonoz olur.
  const uz=(x,z)=>{let d=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=Math.floor(x)+a,Y=Math.floor(z)+b;if(isWall(X,Y))d=Math.min(d,Math.hypot(Math.max(X-x,0,x-X-1),Math.max(Y-z,0,z-Y-1)))}return d};
  W.tavan=(x,z)=>{if(!roof)return 9;const k=1-Math.min(1,uz(x,z)/1);return H+V.kemer[1]*Math.sqrt(1-k*k)};
  for(let y=0;y<map.length+(lv===2?1:0);y++)for(let x=0;x<map[0].length;x++){
    if(isWall(x,y)&&y<map.length)for(const [dx,dy,fx,fy,u] of SIDES){if(y+dy<0||y+dy>=map.length||x+dx<0||x+dx>=map[0].length){if(roof)continue}else if(isWall(x+dx,y+dy))continue;
        for(const [lo,hi] of [[0,0.22],[0.22,H-0.3],[H-0.3,H]])walls.quad([fx(x),lo,fy(y)],u,[0,hi-lo,0],[dx,0,dy],q=>[(q[0]+q[2])/TS,q[1]/TS],q=>q[1]<0.01?0.35:q[1]>H-0.01?0.85:1)}
    else if(y<map.length)for(const a of cuts)for(const b of cuts){
        floor.quad([x+a,0,y+b+0.25],[0.25,0,0],[0,0,-0.25],[0,1,0],q=>[q[0]/TS,-q[2]/TS],q=>corner(q[0],q[2]));
        if(roof)ceil.dome(x+a,y+b,0.25)}}
  W.walls=walls.mesh(M.wall);W.floor=floor.mesh(M.floor);if(roof)ceil.mesh(M.wall);
  if(models.wall){W.walls.visible=false;useWallModel()}
  map.forEach((r,y)=>r.forEach((c,x)=>{if(c==='C')W.cracks.push(crack(x,y));if(c==='#'&&tile(x,y+1)==='.'&&x%5===2)W.torches.push(torch(x,y))}));
  for(const t of AVLU[lv].mesale)W.torches.push(torch(...t));
  for(const j of jars){const o=at(make('jar'),j);o.scale.setScalar(0.62);part(o,Cyl(0.17,0.17,0.03),M.milk,0,0.57,0);world.add(o)}
  W.key=at(make('key'),key);W.key.scale.setScalar(0.34);world.add(W.key);
  W.door=new THREE.Group();W.door.position.set(U(door.x),0,13.93);W.door.rotation.y=Math.PI;W.door.scale.setScalar(0.95);
  if(lv<2){W.door.add(make('arch'));W.hinge=new THREE.Group();W.hinge.add(make('door'));W.door.add(W.hinge);
    W.cikisIsik=part(W.door,new THREE.PlaneGeometry(0.86,1.14),M.outside.clone(),0,0.57,-0.05);W.cikisIsik.castShadow=false;W.cikisIsik.userData.ownMat=true;
    // Süs hücre kapılarıyla karışmasın: gerçek çıkışın tabelası ve iki yanında meşalesi var, anahtar alınınca içi altın gibi parlar.
    put(W.door,sign('ÇIKIŞ',0.62,0.2,'#2a160c',COL.torch,62),0,1.42,0.07);for(const d of [-1,1])W.torches.push(torch((U(door.x)|0)+d,14,0,-1))}
  else{W.hinge=new THREE.Group();gate()}
  world.add(W.door);
  for(const gd of guards){const body=make('guard');body.scale.setScalar(models.guard?0.46:0.44);world.add(body);W.guards.push({body,beam:beam(),step:0})}
  if(lv>0)hideZone();if(lv===2){W.cart=buildCart();W.cart.scale.setScalar(0.68);world.add(W.cart)}
  dekor();esyalar();window.MESALE=W.torches;yonlendirme();M.wall.color.set(TAS[lv]);
  W.kiz=buildGirl('harput');world.add(W.kiz);W.kiz.rotation.y=Math.PI/2-look.yaw;W.golge=new THREE.Mesh(blobGeo,blobMat);W.golge.userData.noGlow=true;world.add(W.golge);kam.d=V.uzak;kam.pour=0;
  W.girlPos={x:P.x,y:P.y,step:0};moon.shadow.needsUpdate=true}
function useWallModel(){const cells=[];map.forEach((r,y)=>r.forEach((c,x)=>{if(isWall(x,y))cells.push([x,y])}));models.wall.updateMatrixWorld(true);
  models.wall.traverse(o=>{if(!o.isMesh)return;const im=new THREE.InstancedMesh(o.geometry,o.material,cells.length),m=new THREE.Matrix4();im.castShadow=im.receiveShadow=true;im.frustumCulled=false;
    cells.forEach(([x,y],i)=>im.setMatrixAt(i,m.makeTranslation(x+0.5,0,y+0.5).multiply(o.matrixWorld)));world.add(im)})}
const crackGeo=Box(1,1.95,1).translate(0,0.975,0);
{const p=crackGeo.attributes.position,u=crackGeo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/TS,p.getY(i)/TS)}
const blobGeo=new THREE.PlaneGeometry(0.42,0.42).rotateX(-Math.PI/2).translate(0,0.008,0),blobMat=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,4,32,32,32);q.addColorStop(0,'rgba(0,0,0,.75)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})()});
const ZIG=[[[-0.12,2.45],[0.14,2.1],[-0.1,1.75],[0.12,1.35],[-0.16,0.95],[0.06,0.5],[-0.04,0]],[[0.14,2.1],[0.38,1.85]],[[-0.1,1.75],[-0.36,1.5],[-0.3,1.2]],[[0.12,1.35],[0.4,1.05],[0.34,0.75]],[[-0.16,0.95],[-0.42,0.6]]];
function crack(x,y){const g=new THREE.Group();g.position.set(x+0.5,0,y+0.5);part(g,crackGeo,M.crackWall);const HK=W.H/2.6;
  for(const [dx,dy] of SIDES){if(tile(x+dx,y+dy)!=='.')continue;const f=new THREE.Group();f.rotation.y=Math.atan2(dx,dy);f.scale.y=HK;g.add(f);
    for(const [n,q] of ZIG.entries()){const z=[q[0]];for(let i=1;i<q.length;i++)for(let k=1;k<=4;k++)z.push([q[i-1][0]+(q[i][0]-q[i-1][0])*k/4+(k<4?noise(i,k,n)*0.09-0.045:0),q[i-1][1]+(q[i][1]-q[i-1][1])*k/4+(k<4?noise(k,i,n)*0.07-0.035:0)]);
     for(let i=1;i<z.length;i++){const [a,b]=[z[i-1],z[i]];part(f,Box(Math.hypot(b[0]-a[0],b[1]-a[1])+0.006,(n?0.008:0.015)+noise(i,n)*0.01,0.012),M.catlak,(a[0]+b[0])/2,(a[1]+b[1])/2,0.5,0,0,Math.atan2(b[1]-a[1],b[0]-a[0])).castShadow=false}}
    part(f,new THREE.CircleGeometry(0.2,20),M.catlak,-0.04,0.012,0.58,-Math.PI/2).castShadow=false}
  world.add(g);return {x,y,h:1,g}}
const flameTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');x.translate(32,88);x.scale(1,2.1);
  const q=x.createRadialGradient(0,0,1,0,0,30);q.addColorStop(0,'#fff2c0');q.addColorStop(0.25,'#ffb040');q.addColorStop(0.6,'rgba(255,90,10,.55)');q.addColorStop(1,'rgba(255,50,0,0)');
  x.fillStyle=q;x.beginPath();x.moveTo(0,-41);x.quadraticCurveTo(30,-8,20,10);x.quadraticCurveTo(0,24,-20,10);x.quadraticCurveTo(-30,-8,0,-41);x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const fire=new THREE.SpriteMaterial({map:flameTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});glowExtra.add(fire);
function torch(x,y,a=0,b=1){const g=new THREE.Group();g.position.set(x+0.5+a*0.5,0.82,y+0.5+b*0.5);g.rotation.y=Math.atan2(a,b);g.scale.setScalar(0.62);
  part(g,Cyl(0.045,0.028,0.5,10),M.darkWood,0,-0.05,0.13,0.35);part(g,Cyl(0.065,0.05,0.09,10),M.steel,0,0.17,0.21,0.35);part(g,Box(0.12,0.2,0.03),M.steel,0,-0.12,0.015);part(g,new THREE.TorusGeometry(0.05,0.012,6,12),M.steel,0,-0.1,0.1,Math.PI/2);
  const flame=new THREE.Sprite(fire);flame.center.set(0.5,0.25);flame.position.set(0,0.22,0.23);g.add(flame);world.add(g);return {x:x+0.5+a*0.8,y:1.0,z:y+0.5+b*0.8,kare:[x+a,y+b],g,flame,on:1,s:1}}
// Zincirle asılı ateş kâsesi; ikinci zincir duvara sarkar.
const kaseGeo=()=>new THREE.LatheGeometry([[0.0,-0.045],[0.06,-0.04],[0.12,-0.01],[0.15,0.03],[0.155,0.035],[0.145,0.032],[0.1,0.0],[0,-0.012]].map(a=>new THREE.Vector2(...a)),28);
function kase(x,z,links,add){const g=new THREE.Group(),h=1.02,top=W.tavan(x,z);g.position.set(x,h,z);part(g,kaseGeo(),M.steel);part(g,new THREE.TorusGeometry(0.152,0.008,6,28),M.steel,0,0.034,0,Math.PI/2);
  for(let i=0;i<3;i++){const a=i*2.094;const c=part(g,Cyl(0.005,0.005,0.31,5),M.steel,Math.cos(a)*0.075,0.17,Math.sin(a)*0.075);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-Math.cos(a)*0.15,0.27,-Math.sin(a)*0.15).normalize())}
  for(let i=0;h+0.31+i*0.034<top;i++)add(x,h+0.31+i*0.034,z,0,i%2?1.57:0,0);
  let w=null;for(const [a,b] of SIDES)for(let k=1;k<5;k++)if(isWall(Math.floor(x+a*k),Math.floor(z+b*k))){if(!w||k<w[2])w=[a,b,k];break}
  if(w){const X=w[0]?(w[0]>0?Math.floor(x+w[2]):Math.floor(x-w[2])+1):x+0.45,Z=w[1]?(w[1]>0?Math.floor(z+w[2]):Math.floor(z-w[2])+1):z+0.45,l=Math.hypot(X-x,Z-z),n=Math.ceil(l*1.25/0.034),yaw=Math.atan2(X-x,Z-z);
    for(let i=0;i<n;i++){const t=i/n,sag=-1.5*t*(1-t),y0=top-0.06+(1.18-top)*t+sag*0.55,eg=(1.18-top)-1.5*(1-2*t)*0.55;add(x+(X-x)*t,y0,z+(Z-z)*t,Math.PI/2-Math.atan2(eg,l),yaw,i%2?1.57:0)}}
  const flame=new THREE.Sprite(fire);flame.center.set(0.5,0.2);flame.position.y=0.02;g.add(flame);world.add(g);return {x,y:h+0.22,z,kare:[Math.floor(x),Math.floor(z)],g,flame,on:1,s:0.95}}

// Avlu eşyası: [kare x, y, duvar yönü dx, dy, tür]. Duvara yapışık durur (en çok 0,28 kare), yolu ve nöbetçi rotasını kapatmaz.
// tür: f fıçılar, s sandıklar, k karışık, o saman
const AVLU=[{mesale:[],esya:[]},
 {mesale:[[0,9,1,0],[24,9,-1,0]],esya:[[5,9,1,0,'k'],[19,8,-1,0,'f'],[8,1,0,-1,'s'],[1,5,-1,0,'f'],[1,8,-1,0,'o'],[12,13,0,1,'k'],[23,10,1,0,'s'],[16,8,1,0,'o'],[8,9,-1,0,'o'],[14,1,0,-1,'f']]},
 {mesale:[[0,11,1,0]],esya:[[10,10,0,-1,'k'],[14,10,0,-1,'o'],[19,10,0,-1,'f'],[1,5,-1,0,'s'],[11,5,-1,0,'f'],[14,4,0,-1,'s'],[1,12,-1,0,'k'],[23,11,1,0,'s'],[7,12,-1,0,'o'],[16,12,-1,0,'f'],[21,10,0,-1,'o']]}];
const ficiGeo=(()=>{const g=new THREE.LatheGeometry([[0,0],[0.1,0],[0.122,0.08],[0.13,0.16],[0.122,0.24],[0.1,0.32],[0.092,0.32],[0.09,0.3],[0,0.3]].map(p=>new THREE.Vector2(...p)),18),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i)*0.5,u.getX(i)*1.4);return g})();
const cemberGeo=()=>THREE.mergeGeometries([[0.05,0.119],[0.11,0.131],[0.21,0.131],[0.27,0.118]].map(([h,q])=>Cyl(q,q,0.018,18).translate(0,h,0)));
const kutuGeo=()=>Box(1,0.85,1).translate(0,0.425,0),koseGeo=()=>THREE.mergeGeometries([[-1,-1],[-1,1],[1,-1],[1,1]].map(([i,k])=>Box(0.09,0.88,0.09).translate(i*0.48,0.43,k*0.48)));
function avlu(add,f,straw){const F=[],K=[],B=[];for(const [x,y,a,b,t] of AVLU[lv].esya){f.position.set(x+0.5+a*0.5,0,y+0.5+b*0.5);f.rotation.y=Math.atan2(-a,-b); // +Z duvardan dışarı
    const fici=(X,s)=>add(F,X,0,0.135,0,noise(x,y,X*9)*6,0,s),kutu=(X,Y,s,ry)=>add(K,X,esya.kutu?Y*0.67:Y,0.135,0,ry,0,s);
    if(t==='f'){fici(-0.27,1);fici(0,0.88);fici(0.27,1)}if(t==='s'){add(B,0.32,0,0.2,0,x);add(B,-0.13,esya.kutu?0.142:0.213,0.13,0,y,0,0.8);kutu(-0.16,0,0.25,0.05);kutu(0.14,0,0.23,-0.08);kutu(-0.04,0.213,0.19,0.4)}if(t==='k'){fici(-0.24,1);kutu(0.05,0,0.24,0.06);kutu(0.05,0.204,0.16,0.5)}
    if(t==='o'||t==='k')for(let i=0;i<(t==='o'?150:60);i++){const q=Math.sqrt(noise(i,y,x+3)),w=noise(i,x,y)*3.14;add(straw,Math.cos(w)*q*0.34,0.006+(1-q)*0.13*noise(i,7),0.03+Math.sin(w)*q*0.24,noise(i,1)*0.5-0.25,noise(i,2)*3.14,noise(i,3)*0.4-0.2,0.6,0.6,0.35+noise(i,4)*0.4)}}
  if(esya.fici)esyaDiz('fici',F);else{scatter(ficiGeo.clone(),M.ahsap,F);scatter(cemberGeo(),M.steel,F,false)}
  if(esya.kutu)esyaDiz('kutu',K);else{scatter(kutuGeo(),M.ahsap,K);scatter(koseGeo(),M.steel,K,false)}
  esyaDiz('bakir',B)}

// ---------- süs: zincir, parmaklık, saman, mazgal (oynanışa karışmaz) ----------
function scatter(geo,m,list,shadow=true){if(!list.length)return;const im=new THREE.InstancedMesh(geo,m,list.length);list.forEach((x,i)=>im.setMatrixAt(i,x));im.castShadow=im.receiveShadow=shadow;im.frustumCulled=false;im.userData.ownGeo=true;world.add(im)}
function dekor(){const links=[],bars=[],holes=[],frames=[],straw=[],merlons=[],kirik=[],d=new THREE.Object3D(),f=new THREE.Object3D();f.add(d);
  const add=(list,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{d.position.set(x,y,z);d.rotation.set(rx,ry,rz);d.scale.set(sx,sy,sz);f.updateMatrixWorld(true);list.push(d.matrixWorld.clone())};
  map.forEach((r,y)=>r.forEach((c,x)=>{
    if(!isWall(x,y)){if(c!=='.'||lv===2&&y>12)return;const near=SIDES.find(([a,b])=>isWall(x+a,y+b));f.position.set(x+0.5,0,y+0.5);f.rotation.y=0; // saman yığını
      if(near&&noise(x,y,21)>(lv?0.94:0.84))for(let i=0;i<130;i++){const a=noise(i,x,y)*6.283,q=Math.sqrt(noise(i,y,x+3))*0.26;add(straw,near[0]*0.24+Math.cos(a)*q,0.006+(0.26-q)*0.25*noise(i,7),near[1]*0.24+Math.sin(a)*q,noise(i,1)*0.5-0.25,noise(i,2)*3.14,noise(i,3)*0.4-0.2,0.6,0.6,0.35+noise(i,4)*0.4)}return}
    let faces=0;for(const [a,b] of SIDES){if(tile(x+a,y+b)!=='.')continue;faces++;f.position.set(x+0.5+a*0.5,0,y+0.5+b*0.5);f.rotation.y=Math.atan2(a,b); // duvar yüzü: +Z dışarı
      if((b===1&&x%5===2)||panoVar(x,y,a,b)||Math.hypot(x+a-U(door.x),y+b-U(door.y))<2.5)continue;const n=noise(x+a*3,y+b*5,31);
      if(n>0.86&&!lv){for(const s of [-0.18,0.2])for(let i=0,L=9+noise(x,s*9,2)*9|0;i<L;i++)add(links,s*0.6,1.2-i*0.034,0.028,0,i%2?1.57:0,0,0.55,0.74,0.55)}
      else if(n<(lv?0.07:0.15)&&(lv||noise(x*3+a,y*2+b,61)<0.8)){const k=0.55,Y=0.85;add(holes,0,Y,0.004,0,0,0,k);for(let i=0;i<5;i++)add(bars,(-0.26+i*0.13)*k,Y,0.028,0,0,0,k,0.86*k,k);for(const h of [-0.23,0.23])add(bars,0,Y+h*k,0.03,0,0,1.5708,0.8*k,0.68*k,0.8*k);
        for(const s of [-1,1]){add(frames,0,Y+s*0.47*k,0.02,0,0,0,0.86*k,0.12*k,0.08);add(frames,s*0.38*k,Y,0.02,0,0,0,0.1*k,0.84*k,0.08)}}}
    if(lv&&(x+y)%2===0&&(faces||x===0||y===0||x===map[0].length-1||y===map.length-1)){f.position.set(x+0.5,0,y+0.5);f.rotation.y=0;const h=0.12+noise(x,y,71)*0.34;add(merlons,0,V.wallH+h/2,0,0,(noise(x,y,72)-0.5)*0.16,noise(x,y,73)>0.7?0.09:0,0.55,h,0.55)}
    // yıkık sur üstü: her yüzde boyu değişen, yer yer eksik taş sırası ve üstünde kırık parçalar
    if(lv)for(const [a,b] of SIDES){if(tile(x+a,y+b)!=='.')continue;f.position.set(x+0.5+a*0.5,V.wallH,y+0.5+b*0.5);f.rotation.y=Math.atan2(a,b);
      for(let i=0;i<4;i++){const n=noise(x*4+i+a,y*4+b,74);if(n<0.24)continue;const h=0.05+n*n*0.3;add(merlons,-0.375+i*0.25,h/2-0.02,-0.15,0,(n*7%1-0.5)*0.12,0,0.24,h+0.04,0.28);
        if(n>0.62)add(kirik,-0.375+i*0.25+(n*13%1-0.5)*0.1,h+0.025,-0.12-(n*17%1)*0.08,n*9,n*21,0,0.035+(n*31%1)*0.045)}}}));
  zindan(links,add,f);avlu(add,f,straw);panolariKur();
  scatter(new THREE.TorusGeometry(0.026,0.007,5,10),M.steel,links,false);scatter(Cyl(0.016,0.016,1,6),M.steel,bars,false);scatter(new THREE.PlaneGeometry(0.7,0.86),M.hole,holes,false);
  scatter(Box(1,1,1),M.rubble,frames,false);scatter(Box(0.009,0.007,0.26),M.straw,straw,false);scatter(Box(1,1,1),M.crackWall,merlons);scatter(new THREE.DodecahedronGeometry(1).scale(1,0.7,0.85),M.rubble,kirik,false)}
const panoVar=(x,y,a,b)=>[...TARIH.map(t=>t.yer),...SANCAK,...KALKAN].some(p=>p[0]===lv&&p[1]===x&&p[2]===y&&p[3]===a&&p[4]===b);
// Kemer ayakları, fıçı, sandık, moloz, büyük parmaklıklar, ateş kâseleri ve ay ışığı açıklıkları
const KASE=[[4.1,3.9],[13.5,9.2],[20.4,9.2],[3.6,12.9],[12.6,13]],ACIKLIK=[[3.4,2.2],[8.95,5.2],[14.4,1.95],[17.2,9.6],[3.8,9.9],[13,13],[21.6,12.8]];
function zindan(links,add,f){const G={kemer:[],ahsap:[],steel:[],hole:[],rubble:[]},ek=(m,g,x,y,z,rx=0,ry=0,rz=0,s=1)=>{g=g.index?g.toNonIndexed():g;g.scale(s,s,s);g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(1,1,1)));G[m].push(g)};
  const uzakta=(x,z,d)=>W.cracks.every(c=>Math.hypot(c.x+0.5-x,c.y+0.5-z)>d)&&Math.hypot(U(door.x)-x,U(door.y)-z)>d&&Math.hypot(U(P.x)-x,U(P.y)-z)>1&&jars.every(j=>Math.hypot(U(j.x)-x,U(j.y)-z)>0.8);
  if(!lv){ // duvardan duvara taş kemerler
    const kemer=(w,x,z,ry)=>{const a=w/2-0.1,h=0.74,o=new THREE.Shape(),k=Math.min(1,0.98/a);o.moveTo(-w/2,0);o.lineTo(-w/2,1.96);o.lineTo(w/2,1.96);o.lineTo(w/2,0);o.lineTo(a,0);o.lineTo(a,h);o.absellipse(0,h,a,a*k,0,Math.PI,false);o.lineTo(-a,0);
      const g=new THREE.ExtrudeGeometry(o,{depth:0.2,bevelEnabled:false,curveSegments:20}).translate(0,0,-0.1),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/TS,u.getY(i)/TS);ek('kemer',g,x,0,z,0,ry);
      for(const s of [-1,1])ek('kemer',Box(0.17,0.07,0.27),x+Math.cos(ry)*s*(w/2-0.08),0.75,z-Math.sin(ry)*s*(w/2-0.08),0,ry)};
    for(let x=5;x<map[0].length;x+=5)for(let y=1;y<map.length;y++)if(isWall(x,y-1)&&tile(x,y)==='.'){let w=0;while(tile(x,y+w)==='.')w++;if(isWall(x,y+w)&&w<=6&&![[x,y-1,0,1],[x,y+w,0,-1]].some(p=>panoVar(...p)))kemer(w,x+0.5,y+w/2,Math.PI/2)}
    for(const y of [2,6])if(isWall(7,y)&&isWall(10,y))kemer(2,9,y+0.5,0)
    for(const [x,z] of KASE)W.torches.push(kase(x,z,links,(X,Y,Z,a,b,c)=>{f.position.set(0,0,0);f.rotation.y=0;const d=new THREE.Matrix4().compose(new THREE.Vector3(X,Y,Z),new THREE.Quaternion().setFromEuler(new THREE.Euler(a,b,c,'YXZ')),new THREE.Vector3(0.6,0.85,0.6));links.push(d)}));
    for(const [x,z] of ACIKLIK){W.isik.push([x,z]);const y=W.tavan(x,z),m=new THREE.Mesh(huzmeGeo,huzmeMat);m.position.set(x-0.25,y,z-0.2);m.rotation.set(0.12,0,0.16);m.userData.noGlow=true;m.renderOrder=3;world.add(m);
      part(world,Box(0.34,0.012,0.34),M.gok,x-0.25,y-0.02,z-0.2).castShadow=false;for(let i=0;i<4;i++){ek('steel',Box(0.012,0.012,0.36),x-0.25-0.12+i*0.08,y-0.035,z-0.2);ek('steel',Box(0.36,0.012,0.012),x-0.25,y-0.035,z-0.2-0.12+i*0.08)}
      for(const [a,b,c,d] of [[0,-0.19,0.44,0.06],[0,0.19,0.44,0.06],[-0.19,0,0.06,0.44],[0.19,0,0.06,0.44]])ek('kemer',Box(c,0.05,d),x-0.25+a,y-0.03,z-0.2+b)}}
  const hF=[],hK=[],hB=[];
  map.forEach((r,y)=>r.forEach((c,x)=>{if(tile(x,y)!=='.')return;const n=noise(x,y,51),sx=isWall(x-1,y)?-1:isWall(x+1,y)?1:0,sz=isWall(x,y-1)?-1:isWall(x,y+1)?1:0,X=x+0.5,Z=y+0.5;
    if(sx&&sz&&n>0.25&&uzakta(X,Z,1.6)){ // köşeler yol dışında: eşya buraya
      const fici=(a,b,s=1)=>{if(esya.fici)return hF.push(yer(a,0,b,n*6,s));const g=new THREE.LatheGeometry([[0,0],[0.1,0],[0.122,0.08],[0.13,0.16],[0.122,0.24],[0.1,0.32],[0.092,0.32],[0.09,0.3],[0,0.3]].map(p=>new THREE.Vector2(...p)),20),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i)*0.5,u.getX(i)*1.4);ek('ahsap',g,a,0,b,0,n*6,0,s);for(const [h,q] of [[0.05,0.116],[0.11,0.128],[0.21,0.128],[0.27,0.115]])ek('steel',Cyl(q+0.003,q+0.003,0.018,24),a,h*s,b,0,0,0,s)};
      const kutu=(a,b,h,s,ry)=>{if(esya.kutu)return hK.push(yer(a,h*0.67,b,ry,s));ek('ahsap',Box(s,s*0.85,s),a,h+s*0.425,b,0,ry);for(const [i,k] of [[-1,-1],[-1,1],[1,-1],[1,1]])ek('steel',Box(0.022,s*0.88,0.022).translate(i*s*0.5,0,k*s*0.5),a,h+s*0.425,b,0,ry)};
      const a=X+sx*0.35,b=Z+sz*0.35;if(n>0.62){fici(a,b);if(n>0.8)fici(a,b-sz*0.27,0.9);else kutu(a-sx*0.27,b+sz*0.03,0,0.2,n)}else{kutu(a,b,0,0.25,0.1);kutu(a+0.01,b,0.215,0.17,0.6);if(n<0.45)fici(a-sx*0.27,b+sz*0.02,0.8);else hB.push(yer(a-sx*0.25,0,b+sz*0.03,n*9))}}
    else if((sx||sz)&&noise(x,y,52)>0.55)for(let i=0;i<9;i++){const q=0.018+noise(i,x,y)*0.045*(i<3?1.5:1);ek('rubble',new THREE.DodecahedronGeometry(1).scale(1,0.7,0.85),X+sx*(0.42-noise(i,y,1)*0.25)+(noise(i,x,2)-0.5)*(sx?0.15:0.8),q*0.4,Z+sz*(0.42-noise(i,y,3)*0.25)+(noise(i,x,4)-0.5)*(sz?0.15:0.8),noise(i,1)*3,noise(i,2)*3,0,q)}}));
  esyaDiz('fici',hF);esyaDiz('kutu',hK);esyaDiz('bakir',hB);
  if(!lv)map.forEach((r,y)=>r.forEach((c,x)=>{if(!isWall(x,y))return;for(const [a,b] of SIDES){if(tile(x+a,y+b)!=='.'||panoVar(x,y,a,b)||(b===1&&x%5===2)||(b&&x%5===0)||noise(x*3+a,y*2+b,61)<0.8||!uzakta(x+0.5+a*0.5,y+0.5+b*0.5,1.4))continue; // hücre parmaklığı
    const ry=Math.atan2(a,b),X=x+0.5+a*0.5,Z=y+0.5+b*0.5,g=new THREE.Group();g.position.set(X+a*0.03,0,Z+b*0.03);g.rotation.y=ry;world.add(g);parmaklik(g,0.27,0.55,6,7);const s=new THREE.Shape();s.moveTo(-0.28,0);s.lineTo(-0.28,0.55);s.absarc(0,0.55,0.28,Math.PI,0,true);s.lineTo(0.28,0);
    ek('hole',new THREE.ShapeGeometry(s),X+a*0.006,0,Z+b*0.006,0,ry);ek('kemer',kemerHalka(0.28,0.55,0.09,0.09),X+a*0.01,0,Z+b*0.01,0,ry)}}));
  for(const k in G)if(G[k].length){const o=new THREE.Mesh(THREE.mergeGeometries(G[k].map(g=>{for(const n of Object.keys(g.attributes))if(!['position','normal','uv'].includes(n))g.deleteAttribute(n);return g})),M[k]);o.castShadow=o.receiveShadow=true;o.userData.ownGeo=true;world.add(o)}}
const huzmeGeo=(()=>{const g=THREE.mergeGeometries([1,0.8,0.6,0.4].map(q=>new THREE.CylinderGeometry(0.17*q,0.42*q,1.95,24,8,true).translate(0,-0.975,0))),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const k=Math.pow(Math.max(0,1+p.getY(i)/1.95),1.3);c.push(k,k,k)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g})();
const huzmeMat=new THREE.MeshBasicMaterial({color:'#6f93e6',vertexColors:true,transparent:true,opacity:0.036,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
// Sancaklar ve taş kabartmalar
const panoMat={};
function panolariKur(){const yerlestir=([l,x,y,a,b],w,h,m,cy,d,geo)=>{if(l!==lv||!isWall(x,y)||tile(x+a,y+b)!=='.')return null;const g=new THREE.Group();g.position.set(x+0.5+a*(0.5+d),cy,y+0.5+b*(0.5+d));g.rotation.y=Math.atan2(a,b);part(g,geo,m);world.add(g);return g};
  if(!panoMat.sancak){const t=new THREE.CanvasTexture(TARIH_CIZ.sancak());t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;panoMat.sancak=mat('#ffffff',{map:t,alphaTest:0.5,side:THREE.DoubleSide,roughness:0.9});
    const g=panoMat.bez=new THREE.PlaneGeometry(0.62,0.97,14,18),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,0.012+Math.sin(p.getX(i)*17)*0.011*(0.6-p.getY(i))+Math.sin(p.getY(i)*7)*0.006);g.computeVertexNormals()}
  for(const s of SANCAK){const g=yerlestir(s,0.62,0.97,panoMat.sancak,0.8,0.035,panoMat.bez);if(g){part(g,Cyl(0.012,0.012,0.72,8),M.darkWood,0,0.49,0.012,0,0,Math.PI/2);for(const q of [-1,1])part(g,Ball(0.02),M.sash,q*0.37,0.49,0.012)}}
  for(const t of TARIH){if(!panoMat[t.ad]){const [c,d]=TARIH_CIZ.kabartma(t),k=new THREE.CanvasTexture(c);k.colorSpace=THREE.SRGBColorSpace;k.anisotropy=8;panoMat[t.ad]=mat('#ffffff',{map:k,bumpMap:new THREE.CanvasTexture(d),bumpScale:4,roughness:0.95})}
    const g=yerlestir(t.yer,0.6,0.75,panoMat[t.ad],0.62,0.032,new THREE.PlaneGeometry(0.6,0.75));if(g){part(g,Box(0.66,0.81,0.05),M.rubble,0,0,-0.027);W.panolar.push({t,x:g.position.x,z:g.position.z})}}}
// Havada süzülen toz: hep oyuncunun çevresinde.
const DUST=170,dustPos=new Float32Array(DUST*3).map((_,i)=>noise(i,8)*(i%3===1?2.6:7));
const dust=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:'#ffcf98',size:0.011,transparent:true,opacity:0.4,blending:THREE.AdditiveBlending,depthWrite:false,
  map:(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),q=x.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c)})()}));
dust.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(DUST*3),3));dust.frustumCulled=false;dust.userData.noGlow=true;scene.add(dust);
function updateDust(){const a=dust.geometry.attributes.position,c=camera.position,wrap=(v,o,s)=>o+((v-o)%s+s*1.5)%s-s/2;
  for(let i=0;i<DUST;i++){const j=i*3;a.setXYZ(i,wrap(dustPos[j]+Math.sin(clock*0.2+i)*0.4+clock*0.03,c.x,7),(dustPos[j+1]+Math.sin(clock*0.15+i*2)*0.15+clock*0.015*(i%3-1)+260)%2.6,wrap(dustPos[j+2]+Math.cos(clock*0.17+i)*0.4,c.z,7))}a.needsUpdate=true}

// ---------- nöbetçi feneri: gerçek ışık + havada görünen hüzme (kuralın kullandığı yön ve açı) ----------
const beamGeo=(()=>{const g=new THREE.ConeGeometry(Math.tan(CFG.fov*0.8),1,28,6,true).translate(0,-0.5,0).rotateX(-Math.PI/2),p=g.attributes.position,c=[]; // ucu fenerde, +Z'ye açılır
  for(let i=0;i<p.count;i++){const k=Math.pow(Math.max(0,1-p.getZ(i)),1.6);c.push(k,k,k)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g})();
function beam(){const m=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  m.userData.noGlow=true;m.userData.ownMat=true;m.frustumCulled=false;world.add(m);return m}
function updateLamps(){const order=guards.map((gd,i)=>[dist(gd,P),gd,W.guards[i]]).sort((a,b)=>a[0]-b[0]);
  lamps.forEach((l,i)=>{const o=order[i];l.intensity=0;if(!o)return;const gd=o[1],c=Math.cos(gd.dir),s=Math.sin(gd.dir),x=U(gd.x)+c*0.23+s*0.123,z=U(gd.y)+s*0.23-c*0.123,hot=gd.alert>0;
    l.position.set(x,0.34,z);l.target.position.set(x+c*3,0.2,z+s*3);l.color.set(hot?'#ff4a2a':'#ffb35c');l.intensity=V.lamp*(hot?1.3:1)*(0.95+0.05*Math.sin(clock*17+i));
    const b=o[2].beam;let d=0;while(d<CFG.view&&!solid(gd.x+c*d,gd.y+s*d))d+=4;const L=Math.max(0.4,U(d)-0.2);b.position.set(x,0.34,z);b.rotation.set(0.04,Math.PI/2-gd.dir,0,'YXZ');b.scale.set(L,L*0.45,L);b.material.color.copy(l.color)})}

// ---------- süt izleri ----------
const puddleGeo=new THREE.CircleGeometry(U(8),28).rotateX(-Math.PI/2),printGeo=new THREE.CircleGeometry(U(4),14).rotateX(-Math.PI/2);
function updateTrail(){const live=new Set(trail);
  for(const [t,m] of W.trail)if(!live.has(t)){world.remove(m);m.material.dispose();W.trail.delete(t)}
  for(const t of trail){let m=W.trail.get(t);
    if(!m){m=new THREE.Mesh(t.puddle?puddleGeo:printGeo,M.milk.clone());m.material.transparent=true;m.position.set(U(t.x),0.02,U(t.y));m.userData.glow=true;m.receiveShadow=true;world.add(m);W.trail.set(t,m);
      if(t.puddle){kam.pour=1;W.kiz.agiz.getWorldPosition(v1);v1.x=U(P.x)+Math.cos(look.yaw)*0.2-Math.sin(look.yaw)*0.07;v1.z=U(P.y)+Math.sin(look.yaw)*0.2+Math.cos(look.yaw)*0.07;v1.y=0.45;const y=t.seep?0.5:0.02;for(let i=0;i<22;i++){const T1=0.28+i*0.014,b=bit(M.milk,v1.x,v1.y,v1.z,0.009+noise(i,4)*0.009);
        b.wait=i*0.016;b.v.set((U(t.x)-v1.x)/T1+noise(i,1)*0.3-0.15,(y-v1.y)/T1+4.5*T1,(U(t.y)-v1.z)/T1+noise(i,3)*0.3-0.15)}}}
    if(t.seep)m.scale.set(1.45,1,1.45);
    m.material.opacity=Math.max(0,Math.min(1,t.life/3))}}

// ---------- kız ve omuz kamerası ----------
const clamp=THREE.MathUtils.clamp,v1=new THREE.Vector3(),v2=new THREE.Vector3();
const kam={d:V.uzak,pour:0,alcak:0};
const bos=(x,z)=>free(x*T,z*T,2.6); // kamera noktası duvara en az bu kadar uzak
function updateGirl(dt){const s=W.girlPos,b=W.kiz,dx=P.x-s.x,dy=P.y-s.y,d=Math.hypot(dx,dy),walk=d>0.03&&d<20;s.x=P.x;s.y=P.y;
  const low=keys.ShiftLeft||keys.ShiftRight;kam.pour=Math.max(0,kam.pour-dt*1.1);
  if(kam.pour>0.1)b.rotation.y=turn(b.rotation.y,Math.PI/2-look.yaw,1-Math.exp(-16*dt));else if(walk)b.rotation.y=turn(b.rotation.y,Math.atan2(dx,dy),1-Math.exp(-9*dt));
  at(b,P);b.rotation.x=0;b.position.y=0;b.poz(0,false);b.canlandir(dt,walk?(low?0.5:1):0,walk?U(d)/V.boy*0.72:0,kam.pour>0.35?1:0);
  window.ANIM.update(dt,b,{moving:walk,quiet:low,pouring:kam.pour>0.35,intro:state==='story'});
  kam.alcak+=((low&&walk?1:0)-kam.alcak)*Math.min(1,dt*6);b.scale.set(V.boy,V.boy*(1-kam.alcak*0.09),V.boy);W.golge.position.set(U(P.x),0,U(P.y))}
function updateCam(dt){const c=Math.cos(look.yaw),s=Math.sin(look.yaw),x0=U(P.x),z0=U(P.y),y0=V.goz-kam.alcak*0.06,cp=Math.cos(look.pitch),sp=Math.sin(look.pitch);
  let o=0;while(o<V.omuz&&bos(x0-s*(o+0.02),z0+c*(o+0.02)))o+=0.02; // omuz payı duvara dayanmasın
  const px=x0-s*o,pz=z0+c*o;let d=0;while(d<V.uzak&&bos(px-c*cp*(d+0.02),pz-s*cp*(d+0.02))&&y0-sp*(d+0.02)>0.1&&y0-sp*(d+0.02)<W.tavan(px-c*cp*d,pz-s*cp*d)-0.1)d+=0.02;
  kam.d=d<kam.d?d:kam.d+(d-kam.d)*Math.min(1,dt*4);kam.o=kam.o===undefined||o<kam.o?o:kam.o+(o-kam.o)*Math.min(1,dt*4);const q=shake>0?0.02:0;
  camera.position.set(x0-s*kam.o-c*cp*kam.d+(Math.random()-0.5)*q,y0-sp*kam.d+(Math.random()-0.5)*q,z0+c*kam.o-s*cp*kam.d);
  camera.rotation.set(look.pitch,-look.yaw-Math.PI/2,0,'YXZ');W.kiz.visible=kam.d>0.34;camera.updateMatrixWorld()}
function updateWalls(dt){W.cracks=W.cracks.filter(c=>{if(map[c.y][c.x]==='C')return true;
    if(!c.open){c.open=true;for(let i=0;i<40;i++)bit(M.rubble,c.x+noise(i,1),0.1+noise(i,2)*1.2,c.y+noise(i,3),0.02+noise(i,4)*0.06);for(let i=0;i<30;i++)bit(M.milk,c.x+noise(i,5),0.2+noise(i,7)*1,c.y+noise(i,6),0.014)}
    c.h-=dt*1.7;c.g.position.y=-(1-c.h)*V.wallH;c.g.rotation.z=(1-c.h)*0.06;if(c.h>0)return true;world.remove(c.g);return false})}

// ---------- her kare ----------
const turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
let beatT=0;
function updateActors(dt){
  const sizinti=trail.find(m=>m.seep);sutIsigi.intensity=sizinti?0.8+5*Math.max(0,sizinti.life-CFG.seepLife+2)/2:0;
  if(sizinti)sutIsigi.position.set(U(sizinti.x),0.7,U(sizinti.y));
  guards.forEach((gd,i)=>{const w=W.guards[i],b=w.body,d=w.x===undefined?0:Math.hypot(gd.x-w.x,gd.y-w.y);w.x=gd.x;w.y=gd.y;w.step+=d*0.36;
    at(b,gd).rotation.y=turn(b.rotation.y,Math.PI/2-gd.dir,1-Math.exp(-14*dt));b.position.y=Math.abs(Math.sin(w.step))*0.01;if(b.legs){b.legs[0].rotation.x=Math.sin(w.step)*0.5;b.legs[1].rotation.x=-Math.sin(w.step)*0.5}});
  updateLamps();
  const danger=Math.max(0,...guards.map(gd=>gd.alert/CFG.detect),gerilim>0?0.3+0.5*Math.min(1,gerilim/8):0);beatT-=dt; // kalp atışı
  if(state==='play'&&danger>0.02&&beatT<=0){beatT=0.75-0.4*danger;beep(58,0.13,'sine',0.35);setTimeout(()=>beep(48,0.16,'sine',0.28),130)}
  updateYon(dt);W.key.visible=!hasKey;W.key.rotation.y=clock*1.2;W.key.position.y=0.34+Math.sin(clock*2)*0.02;
  W.hinge.scale.y+=((hasKey?0.12:1)-W.hinge.scale.y)*(1-Math.exp(-2.5*dt));W.hinge.position.y=1.12*(1-W.hinge.scale.y);if(W.cikisIsik&&hasKey)W.cikisIsik.material.color.set('#ffcf7a').multiplyScalar(0.85+0.15*Math.sin(clock*3));if(W.cart)updateCart()}
// Meşale ışığı yürüme uzaklığına göre açılır: duvarın arkasındaki oda ışık sızdırmaz.
function walkMap(){const f=(P.x/T|0)+','+(P.y/T|0)+W.cracks.length;if(f===W.from)return;W.from=f;const d=W.dist={},q=[[P.x/T|0,P.y/T|0]];d[q[0]]=0;
  while(q.length){const c=q.shift();if(d[c]>13)continue;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[c[0]+a,c[1]+b];if(!(n in d)&&tile(...n)==='.'){d[n]=d[c]+1;q.push(n)}}}}
function updateTorches(dt){walkMap();
  for(const t of W.torches){const f=t.f=Math.sin(clock*11+t.x*2)*0.5+Math.sin(clock*23+t.z*3)*0.5;t.flame.scale.set((0.27-f*0.02)*t.s,(0.55+f*0.07)*t.s,1);t.d=W.dist[t.kare]??99}
  const near=[...W.torches].sort((a,b)=>a.d-b.d),cutD=Math.min(11,(near[V.torchLights]||{d:11}).d);
  for(const t of W.torches){const want=near.indexOf(t)<V.torchLights?clamp((cutD-t.d)/2.5+0.25,0,1)*(t.d<=11?1:0):0;t.on+=(want-t.on)*Math.min(1,dt*3)}
  setLights(near.slice(0,V.torchLights).map(t=>[t.x+t.f*0.02,t.y,t.z,V.torch*(cart?1.6:1)*(1+t.f*0.13)*t.on]));
  const sh=[...W.isik].sort((a,b)=>Math.hypot(a[0]-U(P.x),a[1]-U(P.y))-Math.hypot(b[0]-U(P.x),b[1]-U(P.y)));
  huzme.forEach((l,i)=>{const a=sh[i];l.intensity=0;if(!a)return;const u=Math.hypot(a[0]-U(P.x),a[1]-U(P.y));l.intensity=16*clamp((8-u)/3,0,1);l.position.set(a[0]-0.3,1.9,a[1]-0.25);l.target.position.set(a[0]+0.25,0,a[1]+0.2)});
  lantern.position.set(U(P.x)-Math.cos(look.yaw)*0.75-Math.sin(look.yaw)*0.45,1.0,U(P.y)-Math.sin(look.yaw)*0.75+Math.cos(look.yaw)*0.45)}
let quality=1,slow=0,frames=0;
function resize(ms){if(ms){slow+=ms;if(++frames===90){if(slow/90>20&&quality>0.6)quality-=0.12;slow=frames=0}} // kare hızı düşerse çözünürlüğü azalt
  const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio,V.maxPixel)*quality;
  if(Math.abs(renderer.getPixelRatio()-r)>0.001||canvas.width!==Math.floor(w*r)||canvas.height!==Math.floor(h*r)){renderer.setPixelRatio(r);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    final.setPixelRatio(r);final.setSize(w,h);glow.setPixelRatio(r*0.5);glow.setSize(w,h)}}
const lens=v=>{if(camera.fov!==v){camera.fov=v;camera.updateProjectionMatrix()}};

// ---------- ekranın ortası → oyun noktası ----------
const ray=new THREE.Raycaster(),mid0=new THREE.Vector2();
window.pick3d=()=>{if(state!=='play'||!W)return null;ray.setFromCamera(mid0,camera);
  const hit=ray.intersectObjects([W.walls,W.floor,...W.cracks.map(c=>c.g)],true)[0];if(!hit)return null;
  const c=W.cracks.find(c=>c.g===hit.object.parent||c.g===hit.object.parent.parent),p=hit.point,n=hit.face.normal;
  if(c)return {x:clamp(p.x,c.x+0.03,c.x+0.97)*T,y:clamp(p.z,c.y+0.03,c.y+0.97)*T};
  const o=hit.object===W.walls?0.03:0;return {x:(p.x-n.x*o)*T,y:(p.z-n.z*o)*T}};
// Bakılan nesnenin kutusu: [başlık, eylem]
function lookingAt(){const dir=camera.getWorldDirection(v2),o=camera.position,best=[1e9,null];
  const test=(x,y,z,r,far,t)=>{v1.set(x-o.x,y-o.y,z-o.z);const a=v1.dot(dir),d=Math.sqrt(Math.max(0,v1.lengthSq()-a*a));if(a>0&&d<r&&a<far&&a<best[0]&&sees(P,{x:(x+(U(P.x)-x)*0.12)*T,y:Math.min(z+(U(P.y)-z)*0.12,13.7)*T})){best[0]=a;best[1]=t}};
  for(const j of jars)test(U(j.x),0.22,U(j.y),0.3,4,['Süt küpü',milk>=CFG.maxMilk?'Tulum dolu':dist(P,j)<CFG.use?'Doldur [E]':'Yaklaş']);
  if(!hasKey)test(U(key.x),0.42,U(key.y),0.35,5,['Anahtar',dist(P,key)<CFG.use?'Bilmeceyi çöz [E]':'Yaklaş']);
  if(!cart)test(U(door.x),0.6,U(door.y)+0.4,0.7,5,['Kapı',hasKey?'İçine yürü':'Kilitli: önce anahtarı bul']);
  else test(U(door.x),0.5,U(door.y)+1.2,0.9,7,['At arabalı 5 numara',cart.wait>0?Math.ceil(cart.wait)+' sn sonra gelir':'Binmek için yaklaş']);
  for(const p of W.panolar)if(Math.hypot(p.x-U(P.x),p.z-U(P.y))<2.4)test(p.x,0.62,p.z,0.42,4,[p.t.yil?p.t.yil+' · '+p.t.ad:p.t.ad,p.t.bilgi]);
  const m=pick3d();if(m&&tile(m.x/T,m.y/T)==='C'&&dist(P,m)<130)return ['Çatlak duvar',!milk?'Süt gerek: küpten doldur':dist(P,m)<=CFG.reach?'Süt dök [Sol tık]':'Yaklaş'];
  return best[1]}

// ---------- yazılar (saydam 2D katman, art.js'teki göstergeyle aynı) ----------
function edge(rgb,a){const v=g.createRadialGradient(400,240,190,400,240,480);v.addColorStop(0,`rgba(${rgb},0)`);v.addColorStop(1,`rgba(${rgb},${a})`);g.fillStyle=v;g.fillRect(0,0,800,480)}
function drawHud(){if(state==='won')return drawEnd();if(state==='play')odul();
  if(state==='play'){edge('0,0,0',0.45);
    if(inShadow(P)){edge('40,60,150',0.55);text('Gölgedesin: görünmezsin',400,54,14,'#a9b8ff')}
    if(gerilim>0)edge('200,30,20',Math.min(1,gerilim/4)*(0.26+0.1*Math.sin(clock*7))); // süt izi telaşı
    for(const gd of guards)if(gd.alert>0){const k=Math.min(1,gd.alert/CFG.detect),a=Math.atan2(gd.y-P.y,gd.x-P.x)-look.yaw-Math.PI/2; // nöbetçinin yönü: yukarı = ön
      edge('200,30,20',(0.3+0.5*k)*(0.75+0.25*Math.sin(clock*14)));g.strokeStyle='#ff5a3c';g.lineWidth=5+6*k;g.beginPath();g.arc(400,240,96,a-0.32,a+0.32);g.stroke();
      const x=400+Math.cos(a)*118,y=240+Math.sin(a)*118;g.fillStyle='#ff5a3c';g.beginPath();for(const [d,r] of [[0,14],[2.3,10],[-2.3,10]])g.lineTo(x+Math.cos(a+d)*r,y+Math.sin(a+d)*r);g.fill();g.lineWidth=1}
    circle(400,240,3.4,'rgba(0,0,0,.5)');circle(400,240,2,COL.milk);
    const o=lookingAt();if(o){g.font='bold 17px Georgia,serif';const w=Math.max(g.measureText(o[0]).width,g.measureText(o[1]).width)+44;
      g.fillStyle='rgba(8,10,25,.85)';g.fillRect(400-w/2,378,w,54);g.strokeStyle=COL.torch;g.strokeRect(400-w/2,378,w,54);text(o[0],400,399,17);text(o[1],400,421,15,COL.torch)}
    if(cart)text(cart.wait>0?'5 numara: '+Math.ceil(cart.wait)+' sn · Büyük kapıda bekle':'5 numara geldi! Büyük kapıya koş!',400,72,17,COL.torch);
    if(!locked()&&!lockFail)text('Fareyi kilitlemek için tıkla',400,210,16,COL.torch)}
  const kutu=(x,y,w,h)=>{g.beginPath();g.roundRect(x,y,w,h,7);g.fillStyle='rgba(12,11,14,.74)';g.fill();g.strokeStyle='rgba(200,165,100,.45)';g.lineWidth=1;g.stroke()};
  kutu(12,10,232,44);text(LEVELS[lv].name,24,27,12,'#cdbf9f','left');text('Süt',24,46,14,COL.milk,'left');for(let i=0;i<CFG.maxMilk;i++){circle(60+i*17,41,6,i<milk?COL.milk:'rgba(244,241,228,.18)')}
  text('Anahtar '+(hasKey?1:0)+'/1',130,46,14,COL.torch,'left');
  if(state==='play'&&W.rotaYon){const a=Math.atan2(W.rotaYon[1]-U(P.y),W.rotaYon[0]-U(P.x))-look.yaw-Math.PI/2,ad=!hasKey?'Anahtar':lv<2?'Çıkış kapısı':'5 numara'; // rota göstergesi: ok yukarı = ön
    kutu(305,10,190,28);g.save();g.translate(323,24);g.rotate(a+Math.PI/2);g.fillStyle=COL.torch;g.beginPath();g.moveTo(0,-9);g.lineTo(6.5,7);g.lineTo(0,3.5);g.lineTo(-6.5,7);g.fill();g.restore();text(ad+' · '+Math.round(W.rotaUzun*2.6)+' m',410,29,14,COL.torch)}
  const s=Math.ceil(timeLeft),acil=s<60;kutu(628,10,160,44);text('Kaçış için kalan süre',748,26,11,'#cdbf9f','right');text(String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0'),748,47,20,acil?'#ff6a4a':COL.milk,'right');
  g.strokeStyle='#d8b36a';g.fillStyle='#e8cf94';g.lineWidth=1.6;g.beginPath();g.moveTo(758,18);g.lineTo(776,18);g.moveTo(758,46);g.lineTo(776,46);g.moveTo(760,19);g.quadraticCurveTo(761,28,767,32);g.quadraticCurveTo(761,36,760,45);g.moveTo(774,19);g.quadraticCurveTo(773,28,767,32);g.quadraticCurveTo(773,36,774,45);g.stroke();
  {const k=timeLeft/CFG.time;g.beginPath();g.moveTo(767,31);g.lineTo(767-5*k,31-8*k);g.lineTo(767+5*k,31-8*k);g.fill();g.beginPath();g.moveTo(761,45);g.lineTo(773,45);g.lineTo(767,45-9*(1-k)-1);g.fill()} // kum saati
  if(msgT>0&&state==='play'){g.fillStyle='rgba(8,10,25,.85)';g.fillRect(90,448,620,28);text(msg,400,467,14)}
  drawEnd()}

// ---------- parlama: yalnızca süt, anahtar ve meşale ----------
// Sahne bir kez de "parlayanlar dışında her şey siyah" çizilir; bloom yalnızca o görüntüden alınır.
const target=()=>new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4});
const glow=new EffectComposer(renderer,target());glow.renderToScreen=false;
const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),V.bloom,0.5,0);glow.addPass(new RenderPass(scene,camera));glow.addPass(bloom);
const final=new EffectComposer(renderer,target());final.addPass(new RenderPass(scene,camera));
const mix=new ShaderPass(new THREE.ShaderMaterial({uniforms:{base:{value:null},glow:{value:null}},
  vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D base,glow;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(base,u).rgb+texture2D(glow,u).rgb*.55,1.);}'}),'base');
final.addPass(mix);final.addPass(new OutputPass());
const black=new THREE.MeshBasicMaterial({color:0,fog:false}),glows=glowExtra;[M.milk,M.catlak,M.gold,M.flame,okMat].forEach(m=>glows.add(m));
function render(){const undo=[],bg=scene.background;
  scene.traverseVisible(o=>{if(!o.material)return;
    if(o.userData.noGlow)undo.push(o);
    else if(!glows.has(o.material)&&!o.userData.glow){const m=o.material;o.material=black;undo.push(()=>o.material=m)}});
  const off=undo.filter(o=>o.isObject3D);off.forEach(o=>o.visible=false);
  scene.background=null;glow.render();scene.background=bg;for(const f of undo)f.isObject3D?f.visible=true:f();
  mix.uniforms.glow.value=glow.readBuffer.texture;final.render()}

// ---------- hikâye sahneleri ----------
const castle=new THREE.Group(),stop=new THREE.Group();scene.add(castle,stop);
function tiled(m,x,y){const c=m.clone();c.vertexColors=false;for(const k of ['map','normalMap','roughnessMap']){const t=c[k]=m[k].clone();if(!m[k].image)t.version=0;m[k].userData.kopya.push(t);t.repeat.set(x,y)}return c}
{ // Süt Kalesi: menü ve kaçış
  const wall=tiled(M.wall,8,1.1),tower=tiled(M.wall,3,1.5);
  part(castle,new THREE.PlaneGeometry(60,40),tiled(M.floor,26,17),0,0,0,-Math.PI/2).material.color.set('#8d8894');
  part(castle,Box(16,2.2,0.8),wall,0,1.1,-3);for(let x=-7.8;x<8;x+=0.8)part(castle,Box(0.42,0.4,0.8),M.stoneDark,x,2.4,-3);
  for(const x of [-5.2,0,5.2]){part(castle,Cyl(0.95,1.05,3,16),tower,x,1.5,-3);for(let i=0;i<8;i++)part(castle,Box(0.36,0.36,0.3),M.stoneDark,x+Math.cos(i*0.785)*0.8,3.15,-3+Math.sin(i*0.785)*0.8)}
  castle.crack=new THREE.Group();castle.add(castle.crack); // süt sızan çatlak
  for(const z of [[[-2.95,2.05],[-2.7,1.75],[-2.8,1.5],[-2.45,1.2],[-2.6,0.85],[-2.35,0.5],[-2.45,0]],[[-2.8,1.5],[-3.1,1.3],[-3.05,1.05]],[[-2.45,1.2],[-2.1,1.05],[-1.95,0.8]],[[-2.6,0.85],[-2.9,0.6]]])for(let i=1;i<z.length;i++){const [a,b]=[z[i-1],z[i]];part(castle.crack,Box(Math.hypot(b[0]-a[0],b[1]-a[1])+0.05,0.045,0.05),M.catlak,(a[0]+b[0])/2,(a[1]+b[1])/2,-2.59,0,0,Math.atan2(b[1]-a[1],b[0]-a[0]))}
  part(castle,new THREE.CircleGeometry(0.4,24),M.catlak,-2.4,0.02,-2.1,-Math.PI/2);
  castle.fl=[-3.7,-1.4,1.5,3.8].map(x=>{part(castle,Cyl(0.05,0.03,0.4,8),M.darkWood,x,1.2,-2.5,0.35);const f=part(castle,Ball(0.11),M.flame,x,1.5,-2.42);f.castShadow=false;return f});
  castle.mn=shapes.minaret();castle.mn.position.set(-7,0,-5.5);castle.mn.scale.setScalar(1.5);castle.add(castle.mn);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:COL.milk}));disc.position.set(9,9.5,-22);castle.add(disc);
  castle.girl=buildGirl('harput');castle.cart=buildCart();castle.add(castle.girl,castle.cart)}
{ // Durak: uyuyakalma ve uyanış
  part(stop,new THREE.PlaneGeometry(60,4),tiled(M.floor,24,1.6),0,0,-0.5,-Math.PI/2).material.color.set('#9a97ac');
  part(stop,new THREE.PlaneGeometry(60,4),M.road,0,-0.06,3.4,-Math.PI/2);part(stop,Box(60,0.12,0.12),M.stoneDark,0,-0.02,1.5);for(let x=-14;x<15;x+=2)part(stop,Box(1,0.01,0.1),M.white,x,-0.045,3.2);
  part(stop,Box(4,0.1,1.5),M.glass,0,2.25,-0.7);part(stop,Box(4,1.7,0.06),M.glass,0,1.3,-1.4);for(const x of [-1.95,1.95])for(const z of [-1.4,0])part(stop,Cyl(0.04,0.04,2.25,8),M.iron,x,1.12,z);
  part(stop,Box(2.6,0.08,0.45),M.wood,0,0.42,-0.95);for(const x of [-1.1,1.1])part(stop,Box(0.08,0.4,0.4),M.iron,x,0.2,-0.95);
  put(stop,sign('5  GECİKTİ',1.3,0.36,'#0c0c12',COL.torch,38),-1.1,1.85,-1.34);
  const p=stopSign();p.position.set(2.7,0,0.4);p.scale.setScalar(1.35);stop.add(p);
  for(let i=0;i<9;i++){const h=2+noise(i,3)*3,x=-13+i*3.3;part(stop,Box(2.4,h,1),M.leaf,x,h/2,-8);
    for(let k=0;k<6;k++)if(noise(i,k)>0.55)put(stop,new THREE.Mesh(new THREE.PlaneGeometry(0.22,0.3),new THREE.MeshBasicMaterial({color:'#8f6a35'})),x-0.7+(k%3)*0.7,h-0.6-(k>2?0.8:0),-7.48)}
  stop.girl=buildGirl('okul');stop.bus=buildBus();stop.add(stop.girl,stop.bus)}
{const pos=[];for(let i=0;i<260;i++)pos.push(noise(i,1)*70-35,4+noise(i,2)*22,-24-noise(i,3)*4);
  const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pos,3)),m=new THREE.PointsMaterial({color:COL.milk,size:0.09});
  for(const s of [castle,stop]){const p=new THREE.Points(geo,m);p.userData.noGlow=true;s.add(p)}}
const aim=(x,y,z,tx,ty,tz)=>{camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld()};
function drawCastle(){const won=state==='won',c=castle.cart,b=castle.girl,x=won?-3+winT*1.5:1.9;mood(won?0.75:0,0,0,-4,12,9);
  setLights(castle.fl.map((f,i)=>{const k=Math.sin(clock*11+i*2)*0.5+Math.sin(clock*23+i)*0.5;f.scale.set(1,1.5+k*0.25,1);return [f.position.x,1.6,-2,6*(1+k*0.12)]}));
  lantern.position.set(won?x+0.5:-0.5,1.1,3.9);c.position.set(x,won?Math.abs(Math.sin(winT*9))*0.02:0,won?1.2:0.9);c.rotation.y=won?0:0.12;rollCart(c,won?winT*1.5:0);pose(b,0,won);
  if(won){b.position.set(x-0.02,0.08+c.position.y,1.25);b.rotation.set(0,1.45,0);b.scale.setScalar(0.62)}else{b.position.set(-0.75,Math.abs(Math.sin(clock*1.6))*0.015,2.3);b.rotation.set(0,0.3+Math.sin(clock*0.7)*0.15,0);b.scale.setScalar(0.72);b.canlandir(0.016)}
  if(won)aim(x*0.8,1.9,7,x*0.8,1.1,0);else aim(Math.sin(clock*0.2)*0.25,1.7,7.6,0,0.85,0)}
function drawStop(){const won=state==='won',t=won?winT:storyT,b=stop.girl,up=won?ramp(t,WIN.bus,WIN.bus+1):0;mood(won?0.9:0,0,0,6,12,9);
  setLights([[-1,2,-0.5,5,'#ffd9a0'],[2.7,2.6,1,4,'#ffd9a0'],[1,2,-0.5,3,'#ffd9a0']]);lantern.position.set(0,1.3,0.8);
  const sleepy=won?1-ramp(t,WIN.stop+0.5,WIN.stop+1.4):t<STORY.nod?0:Math.max(ramp(t,STORY.nod,STORY.shut-1)*0.8,0)+0.2*Math.abs(Math.sin(t*2));
  pose(b,Math.min(1,sleepy),up<0.5);b.position.set(0.2+up*0.5,up<0.5?-0.2:0,-0.95+up*1.55);if(up>0){b.canlandir(0.016,up<1?1:0,up<1?0.02:0);pose(b,Math.min(1,sleepy),up<0.5)}b.rotation.set(0,up*-0.9,0);b.scale.setScalar(0.7);
  stop.bus.visible=won;stop.bus.position.set(-11+ramp(t,WIN.bus,WIN.text)*8.2,-0.05,2.9);
  if(won)aim(0,2,8.6,-0.6,1.15,0);else{const k=ramp(t,0,STORY.shut);aim(0.4-k*0.2,1.5,6-k*2.8,0.1,1.05-k*0.05,-0.9)}}
// Zindanda uyanış, kızın gözünden: yerde sırtüstü tavana bakar, başını çevirir, doğrulup oturur, ayağa kalkar.
// Göz kırptığı an (STORY.gec) kamera omzunun arkasına geçer.
function wakeUp(){const t=storyT-STORY.wake,ilk=storyT<STORY.gec;W.kiz.visible=!ilk;canvas.style.filter=t<2.2?`blur(${(5*(1-ramp(t,0.3,2.2))).toFixed(1)}px)`:'';if(!ilk)return;
  const otur=ramp(t,1.9,2.9),kalk=ramp(t,3.5,4.4),bak=Math.sin(ramp(t,0.9,1.9)*Math.PI),cevre=Math.sin(ramp(t,2.7,3.7)*Math.PI),zor=Math.sin(otur*Math.PI),nefes=Math.sin(t*2.4)*0.006;
  camera.position.set(U(P.x)-Math.cos(look.yaw)*0.3*(1-otur),0.09+0.2*otur+(V.goz-0.29)*kalk-0.03*Math.sin(kalk*Math.PI*2)+nefes,U(P.y)-Math.sin(look.yaw)*0.3*(1-otur));
  camera.rotation.set(1.15*(1-otur)-0.3*zor-0.22*Math.sin(kalk*Math.PI)+nefes,-look.yaw-Math.PI/2+0.45*bak*(1-otur)-0.4*cevre,0.32*(1-otur)+0.1*zor-0.05*Math.sin(kalk*Math.PI*2),'YXZ');camera.updateMatrixWorld()}

window.drawScene=()=>{}; // menü/final arka planını artık 3D sahne çiziyor
// ---------- gece göğü (2. ve 3. bölüm) ----------
const outdoors=new THREE.Group();scene.add(outdoors);let frame=0;
const dome=new THREE.Mesh(new THREE.SphereGeometry(55,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,vertexColors:true,depthWrite:false}));
{const p=dome.geometry.attributes.position,c=[];for(let i=0;i<p.count;i++){const h=Math.max(0,p.getY(i)/55),k=0.25+0.75*Math.pow(1-h,2.5);c.push(k,k,k)}dome.geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}
const moonDisc=new THREE.Mesh(new THREE.CircleGeometry(2,40),new THREE.MeshBasicMaterial({color:COL.milk,fog:false}));
const starPos=[];for(let i=0;i<500;i++){const a=noise(i,1)*6.283,h=0.12+noise(i,2)*1.3;starPos.push(Math.cos(a)*Math.cos(h)*50,Math.sin(h)*50,Math.sin(a)*Math.cos(h)*50)}
const stars=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(starPos,3)),new THREE.PointsMaterial({color:COL.milk,size:0.2,fog:false,transparent:true}));
outdoors.add(dome,stars,moonDisc);for(const o of [dome,stars,moonDisc]){o.userData.noGlow=true;o.frustumCulled=false}
const ufuk=new THREE.Mesh(new THREE.SphereGeometry(54,40,20),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,vertexColors:true,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending}));
{const p=ufuk.geometry.attributes.position,c=[],a=new THREE.Color(COL.torch);for(let i=0;i<p.count;i++){const h=Math.abs(p.getY(i))/54,k=Math.pow(Math.max(0,1-h*2.1),2.4)*(0.45+0.55*Math.max(0,p.getX(i)/54))*0.75;c.push(a.r*k,a.g*k,a.b*k)}ufuk.geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));ufuk.userData.noGlow=true;ufuk.frustumCulled=false;ufuk.renderOrder=-1;outdoors.add(ufuk)}
const skyN=new THREE.Color('#22305f'),skyD=new THREE.Color('#c8785a');
function updateSky(dawn){outdoors.position.set(U(P.x),0,U(P.y));ufuk.visible=lv===2;ufuk.material.opacity=0.35+0.65*dawn;dome.material.color.lerpColors(skyN,skyD,dawn*(lv===2?0.22:0.8));scene.fog.color.lerpColors(skyN,skyD,dawn*(lv===2?0.35:0.7)).multiplyScalar(0.35);stars.material.opacity=1-dawn*0.45;
  moonDisc.position.copy(moon.position).sub(moon.target.position).normalize().multiplyScalar(45);moonDisc.lookAt(outdoors.position)}

let lastT=0;
window.draw=()=>{const now=performance.now(),dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  if(ruyada()){g.clearRect(0,0,800,480);drawIntro();return} // video oynarken 3D çizilmez
  resize(state==='play'?dt*1000:0);
  castle.visible=state==='menu'||(state==='won'&&winT<WIN.stop);stop.visible=(state==='story'&&storyT<STORY.wake)||(state==='won'&&winT>=WIN.stop);world.visible=!castle.visible&&!stop.visible;
  dust.visible=world.visible;if(!world.visible){lens(38);sky.color.set('#8c9ad6');sky.groundColor.set('#1c1826');outdoors.visible=false;lamps.forEach(l=>l.intensity=0);huzme.forEach(l=>l.intensity=0);lantern.intensity=1.6;moon.shadow.needsUpdate=true;castle.visible?drawCastle():drawStop()}
  else{if(builtMap!==map)build();lens(V.fov);lantern.intensity=0.8;const dawn=lv===2?0.25+0.75*(1-timeLeft/CFG.time):0;
    if(lv===0){mood(0,12,7,-9,18,-7,0.15,0.1);scene.fog.color.set('#0d0b10');scene.background.set('#050406');moon.intensity=0;sky.color.set('#b59a7c');sky.groundColor.set('#4a3828');sky.intensity=1.5}
    else{sky.color.set(lv===1?'#b3a08c':'#8c9ad6');sky.groundColor.set(lv===1?'#3d2c1e':'#2a2430');mood(dawn,12.5,7.5,lv===1?-12:-9,16,lv===1?6.5:-7,1,0.028);moon.shadow.needsUpdate=(frame=(frame+1)%3)===0}
    outdoors.visible=lv>0;if(lv)updateSky(dawn);
    updateWalls(dt);updateActors(dt);updateTrail();updateBits(dt);updateGirl(dt);updateCam(dt);updateTorches(dt);updateDust();if(state==='story')wakeUp();else canvas.style.filter=''}
  render();g.clearRect(0,0,800,480);if(!drawIntro())drawHud()};
loadModels();
window.ANIM.load(1.7*V.boy,world).catch(e=>console.warn('animasyon yüklenemedi:',e));
})();
