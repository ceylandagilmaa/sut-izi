// A: oyun dünyasının 3D çizimi (Three.js). Kurallar game.js'te; burası yalnızca onun verisini çizer.
// Ölçek: 1 birim = 1 kare (T piksel). Oyundaki x → x, oyundaki y → z.
(()=>{
const {GLTFLoader,cloneModel,EffectComposer,RenderPass,UnrealBloomPass,ShaderPass,OutputPass}=THREE;

// ---------- ayarlar ----------
const V={wallH:2.7,eye:1.15,crouch:0.95,fov:70,   // duvar boyu, göz yüksekliği (kare), görüş açısı
  bob:0.022,exposure:1.3,moon:1.1,ambient:0.5,torch:9,torchLights:5,lamp:26,bloom:0.4,
  maxPixel:1.5};                               // Retina'da en çok bu kadar; yavaşlarsa kendiliğinden düşer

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
const lamps=[0,1,2].map(i=>{const l=new THREE.SpotLight('#ffb35c',0,6.5,CFG.fov,0.3,1.1);if(!i){l.castShadow=true;l.shadow.mapSize.set(512,512);l.shadow.camera.near=0.1;l.shadow.bias=-0.002;l.shadow.normalBias=0.02}
  scene.add(l,l.target);return l});
// Oyuncuya en yakın meşaleleri aydınlatan sabit sayıda ışık (sayı değişirse gölgelendirici yeniden derlenir).
const torchPool=Array.from({length:V.torchLights},()=>{const l=new THREE.PointLight('#ff8a2b',0,5.5,1.6);scene.add(l);return l});
const lantern=new THREE.PointLight('#ffd9b0',1.6,4.5,1.4);scene.add(lantern); // oyuncunun çevresi hep seçilsin

function setLights(list){torchPool.forEach((l,i)=>{const a=list[i];l.intensity=a?a[3]:0;if(a){l.position.set(a[0],a[1],a[2]);l.color.set(a[4]||'#ff8a2b')}})}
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
const M={wall:stone('wall',{color:'#c9c4c0'}),floor:stone('floor',{color:'#d8d0c8',roughness:0.5,normalScale:new THREE.Vector2(1.3,1.3)}), // zemin ıslak: düşük pürüz
  crackWall:mat('#ffffff'),straw:mat('#b08a42',{roughness:1}),hole:new THREE.MeshBasicMaterial({color:'#020204'}),steel:mat('#4c4a50',{metalness:0.7,roughness:0.5}),
  rubble:mat('#8d8279',{roughness:1}),milk:mat('#d9d3c2',{emissive:COL.milk,emissiveIntensity:0.12,roughness:0.35}),
  gold:mat(COL.torch,{emissive:COL.torch,emissiveIntensity:0.3,metalness:0.5,roughness:0.4}),
  flame:new THREE.MeshBasicMaterial({color:'#ff6a12'}),
  wood:mat('#6b4322'),darkWood:mat('#4a2f16'),clay:mat('#9a5c2c'),iron:mat('#9a9aa6',{metalness:0.6,roughness:0.45}),
  dress:mat('#2f8f83'),white:mat(COL.milk),sash:mat(COL.torch),skin:mat('#f2c9a0'),hair:mat('#4a2414'),
  bag:mat('#d98a24'),horse:mat('#5a3420'),mane:mat('#1c100a'),canvas:mat('#d8cdb0'),glass:mat('#26345e',{roughness:0.65}),
  outside:new THREE.MeshBasicMaterial({color:'#0e1630'}),road:mat('#24242e'),pave:mat('#5c5b68'),bus:mat('#e6e2d4'),leaf:mat('#1b2440'),ribbon:mat(COL.guard),guard:mat(COL.guard),dark:mat('#221a22'),stoneDark:mat('#77747f')};

Object.assign(M.crackWall,{map:M.wall.map,normalMap:M.wall.normalMap,roughnessMap:M.wall.roughnessMap,color:new THREE.Color('#fff4e2')});

// ---------- basit şekiller ----------
function part(parent,geo,material,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,material);
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
const Box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Ball=r=>new THREE.SphereGeometry(r,20,14),
  Cyl=(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,n);
const shapes={
  minaret(){const m=new THREE.Group(),t=new THREE.Group();part(m,Box(0.9,0.9,0.9),M.stoneDark,0,0.45,0);t.position.y=0.8;t.rotation.z=-0.13;m.add(t); // eğri gövde
    part(t,Cyl(0.27,0.33,2.4,12),M.stoneDark,0,1.2,0);for(const y of [0.5,1.1,1.7])part(t,Cyl(0.325,0.335,0.07,12),M.clay,0,y,0);
    part(t,Cyl(0.45,0.3,0.2,12),M.stoneDark,0,2.45,0);part(t,Cyl(0.2,0.2,0.55,12),M.stoneDark,0,2.8,0);part(t,new THREE.ConeGeometry(0.26,0.65,12),M.dark,0,3.4,0);return m},
  key(){const k=new THREE.Group();part(k,new THREE.TorusGeometry(0.13,0.045,10,24),M.gold,0,0.62,0);
    part(k,Box(0.07,0.36,0.07),M.gold,0,0.32,0);part(k,Box(0.13,0.06,0.06),M.gold,0.08,0.17,0);part(k,Box(0.1,0.06,0.06),M.gold,0.07,0.28,0);return k},
  jar(){const j=new THREE.Group(),p=[[0.14,0],[0.27,0.12],[0.31,0.28],[0.25,0.44],[0.17,0.52],[0.21,0.6],[0.17,0.58]].map(a=>new THREE.Vector2(...a));
    part(j,new THREE.LatheGeometry(p,24),M.clay);return j},
  arch(){const a=new THREE.Group();for(const s of [-1,1])part(a,Box(0.2,1,0.3),M.stoneDark,s*0.5,0.5,0);
    part(a,new THREE.TorusGeometry(0.5,0.12,8,20,Math.PI),M.stoneDark,0,1,0);return a},
  door(){const d=new THREE.Group();part(d,Box(0.8,1.1,0.1),M.wood,0,0.55,0);part(d,Cyl(0.4,0.4,0.1,24),M.wood,0,1.08,0,Math.PI/2);
    for(const y of [0.3,0.8])part(d,Box(0.82,0.07,0.13),M.iron,0,y,0);part(d,Ball(0.05),M.iron,0.28,0.58,0.08);return d},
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
// Kız öğrenci: örgülü saç, kurdele, yeşil önlük, beyaz yaka, sırt çantası, belinde süt tulumu.
function buildGirl(){const b=new THREE.Group();b.rotation.order='YXZ';
  b.feet=[-1,1].map(s=>part(b,Box(0.11,0.1,0.18),M.hair,s*0.09,0.05,0.03));
  b.legs=new THREE.Group();b.add(b.legs);for(const s of [-1,1]){part(b.legs,Box(0.1,0.1,0.3),M.white,s*0.09,0.16,0.3);part(b.legs,Box(0.1,0.26,0.1),M.white,s*0.09,0.02,0.44);part(b.legs,Box(0.11,0.08,0.18),M.hair,s*0.09,-0.13,0.48)}
  part(b,Cyl(0.12,0.28,0.46),M.dress,0,0.32,0);part(b,Cyl(0.275,0.29,0.05),M.white,0,0.12,0);part(b,Cyl(0.17,0.18,0.05),M.sash,0,0.4,0);
  part(b,Cyl(0.11,0.15,0.05),M.white,0,0.54,0);
  for(const s of [-1,1]){part(b,Cyl(0.035,0.04,0.28,8),M.dress,s*0.17,0.4,0.05,-0.35,0,s*0.35);part(b,Ball(0.04),M.skin,s*0.21,0.27,0.1);part(b,Box(0.035,0.24,0.02),M.bag,s*0.08,0.43,0.145,-0.3)}
  part(b,Box(0.3,0.32,0.15),M.bag,0,0.4,-0.21);part(b,Box(0.2,0.13,0.05),M.wood,0,0.34,-0.3);
  const h=b.head=new THREE.Group();h.position.y=0.56;b.add(h);
  part(h,Ball(0.18),M.skin,0,0.14,0.02);part(h,Ball(0.205),M.hair,0,0.18,-0.04);
  b.eyes=[-1,1].map(s=>part(h,Ball(0.026),M.dark,s*0.07,0.12,0.19));
  b.braid=new THREE.Group();b.braid.position.set(0.13,0.08,-0.16);h.add(b.braid);
  for(let i=0;i<4;i++)part(b.braid,Ball(0.075-i*0.009),M.hair,0,-i*0.09,-0.02);part(b.braid,Box(0.15,0.06,0.06),M.ribbon,0,-0.34,-0.02);
  part(b,Ball(0.11),M.clay,0.26,0.32,0.05);part(b,Cyl(0.035,0.035,0.08),M.white,0.26,0.45,0.05);return b}
// sleepy: 0 uyanık, 1 uyuyor (baş öne düşer, gözler kapanır)
function pose(b,sleepy,sit=false){b.head.rotation.x=sleepy*0.55;b.head.rotation.z=sleepy*0.2;for(const e of b.eyes)e.scale.y=1-sleepy*0.85;
  b.legs.visible=sit;for(const f of b.feet)f.visible=!sit}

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
  put(c,sign('5 NUMARA',0.8,0.24,'#4a2414',COL.milk,36),-0.35,0.56,0.435);put(c,sign('5 NUMARA',0.8,0.24,'#4a2414',COL.milk,36),-0.35,0.56,-0.435,0,Math.PI);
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

// Bölüm 2: minarenin gölgesi saklanma yeridir; öbür gölgelerden ayrılsın diye koyu ve çerçeveli.
function hideZone(){for(const s of LEVELS[lv].shadows){const pts=s.map(p=>mid(...p)),sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(U(p.x),-U(p.y))));
    const o={transparent:true,depthWrite:false};
    const f=new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({...o,color:'#02030a',opacity:0.8}));f.position.y=0.012;
    const e=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(U(p.x),0.016,U(p.y)))),new THREE.LineBasicMaterial({...o,color:'#8fa4ff',opacity:0.7}));
    for(const m of [f,e]){m.userData.own=m.userData.noGlow=true;world.add(m)}}
  const mn=make('minaret');mn.position.set(0.6,0,12.6);mn.scale.setScalar(2.7);mn.traverse(o=>{o.castShadow=false});world.add(mn)}
// Bölüm 3: araba surun dışındaki yoldan gelir, gelince kapı açılır ve içeri girer.
function updateCart(){const c=W.cart,on=!!cart;c.visible=on;const up=on&&cart.wait<=0?1:0;W.bars.scale.y+=((up?0.06:1)-W.bars.scale.y)*0.03;W.bars.position.y=2.3*(1-W.bars.scale.y);if(!on)return;
  const dx=U(door.x);if(cart.wait>0){W.in=0;const x=dx+1+cart.wait*0.9;W.cartX=W.cartX===undefined?x:W.cartX+(Math.min(W.cartX,x)-W.cartX)*0.1;
    c.position.set(W.cartX,0,18);c.rotation.y=Math.PI;rollCart(c,W.cartX)}
  else{W.in=Math.min(1,W.in+0.012);const k=W.in*W.in*(3-2*W.in);c.position.set(W.cartX+(dx-W.cartX)*Math.min(1,k*2),0,18-k*2.6);c.rotation.y=Math.PI-Math.PI/2*Math.min(1,k*2);rollCart(c,k*4)}}
function gate(){const g=new THREE.Group();g.position.set(21.5,0,14.5);world.add(g);const m=tiled(M.wall,0.4,1.2);
  for(const s of [-1,1])part(g,Box(0.5,V.wallH,1),m,s*1.25,V.wallH/2,0);part(g,Box(2,0.45,1),m,0,V.wallH-0.22,0);
  W.bars=new THREE.Group();g.add(W.bars);for(let i=0;i<8;i++)part(W.bars,Cyl(0.025,0.025,2.3,8),M.steel,-0.88+i*0.25,1.15,0);for(const y of [0.5,1.2,1.9])part(W.bars,Box(2,0.05,0.04),M.steel,0,y,0);
  put(g,sign('5',0.5,0.5,'#4a2414',COL.torch,190),0,2.45,-0.52,0,Math.PI);
  part(world,new THREE.PlaneGeometry(70,24),tiled(M.floor,30,10),12,-0.02,26.9,-Math.PI/2).material.color.set('#6d6458')}
// Kırılan taş ve süt damlaları (yalnızca görüntü).
const bitGeo=new THREE.DodecahedronGeometry(0.6),dropGeo=new THREE.SphereGeometry(0.5,8,6);
function bit(m,x,y,z,s){const o=new THREE.Mesh(m===M.milk?dropGeo:bitGeo,m);o.scale.set(s,s*(m===M.milk?1:0.75),s);o.position.set(x,y,z);o.v=new THREE.Vector3((x%1-0.5)*2.5,1.5+(x*7%1)*1.5,(z%1-0.5)*2.5);o.castShadow=true;o.life=1.4;world.add(o);W.bits.push(o);return o}
function updateBits(dt){W.bits=W.bits.filter(o=>{if(o.wait>0){o.wait-=dt;o.visible=o.wait<=0;return true}o.life-=dt;if(o.life<=0){world.remove(o);return false}
  o.v.y-=9*dt;o.position.addScaledVector(o.v,dt);if(o.position.y<o.scale.x/2){o.position.y=o.scale.x/2;o.v.set(0,0,0)}else o.rotation.x+=dt*6;return true})}

// ---------- models/*.glb : dosya varsa basit şeklin yerine geçer ----------
const HEIGHT={minaret:4.4,key:0.75,jar:0.6,arch:1.6,door:1.35,guard:1.55},models={};
function fit(obj,sx,sy=sx,sz=sx){const g=new THREE.Group();obj.scale.set(obj.scale.x*sx,obj.scale.y*sy,obj.scale.z*sz);
  const b=new THREE.Box3().setFromObject(obj),c=b.getCenter(new THREE.Vector3());
  obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b.min.y;g.add(obj);return g}
async function loadModels(){if(location.protocol==='file:')return; // tarayıcı çift tıklanan sayfaya .glb okutmaz
  const loader=new GLTFLoader();
  await Promise.all(['wall',...Object.keys(HEIGHT)].map(async name=>{const url=`models/${name}.glb`;
    try{if(!(await fetch(url,{method:'HEAD'})).ok)return;
      const obj=(await loader.loadAsync(url)).scene,s=new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
      models[name]=name==='wall'?fit(obj,1/s.x,V.wallH/s.y,1/s.z):fit(obj,HEIGHT[name]/s.y);
      models[name].traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
      if(name==='key')models.key.traverse(o=>{if(o.isMesh)o.userData.glow=true})}
    catch(e){console.warn(url+' açılamadı, basit şekil kullanılıyor',e)}}));
  builtMap=null}
const glowExtra=new Set();
const make=name=>models[name]?cloneModel(models[name]):shapes[name]();

// ---------- bölümü kur ----------
let builtMap=null,W=null;
const at=(o,p)=>{o.position.set(U(p.x),o.position.y,U(p.y));return o};
// Yalnızca görünen yüzler tek parça ağa yazılır; doku dünya koordinatından gelir, köşe kararması köşe renginde.
function mesher(){const P0=[],N=[],T0=[],C=[],I=[];return {
  quad(p,u,v,n,uv,shade){const b=P0.length/3;[[0,0],[1,0],[1,1],[0,1]].forEach(([a,c])=>{const q=p.map((k,i)=>k+u[i]*a+v[i]*c);P0.push(...q);N.push(...n);T0.push(...uv(q));const s=shade(q);C.push(s,s,s)});I.push(b,b+1,b+2,b,b+2,b+3)},
  mesh(m){const g=new THREE.BufferGeometry();for(const [k,a,n] of [['position',P0,3],['normal',N,3],['uv',T0,2],['color',C,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));g.setIndex(I);
    const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.userData.ownGeo=true;world.add(o);return o}}}
const TS=2.3; // bir doku tekrarı kaç kare
const SIDES=[[0,1,x=>x,y=>y+1,[1,0,0]],[0,-1,x=>x+1,y=>y,[-1,0,0]],[1,0,x=>x+1,y=>y+1,[0,0,-1]],[-1,0,x=>x,y=>y,[0,0,1]]];
const isWall=(x,y)=>tile(x,y)==='#'&&!inGate(x,y);
const inGate=(x,y)=>lv===2&&y===14&&x>=20&&x<=22; // 3. bölümün büyük kapısı (yalnızca görüntüde açık)
function build(){
  if(W)W.girlMats.forEach(m=>m.dispose());
  world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.own||o.userData.ownGeo)o.geometry.dispose();if(o.userData.own||o.userData.ownMat)o.material.dispose()});world.clear();
  W={cracks:[],torches:[],jars:[],guards:[],girlMats:[],bits:[],trail:new Map(),dist:{},from:''};builtMap=map;eyeY=V.eye;hands.pour=0;
  const roof=lv===0,H=V.wallH,walls=mesher(),floor=mesher(),ceil=mesher();
  const corner=(x,z)=>{let d=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=Math.floor(x)+a,Y=Math.floor(z)+b;if(isWall(X,Y))d=Math.min(d,Math.hypot(Math.max(X-x,0,x-X-1),Math.max(Y-z,0,z-Y-1)))}return 0.35+0.65*Math.min(1,d/0.45)};
  const cuts=[0,0.25,0.5,0.75];
  for(let y=0;y<map.length+(lv===2?1:0);y++)for(let x=0;x<map[0].length;x++){
    if(isWall(x,y)&&y<map.length)for(const [dx,dy,fx,fy,u] of SIDES){if(y+dy<0||y+dy>=map.length||x+dx<0||x+dx>=map[0].length){if(roof)continue}else if(isWall(x+dx,y+dy))continue;
        for(const [lo,hi] of [[0,0.45],[0.45,H-0.5],[H-0.5,H]])walls.quad([fx(x),lo,fy(y)],u,[0,hi-lo,0],[dx,0,dy],q=>[(q[0]+q[2])/TS,q[1]/TS],q=>q[1]<0.01?0.35:q[1]>H-0.01?(roof?0.4:0.9):1)}
    else if(y<map.length)for(const a of cuts)for(const b of cuts){
        floor.quad([x+a,0,y+b+0.25],[0.25,0,0],[0,0,-0.25],[0,1,0],q=>[q[0]/TS,-q[2]/TS],q=>corner(q[0],q[2]));
        if(roof)ceil.quad([x+a,H,y+b],[0.25,0,0],[0,0,0.25],[0,-1,0],q=>[q[0]/TS,q[2]/TS],q=>corner(q[0],q[2])*0.8)}}
  W.walls=walls.mesh(M.wall);W.floor=floor.mesh(M.floor);if(roof)ceil.mesh(M.wall);
  if(models.wall){W.walls.visible=false;useWallModel()}
  map.forEach((r,y)=>r.forEach((c,x)=>{if(c==='C')W.cracks.push(crack(x,y));if(c==='#'&&tile(x,y+1)==='.'&&x%5===2)W.torches.push(torch(x,y))}));
  for(const j of jars){const o=at(make('jar'),j);o.scale.setScalar(1.3);part(o,Cyl(0.17,0.17,0.03),M.milk,0,0.57,0);world.add(o)}
  W.key=at(make('key'),key);W.key.scale.setScalar(0.62);world.add(W.key);
  W.door=new THREE.Group();W.door.position.set(U(door.x),0,13.93);W.door.rotation.y=Math.PI;W.door.scale.setScalar(1.45);
  if(lv<2){W.door.add(make('arch'));W.hinge=new THREE.Group();W.hinge.position.x=-0.4;const leaf=make('door');leaf.position.x=0.4;W.hinge.add(leaf);W.door.add(W.hinge);
    part(W.door,new THREE.PlaneGeometry(0.82,1.42),M.outside,0,0.71,-0.03).castShadow=false}
  else{W.hinge=new THREE.Group();gate()}
  world.add(W.door);
  for(const gd of guards){const body=make('guard');body.scale.setScalar(models.guard?1:1.02);world.add(body);W.guards.push({body,beam:beam(),step:0})}
  if(lv===1)hideZone();if(lv===2){W.cart=buildCart();W.cart.scale.setScalar(1.35);world.add(W.cart)}
  dekor();
  W.girlPos={x:P.x,y:P.y,step:0};moon.shadow.needsUpdate=true}
function useWallModel(){const cells=[];map.forEach((r,y)=>r.forEach((c,x)=>{if(isWall(x,y))cells.push([x,y])}));models.wall.updateMatrixWorld(true);
  models.wall.traverse(o=>{if(!o.isMesh)return;const im=new THREE.InstancedMesh(o.geometry,o.material,cells.length),m=new THREE.Matrix4();im.castShadow=im.receiveShadow=true;im.frustumCulled=false;
    cells.forEach(([x,y],i)=>im.setMatrixAt(i,m.makeTranslation(x+0.5,0,y+0.5).multiply(o.matrixWorld)));world.add(im)})}
const crackGeo=Box(1,V.wallH,1).translate(0,V.wallH/2,0);
{const p=crackGeo.attributes.position,u=crackGeo.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/TS,p.getY(i)/TS)}
const ZIG=[[[-0.12,2.45],[0.14,2.1],[-0.1,1.75],[0.12,1.35],[-0.16,0.95],[0.06,0.5],[-0.04,0]],[[0.14,2.1],[0.38,1.85]],[[-0.1,1.75],[-0.36,1.5],[-0.3,1.2]],[[0.12,1.35],[0.4,1.05],[0.34,0.75]],[[-0.16,0.95],[-0.42,0.6]]];
function crack(x,y){const g=new THREE.Group();g.position.set(x+0.5,0,y+0.5);part(g,crackGeo,M.crackWall);
  for(const [dx,dy] of SIDES){if(tile(x+dx,y+dy)!=='.')continue;const f=new THREE.Group();f.rotation.y=Math.atan2(dx,dy);g.add(f);
    for(const [n,q] of ZIG.entries()){const z=[q[0]];for(let i=1;i<q.length;i++)for(let k=1;k<=4;k++)z.push([q[i-1][0]+(q[i][0]-q[i-1][0])*k/4+(k<4?noise(i,k,n)*0.09-0.045:0),q[i-1][1]+(q[i][1]-q[i-1][1])*k/4+(k<4?noise(k,i,n)*0.07-0.035:0)]);
     for(let i=1;i<z.length;i++){const [a,b]=[z[i-1],z[i]];part(f,Box(Math.hypot(b[0]-a[0],b[1]-a[1])+0.006,(n?0.008:0.015)+noise(i,n)*0.01,0.012),M.milk,(a[0]+b[0])/2,(a[1]+b[1])/2,0.5,0,0,Math.atan2(b[1]-a[1],b[0]-a[0])).castShadow=false}}
    part(f,new THREE.CircleGeometry(0.2,20),M.milk,-0.04,0.012,0.58,-Math.PI/2).castShadow=false}
  world.add(g);return {x,y,h:1,g}}
const flameTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');x.translate(32,88);x.scale(1,2.1);
  const q=x.createRadialGradient(0,0,1,0,0,30);q.addColorStop(0,'#fff2c0');q.addColorStop(0.25,'#ffb040');q.addColorStop(0.6,'rgba(255,90,10,.55)');q.addColorStop(1,'rgba(255,50,0,0)');
  x.fillStyle=q;x.beginPath();x.moveTo(0,-41);x.quadraticCurveTo(30,-8,20,10);x.quadraticCurveTo(0,24,-20,10);x.quadraticCurveTo(-30,-8,0,-41);x.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const fire=new THREE.SpriteMaterial({map:flameTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});glowExtra.add(fire);
function torch(x,y){const g=new THREE.Group();g.position.set(x+0.5,1.55,y+1);
  part(g,Cyl(0.045,0.028,0.5,10),M.darkWood,0,-0.05,0.13,0.35);part(g,Cyl(0.065,0.05,0.09,10),M.steel,0,0.17,0.21,0.35);part(g,Box(0.12,0.2,0.03),M.steel,0,-0.12,0.015);part(g,new THREE.TorusGeometry(0.05,0.012,6,12),M.steel,0,-0.1,0.1,Math.PI/2);
  const flame=new THREE.Sprite(fire);flame.center.set(0.5,0.25);flame.position.set(0,0.22,0.23);g.add(flame);world.add(g);return {x,y,g,flame,on:1}}

// ---------- süs: zincir, parmaklık, saman, mazgal (oynanışa karışmaz) ----------
function scatter(geo,m,list,shadow=true){if(!list.length)return;const im=new THREE.InstancedMesh(geo,m,list.length);list.forEach((x,i)=>im.setMatrixAt(i,x));im.castShadow=im.receiveShadow=shadow;im.frustumCulled=false;im.userData.ownGeo=true;world.add(im)}
function dekor(){const links=[],bars=[],holes=[],frames=[],straw=[],merlons=[],d=new THREE.Object3D(),f=new THREE.Object3D();f.add(d);
  const add=(list,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{d.position.set(x,y,z);d.rotation.set(rx,ry,rz);d.scale.set(sx,sy,sz);f.updateMatrixWorld(true);list.push(d.matrixWorld.clone())};
  map.forEach((r,y)=>r.forEach((c,x)=>{
    if(!isWall(x,y)){if(c!=='.'||lv===2&&y>12)return;const near=SIDES.find(([a,b])=>isWall(x+a,y+b));f.position.set(x+0.5,0,y+0.5);f.rotation.y=0; // saman yığını
      if(near&&noise(x,y,21)>(lv?0.94:0.84))for(let i=0;i<130;i++){const a=noise(i,x,y)*6.283,q=Math.sqrt(noise(i,y,x+3))*0.42;add(straw,near[0]*0.2+Math.cos(a)*q,0.012+(0.42-q)*0.3*noise(i,7),near[1]*0.2+Math.sin(a)*q,noise(i,1)*0.5-0.25,noise(i,2)*3.14,noise(i,3)*0.4-0.2,1,1,0.6+noise(i,4)*0.8)}return}
    let faces=0;for(const [a,b] of SIDES){if(tile(x+a,y+b)!=='.')continue;faces++;f.position.set(x+0.5+a*0.5,0,y+0.5+b*0.5);f.rotation.y=Math.atan2(a,b); // duvar yüzü: +Z dışarı
      if((b===1&&x%5===2)||Math.hypot(x+a-U(door.x),y+b-U(door.y))<2.5)continue;const n=noise(x+a*3,y+b*5,31);
      if(n>0.86&&!lv){for(const s of [-0.18,0.2])for(let i=0,L=9+noise(x,s*9,2)*9|0;i<L;i++)add(links,s,2.2-i*0.062,0.05,0,i%2?1.57:0,0,1,1.35,1)}
      else if(n<(lv?0.07:0.15)){add(holes,0,1.55,0.004);for(let i=0;i<5;i++)add(bars,-0.26+i*0.13,1.55,0.045,0,0,0,1,0.86,1);for(const h of [1.32,1.78])add(bars,0,h,0.05,0,0,1.5708,0.8,0.68,0.8);
        for(const s of [-1,1]){add(frames,0,1.55+s*0.47,0.03,0,0,0,0.86,0.12,0.14);add(frames,s*0.38,1.55,0.03,0,0,0,0.1,0.84,0.14)}}}
    if(lv&&(x+y)%2===0&&(faces||x===0||y===0||x===map[0].length-1||y===map.length-1)){f.position.set(x+0.5,0,y+0.5);f.rotation.y=0;add(merlons,0,V.wallH+0.22,0,0,0,0,0.62,0.44,0.62)}}));
  scatter(new THREE.TorusGeometry(0.026,0.007,5,10),M.steel,links,false);scatter(Cyl(0.016,0.016,1,6),M.steel,bars,false);scatter(new THREE.PlaneGeometry(0.7,0.86),M.hole,holes,false);
  scatter(Box(1,1,1),M.rubble,frames,false);scatter(Box(0.009,0.007,0.26),M.straw,straw,false);scatter(Box(1,1,1),M.crackWall,merlons)}
// Havada süzülen toz: hep oyuncunun çevresinde.
const DUST=170,dustPos=new Float32Array(DUST*3).map((_,i)=>noise(i,8)*(i%3===1?2.6:7));
const dust=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:'#ffcf98',size:0.02,transparent:true,opacity:0.4,blending:THREE.AdditiveBlending,depthWrite:false,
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
  lamps.forEach((l,i)=>{const o=order[i];l.intensity=0;if(!o)return;const gd=o[1],c=Math.cos(gd.dir),s=Math.sin(gd.dir),x=U(gd.x)+c*0.52-s*-0.28,z=U(gd.y)+s*0.52+c*-0.28,hot=gd.alert>0;
    l.position.set(x,0.8,z);l.target.position.set(x+c*3,0.45,z+s*3);l.color.set(hot?'#ff4a2a':'#ffb35c');l.intensity=V.lamp*(hot?1.3:1)*(0.95+0.05*Math.sin(clock*17+i));
    const b=o[2].beam;let d=0;while(d<CFG.view&&!solid(gd.x+c*d,gd.y+s*d))d+=4;const L=Math.max(0.5,U(d)-0.5);b.position.set(x,0.8,z);b.rotation.set(0.1,Math.PI/2-gd.dir,0,'YXZ');b.scale.set(L,L*0.8,L);b.material.color.copy(l.color)})}

// ---------- süt izleri ----------
const puddleGeo=new THREE.CircleGeometry(U(11),28).rotateX(-Math.PI/2),printGeo=new THREE.CircleGeometry(U(4),14).rotateX(-Math.PI/2);
function updateTrail(){const live=new Set(trail);
  for(const [t,m] of W.trail)if(!live.has(t)){world.remove(m);m.material.dispose();W.trail.delete(t)}
  for(const t of trail){let m=W.trail.get(t);
    if(!m){m=new THREE.Mesh(t.puddle?puddleGeo:printGeo,M.milk.clone());m.material.transparent=true;m.position.set(U(t.x),0.02,U(t.y));m.userData.glow=true;m.receiveShadow=true;world.add(m);W.trail.set(t,m);
      if(t.puddle){hands.pour=1;hands.spout.getWorldPosition(v1);const y=t.seep?1.2:0.02;for(let i=0;i<22;i++){const T1=0.28+i*0.014,b=bit(M.milk,v1.x,v1.y,v1.z,0.02+noise(i,4)*0.018);
        b.wait=i*0.016;b.v.set((U(t.x)-v1.x)/T1+noise(i,1)*0.3-0.15,(y-v1.y)/T1+4.5*T1,(U(t.y)-v1.z)/T1+noise(i,3)*0.3-0.15)}}}
    if(t.seep)m.scale.set(1.45,1,1.45);
    m.material.opacity=Math.max(0,Math.min(1,t.life/3))}}

// ---------- kızın gözü ve elleri ----------
const clamp=THREE.MathUtils.clamp,v1=new THREE.Vector3(),v2=new THREE.Vector3();
let eyeY=V.eye,bob=0,sway=0;
const hands=new THREE.Group();hands.scale.setScalar(0.35);camera.add(hands);hands.pour=0; // küçük ve yakın: duvara batmaz
{const arm=(x,ex,ey,s)=>{const a=new THREE.Group();hands.add(a);const d=new THREE.Vector3(x-ex,-0.36-ey,-0.75+0.1),l=d.length(),m=part(a,new THREE.CapsuleGeometry(0.075,l,6,14),M.dress,(x+ex)/2,(-0.36+ey)/2,-0.43);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.scale.y=0.9;part(a,Cyl(0.075,0.08,0.05),M.white,x-d.x*0.03,-0.36-d.y*0.03,-0.75-d.z*0.03).quaternion.copy(m.quaternion);
    const h=new THREE.Group();h.position.set(x,-0.35,-0.8);a.add(h);part(h,Ball(0.07),M.skin).scale.set(0.95,0.75,1.15);
    for(let i=0;i<4;i++)part(h,new THREE.CapsuleGeometry(0.017,0.07,4,8),M.skin,-s*(0.055),0.045-i*0.03,-0.045+i*0.006,0,0,Math.PI/2);part(h,new THREE.CapsuleGeometry(0.02,0.06,4,8),M.skin,-s*0.02,0.065,0.0,0.5,0,s*0.6);return a};
  hands.right=arm(0.42,0.62,-0.75,1);hands.left=arm(0.13,-0.32,-0.8,-1);
  const t=hands.bag=new THREE.Group();t.position.set(0.28,-0.33,-0.82);hands.add(t);const leather=mat('#7a4a28',{roughness:0.7}); // süt tulumu
  part(t,Ball(0.15),leather,0.01,-0.01,0.05).scale.set(0.88,0.78,1.35);part(t,Cyl(0.035,0.06,0.12,12),leather,-0.03,0.1,-0.12,-0.7);
  part(t,new THREE.TorusGeometry(0.04,0.012,6,14),M.sash,-0.03,0.135,-0.15,0.85);hands.milk=part(t,Cyl(0.034,0.034,0.02,12),M.white,-0.03,0.15,-0.165,-0.7);
  for(let i=0;i<5;i++)part(t,Box(0.012,0.02,0.012),M.sash,0,0.121-Math.abs(i-2)*0.004,-0.05+i*0.035);
  hands.spout=new THREE.Object3D();hands.spout.position.set(-0.03,0.17,-0.19);t.add(hands.spout);hands.traverse(o=>{o.castShadow=false;o.receiveShadow=false})}
function updateEyes(dt){const s=W.girlPos,d=Math.hypot(P.x-s.x,P.y-s.y);s.x=P.x;s.y=P.y;const walk=d>0.05&&d<20;if(walk)bob+=d*0.105;sway+=((walk?1:0)-sway)*Math.min(1,dt*8);
  const low=keys.ShiftLeft||keys.ShiftRight;eyeY+=((low?V.crouch:V.eye)-eyeY)*Math.min(1,dt*9);
  const side=Math.sin(bob)*V.bob*0.6*sway,q=shake>0?0.03:0;
  camera.position.set(U(P.x)-Math.sin(look.yaw)*side+(Math.random()-0.5)*q,eyeY+Math.abs(Math.cos(bob))*V.bob*sway+Math.sin(clock*1.7)*0.004+(Math.random()-0.5)*q,U(P.y)+Math.cos(look.yaw)*side);
  camera.rotation.set(look.pitch,-look.yaw-Math.PI/2,Math.sin(bob)*0.004*sway,'YXZ');
  hands.pour=Math.max(0,hands.pour-dt*1.5);const p=Math.sin(Math.min(1,hands.pour*1.25)*Math.PI*0.5)*(hands.pour>0?1:0);
  hands.visible=true;hands.position.set(Math.sin(bob)*0.006*sway,-Math.abs(Math.cos(bob))*0.006*sway+p*0.03-(low?0.01:0),-p*0.025);hands.bag.rotation.set(-p*1.15,0,p*0.25);hands.bag.position.y=-0.33+p*0.07;hands.right.position.y=p*0.06;hands.left.position.y=-p*0.05;
  hands.milk.visible=milk>0;camera.updateMatrixWorld()}
function updateWalls(dt){W.cracks=W.cracks.filter(c=>{if(map[c.y][c.x]==='C')return true;
    if(!c.open){c.open=true;for(let i=0;i<40;i++)bit(M.rubble,c.x+noise(i,1),0.2+noise(i,2)*2.2,c.y+noise(i,3),0.03+noise(i,4)*0.09);for(let i=0;i<30;i++)bit(M.milk,c.x+noise(i,5),0.4+noise(i,7)*1.8,c.y+noise(i,6),0.03)}
    c.h-=dt*1.7;c.g.position.y=-(1-c.h)*V.wallH;c.g.rotation.z=(1-c.h)*0.06;if(c.h>0)return true;world.remove(c.g);return false})}

// ---------- her kare ----------
const turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
let beatT=0;
function updateActors(dt){
  guards.forEach((gd,i)=>{const w=W.guards[i],b=w.body,d=w.x===undefined?0:Math.hypot(gd.x-w.x,gd.y-w.y);w.x=gd.x;w.y=gd.y;w.step+=d*0.16;
    at(b,gd).rotation.y=turn(b.rotation.y,Math.PI/2-gd.dir,1-Math.exp(-14*dt));b.position.y=Math.abs(Math.sin(w.step))*0.025;if(b.legs){b.legs[0].rotation.x=Math.sin(w.step)*0.5;b.legs[1].rotation.x=-Math.sin(w.step)*0.5}});
  updateLamps();
  const danger=Math.max(0,...guards.map(gd=>gd.alert))/CFG.detect;beatT-=dt; // kalp atışı
  if(state==='play'&&danger>0.02&&beatT<=0){beatT=0.75-0.4*danger;beep(58,0.13,'sine',0.35);setTimeout(()=>beep(48,0.16,'sine',0.28),130)}
  W.key.visible=!hasKey;W.key.rotation.y=clock*1.2;W.key.position.y=0.68+Math.sin(clock*2)*0.04;
  W.hinge.rotation.y+=((hasKey?-1.7:0)-W.hinge.rotation.y)*(1-Math.exp(-4*dt));if(W.cart)updateCart()}
// Meşale ışığı yürüme uzaklığına göre açılır: duvarın arkasındaki oda ışık sızdırmaz.
function walkMap(){const f=(P.x/T|0)+','+(P.y/T|0)+W.cracks.length;if(f===W.from)return;W.from=f;const d=W.dist={},q=[[P.x/T|0,P.y/T|0]];d[q[0]]=0;
  while(q.length){const c=q.shift();if(d[c]>13)continue;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[c[0]+a,c[1]+b];if(!(n in d)&&tile(...n)==='.'){d[n]=d[c]+1;q.push(n)}}}}
function updateTorches(dt){walkMap();
  for(const t of W.torches){const f=t.f=Math.sin(clock*11+t.x)*0.5+Math.sin(clock*23+t.y*3)*0.5;t.flame.scale.set(0.24-f*0.02,0.5+f*0.06,1);t.d=W.dist[[t.x,t.y+1]]??99}
  const near=[...W.torches].sort((a,b)=>a.d-b.d),cutD=Math.min(11,(near[V.torchLights]||{d:11}).d);
  for(const t of W.torches){const want=near.indexOf(t)<V.torchLights?clamp((cutD-t.d)/2.5+0.25,0,1)*(t.d<=11?1:0):0;t.on+=(want-t.on)*Math.min(1,dt*3)}
  setLights(near.slice(0,V.torchLights).map(t=>[t.x+0.5+t.f*0.02,1.85,t.y+1.38,V.torch*(1+t.f*0.13)*t.on]));
  lantern.position.set(U(P.x),1.5,U(P.y))}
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
  const test=(x,y,z,r,far,t)=>{v1.set(x-o.x,y-o.y,z-o.z);const a=v1.dot(dir),d=Math.sqrt(Math.max(0,v1.lengthSq()-a*a));if(a>0&&d<r&&a<far&&a<best[0]&&sees(P,{x:x*T,y:Math.min(z,13.7)*T})){best[0]=a;best[1]=t}};
  for(const j of jars)test(U(j.x),0.45,U(j.y),0.45,3,['Süt küpü',milk>=CFG.maxMilk?'Tulum dolu':dist(P,j)<CFG.use?'Doldur [E]':'Yaklaş']);
  if(!hasKey)test(U(key.x),0.9,U(key.y),0.45,4,['Anahtar',dist(P,key)<CFG.use?'Al [E]':'Yaklaş']);
  if(!cart)test(U(door.x),1,U(door.y)+0.4,0.8,4,['Kapı',hasKey?'İçine yürü':'Kilitli: önce anahtarı bul']);
  else test(U(door.x),0.9,U(door.y)+1.5,1.1,6,['At arabalı 5 numara',cart.wait>0?Math.ceil(cart.wait)+' sn sonra gelir':'Binmek için yaklaş']);
  const m=pick3d();if(m&&tile(m.x/T,m.y/T)==='C'&&dist(P,m)<130)return ['Çatlak duvar',!milk?'Süt gerek: küpten doldur':dist(P,m)<=CFG.reach?'Süt dök [Sol tık]':'Yaklaş'];
  return best[1]}

// ---------- yazılar (saydam 2D katman, art.js'teki göstergeyle aynı) ----------
function edge(rgb,a){const v=g.createRadialGradient(400,240,190,400,240,480);v.addColorStop(0,`rgba(${rgb},0)`);v.addColorStop(1,`rgba(${rgb},${a})`);g.fillStyle=v;g.fillRect(0,0,800,480)}
function drawHud(){if(state==='won')return drawEnd();
  if(state==='play'){edge('0,0,0',0.45);
    if(inShadow(P)){edge('40,60,150',0.55);text('Gölgedesin: görünmezsin',400,52,14,'#a9b8ff')}
    for(const gd of guards)if(gd.alert>0){const k=Math.min(1,gd.alert/CFG.detect),a=Math.atan2(gd.y-P.y,gd.x-P.x)-look.yaw-Math.PI/2; // nöbetçinin yönü: yukarı = ön
      edge('200,30,20',(0.3+0.5*k)*(0.75+0.25*Math.sin(clock*14)));g.strokeStyle='#ff5a3c';g.lineWidth=5+6*k;g.beginPath();g.arc(400,240,96,a-0.32,a+0.32);g.stroke();
      const x=400+Math.cos(a)*118,y=240+Math.sin(a)*118;g.fillStyle='#ff5a3c';g.beginPath();for(const [d,r] of [[0,14],[2.3,10],[-2.3,10]])g.lineTo(x+Math.cos(a+d)*r,y+Math.sin(a+d)*r);g.fill();g.lineWidth=1}
    circle(400,240,3.4,'rgba(0,0,0,.5)');circle(400,240,2,COL.milk);
    const o=lookingAt();if(o){g.font='bold 17px Georgia,serif';const w=Math.max(g.measureText(o[0]).width,g.measureText(o[1]).width)+44;
      g.fillStyle='rgba(8,10,25,.85)';g.fillRect(400-w/2,378,w,54);g.strokeStyle=COL.torch;g.strokeRect(400-w/2,378,w,54);text(o[0],400,399,17);text(o[1],400,421,15,COL.torch)}
    if(cart)text(cart.wait>0?'5 numara: '+Math.ceil(cart.wait)+' sn · Büyük kapıda bekle':'5 numara geldi! Büyük kapıya koş!',400,72,17,COL.torch);
    if(!locked()&&!lockFail)text('Fareyi kilitlemek için tıkla',400,210,16,COL.torch)}
  g.fillStyle='rgba(8,10,25,.8)';g.fillRect(0,0,800,30);
  text(LEVELS[lv].name,10,20,15,COL.milk,'left');text('Süt '+'●'.repeat(milk)+'○'.repeat(CFG.maxMilk-milk),230,20,16);text('Anahtar '+(lv+(hasKey?1:0))+'/3',400,20,15,COL.torch);
  const s=Math.ceil(timeLeft);text('Şafağa '+(s/60|0)+':'+String(s%60).padStart(2,'0'),790,20,15,s<60?COL.guard:COL.milk,'right');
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
const black=new THREE.MeshBasicMaterial({color:0,fog:false}),glows=glowExtra;[M.milk,M.gold,M.flame].forEach(m=>glows.add(m));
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
  for(const z of [[[-2.95,2.05],[-2.7,1.75],[-2.8,1.5],[-2.45,1.2],[-2.6,0.85],[-2.35,0.5],[-2.45,0]],[[-2.8,1.5],[-3.1,1.3],[-3.05,1.05]],[[-2.45,1.2],[-2.1,1.05],[-1.95,0.8]],[[-2.6,0.85],[-2.9,0.6]]])for(let i=1;i<z.length;i++){const [a,b]=[z[i-1],z[i]];part(castle.crack,Box(Math.hypot(b[0]-a[0],b[1]-a[1])+0.05,0.045,0.05),M.milk,(a[0]+b[0])/2,(a[1]+b[1])/2,-2.59,0,0,Math.atan2(b[1]-a[1],b[0]-a[0]))}
  part(castle,new THREE.CircleGeometry(0.4,24),M.milk,-2.4,0.02,-2.1,-Math.PI/2);
  castle.fl=[-3.7,-1.4,1.5,3.8].map(x=>{part(castle,Cyl(0.05,0.03,0.4,8),M.darkWood,x,1.2,-2.5,0.35);const f=part(castle,Ball(0.11),M.flame,x,1.5,-2.42);f.castShadow=false;return f});
  castle.mn=shapes.minaret();castle.mn.position.set(-7,0,-5.5);castle.mn.scale.setScalar(1.5);castle.add(castle.mn);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:COL.milk}));disc.position.set(9,9.5,-22);castle.add(disc);
  castle.girl=buildGirl();castle.cart=buildCart();castle.add(castle.girl,castle.cart)}
{ // Durak: uyuyakalma ve uyanış
  part(stop,new THREE.PlaneGeometry(60,4),tiled(M.floor,24,1.6),0,0,-0.5,-Math.PI/2).material.color.set('#9a97ac');
  part(stop,new THREE.PlaneGeometry(60,4),M.road,0,-0.06,3.4,-Math.PI/2);part(stop,Box(60,0.12,0.12),M.stoneDark,0,-0.02,1.5);for(let x=-14;x<15;x+=2)part(stop,Box(1,0.01,0.1),M.white,x,-0.045,3.2);
  part(stop,Box(4,0.1,1.5),M.glass,0,2.25,-0.7);part(stop,Box(4,1.7,0.06),M.glass,0,1.3,-1.4);for(const x of [-1.95,1.95])for(const z of [-1.4,0])part(stop,Cyl(0.04,0.04,2.25,8),M.iron,x,1.12,z);
  part(stop,Box(2.6,0.08,0.45),M.wood,0,0.42,-0.95);for(const x of [-1.1,1.1])part(stop,Box(0.08,0.4,0.4),M.iron,x,0.2,-0.95);
  put(stop,sign('5  GECİKTİ',1.3,0.36,'#0c0c12',COL.torch,38),-1.1,1.85,-1.34);
  const p=stopSign();p.position.set(2.7,0,0.4);p.scale.setScalar(1.35);stop.add(p);
  for(let i=0;i<9;i++){const h=2+noise(i,3)*3,x=-13+i*3.3;part(stop,Box(2.4,h,1),M.leaf,x,h/2,-8);
    for(let k=0;k<6;k++)if(noise(i,k)>0.55)put(stop,new THREE.Mesh(new THREE.PlaneGeometry(0.22,0.3),new THREE.MeshBasicMaterial({color:'#8f6a35'})),x-0.7+(k%3)*0.7,h-0.6-(k>2?0.8:0),-7.48)}
  stop.girl=buildGirl();stop.bus=buildBus();stop.add(stop.girl,stop.bus)}
{const pos=[];for(let i=0;i<260;i++)pos.push(noise(i,1)*70-35,4+noise(i,2)*22,-24-noise(i,3)*4);
  const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(pos,3)),m=new THREE.PointsMaterial({color:COL.milk,size:0.09});
  for(const s of [castle,stop]){const p=new THREE.Points(geo,m);p.userData.noGlow=true;s.add(p)}}
const aim=(x,y,z,tx,ty,tz)=>{camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld()};
function drawCastle(){const won=state==='won',c=castle.cart,b=castle.girl,x=won?-3+winT*1.5:1.9;mood(won?0.75:0,0,0,-4,12,9);
  setLights(castle.fl.map((f,i)=>{const k=Math.sin(clock*11+i*2)*0.5+Math.sin(clock*23+i)*0.5;f.scale.set(1,1.5+k*0.25,1);return [f.position.x,1.6,-2,6*(1+k*0.12)]}));
  lantern.position.set(won?x+0.5:-0.5,1.1,3.9);c.position.set(x,won?Math.abs(Math.sin(winT*9))*0.02:0,won?1.2:0.9);c.rotation.y=won?0:0.12;rollCart(c,won?winT*1.5:0);pose(b,0,won);
  if(won){b.position.set(x+0.08,0.55+c.position.y,1.3);b.rotation.set(0,1.15,0);b.scale.setScalar(1)}else{b.position.set(-0.75,Math.abs(Math.sin(clock*1.6))*0.015,2.3);b.rotation.set(0,0.3+Math.sin(clock*0.7)*0.15,0);b.scale.setScalar(1.15)}
  if(won)aim(x*0.8,1.9,7,x*0.8,1.1,0);else aim(Math.sin(clock*0.2)*0.25,1.7,7.6,0,0.85,0)}
function drawStop(){const won=state==='won',t=won?winT:storyT,b=stop.girl,up=won?ramp(t,WIN.bus,WIN.bus+1):0;mood(won?0.9:0,0,0,6,12,9);
  setLights([[-1,2,-0.5,5,'#ffd9a0'],[2.7,2.6,1,4,'#ffd9a0'],[1,2,-0.5,3,'#ffd9a0']]);lantern.position.set(0,1.3,0.8);
  const sleepy=won?1-ramp(t,WIN.stop+0.5,WIN.stop+1.4):t<STORY.nod?0:Math.max(ramp(t,STORY.nod,STORY.shut-1)*0.8,0)+0.2*Math.abs(Math.sin(t*2));
  pose(b,Math.min(1,sleepy),up<0.5);b.position.set(0.2+up*0.5,up<0.5?0.36:0,-0.9+up*1.5);b.rotation.set(0,up*-0.9,0);b.scale.setScalar(1.15);
  stop.bus.visible=won;stop.bus.position.set(-11+ramp(t,WIN.bus,WIN.text)*8.2,-0.05,2.9);
  if(won)aim(0,2,8.6,-0.6,1.15,0);else{const k=ramp(t,0,STORY.shut);aim(0.4-k*0.2,1.5,6-k*2.8,0.1,1.05-k*0.05,-0.9)}}
// Zindanda uyanış: kızın gözünden; yerde tavana bakar, sonra doğrulur.
function wakeUp(){const t=storyT,k=ramp(t,STORY.open+0.2,STORY.legend+0.4);hands.visible=k>0.95;
  camera.position.set(U(P.x),0.22+(V.eye-0.22)*k,U(P.y));camera.rotation.set(1.15*(1-k)+Math.sin(k*Math.PI)*-0.25,-look.yaw-Math.PI/2+(1-k)*0.5,(1-k)*0.45,'YXZ');camera.updateMatrixWorld()}

window.drawScene=()=>{}; // menü/final arka planını artık 3D sahne çiziyor
// ---------- gece göğü (2. ve 3. bölüm) ----------
const outdoors=new THREE.Group();scene.add(outdoors);let frame=0;
const dome=new THREE.Mesh(new THREE.SphereGeometry(55,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,vertexColors:true,depthWrite:false}));
{const p=dome.geometry.attributes.position,c=[];for(let i=0;i<p.count;i++){const h=Math.max(0,p.getY(i)/55),k=0.25+0.75*Math.pow(1-h,2.5);c.push(k,k,k)}dome.geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}
const moonDisc=new THREE.Mesh(new THREE.CircleGeometry(2,40),new THREE.MeshBasicMaterial({color:COL.milk,fog:false}));
const starPos=[];for(let i=0;i<500;i++){const a=noise(i,1)*6.283,h=0.12+noise(i,2)*1.3;starPos.push(Math.cos(a)*Math.cos(h)*50,Math.sin(h)*50,Math.sin(a)*Math.cos(h)*50)}
const stars=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(starPos,3)),new THREE.PointsMaterial({color:COL.milk,size:0.2,fog:false,transparent:true}));
outdoors.add(dome,stars,moonDisc);for(const o of [dome,stars,moonDisc]){o.userData.noGlow=true;o.frustumCulled=false}
const skyN=new THREE.Color('#22305f'),skyD=new THREE.Color('#c8785a');
function updateSky(dawn){outdoors.position.set(U(P.x),0,U(P.y));dome.material.color.lerpColors(skyN,skyD,dawn*0.8);scene.fog.color.lerpColors(skyN,skyD,dawn*0.7).multiplyScalar(0.35);stars.material.opacity=1-dawn*0.8;
  moonDisc.position.copy(moon.position).sub(moon.target.position).normalize().multiplyScalar(45);moonDisc.lookAt(outdoors.position)}

let lastT=0;
window.draw=()=>{const now=performance.now(),dt=Math.min(0.05,(now-lastT)/1000);lastT=now;resize(state==='play'?dt*1000:0);
  castle.visible=state==='menu'||(state==='won'&&winT<WIN.stop);stop.visible=(state==='story'&&storyT<STORY.wake)||(state==='won'&&winT>=WIN.stop);world.visible=!castle.visible&&!stop.visible;
  dust.visible=world.visible;if(!world.visible){lens(38);hands.visible=false;outdoors.visible=false;lamps.forEach(l=>l.intensity=0);lantern.intensity=1.6;moon.shadow.needsUpdate=true;castle.visible?drawCastle():drawStop()}
  else{if(builtMap!==map)build();lens(V.fov);lantern.intensity=lv?1.1:1.7;const dawn=lv===2?0.25+0.75*(1-timeLeft/CFG.time):0;
    if(lv===0){mood(0,12,7,-9,18,-7,0.15,0.075);moon.intensity=0;sky.intensity=V.ambient*3.4}
    else{mood(dawn,12.5,7.5,lv===1?-12:-9,16,lv===1?6.5:-7,1,0.028);moon.shadow.needsUpdate=(frame=(frame+1)%3)===0}
    outdoors.visible=lv>0;if(lv)updateSky(dawn);
    updateWalls(dt);updateActors(dt);updateTrail();updateBits(dt);updateEyes(dt);updateTorches(dt);updateDust();if(state==='story')wakeUp()}
  render();g.clearRect(0,0,800,480);if(!drawIntro())drawHud()};
loadModels();
})();
