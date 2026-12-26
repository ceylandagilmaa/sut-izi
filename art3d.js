// A: oyun dünyasının 3D çizimi (Three.js). Kurallar game.js'te; burası yalnızca onun verisini çizer.
// Ölçek: 1 birim = 1 kare (T piksel). Oyundaki x → x, oyundaki y → z.
(()=>{
const {GLTFLoader,cloneModel,EffectComposer,RenderPass,UnrealBloomPass,ShaderPass,OutputPass}=THREE;

// ---------- ayarlar ----------
const V={wallH:0.95,lowH:0.28,       // duvar boyu / oyuncunun önündeki duvarın alçalmış boyu
  fov:38,pitch:60,distance:14.5,follow:5,
  exposure:1.15,moon:1.5,ambient:0.55,torch:7,torchLights:8,bloom:0.45};

const canvas=document.getElementById('c3d');
const renderer=new THREE.WebGLRenderer({canvas});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=V.exposure;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color();
const camera=new THREE.PerspectiveCamera(V.fov,5/3,0.1,60);
const world=new THREE.Group();scene.add(world); // bölüm değişince baştan kurulan her şey
const U=v=>v/T;

// ---------- ışık ----------
const sky=new THREE.HemisphereLight('#8c9ad6','#1c1826',V.ambient);scene.add(sky);
const moon=new THREE.DirectionalLight('#b4c4ff',V.moon);scene.add(moon,moon.target); // ay: gölgeyi yalnızca o düşürür
moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);moon.shadow.radius=4;moon.shadow.bias=-0.0005;moon.shadow.normalBias=0.03;
Object.assign(moon.shadow.camera,{left:-16,right:16,top:12,bottom:-12,near:1,far:45});
// Oyuncuya en yakın meşaleleri aydınlatan sabit sayıda ışık (sayı değişirse gölgelendirici yeniden derlenir).
const torchPool=Array.from({length:V.torchLights},()=>{const l=new THREE.PointLight('#ff8a2b',0,5.5,1.6);scene.add(l);return l});
const lantern=new THREE.PointLight('#ffd9b0',1.6,4.5,1.4);scene.add(lantern); // oyuncunun çevresi hep seçilsin

function setLights(list){torchPool.forEach((l,i)=>{const a=list[i];l.intensity=a?a[3]:0;if(a){l.position.set(a[0],a[1],a[2]);l.color.set(a[4]||'#ff8a2b')}})}
// dawn: 0 gece, 1 şafak. Ayın yönü sahneye göre verilir.
const nightC=new THREE.Color(COL.night).multiplyScalar(0.35),dawnC=new THREE.Color('#7d5a6e'),moonC=new THREE.Color('#b4c4ff'),sunC=new THREE.Color('#ffb27a');
function mood(dawn,x,z,dx=-9,dy=18,dz=-7,open=1){scene.background.lerpColors(nightC,dawnC,dawn*0.7*open);moon.color.lerpColors(moonC,sunC,dawn);
  moon.intensity=V.moon*(1+dawn*0.5);sky.intensity=V.ambient*(1+dawn*0.9);
  moon.target.position.set(x,0,z);moon.position.set(x+dx,dy,z+dz)}

// ---------- malzemeler ----------
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:0.85,...o});
function stoneTexture(paint){const c=document.createElement('canvas');c.width=c.height=128;paint(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const wallTex=stoneTexture(x=>{x.fillStyle='#55525c';x.fillRect(0,0,128,128);
  for(let r=0;r<3;r++)for(const [a,b,n] of r%2?[[0,40,1],[40,128,2]]:[[0,76,3],[76,128,4]]){
    const l=68+noise(r,n)*20;x.fillStyle=`hsl(245,6%,${l}%)`;x.fillRect(a+2,r*43+2,b-a-4,39);
    x.fillStyle=`hsl(245,8%,${l+8}%)`;x.fillRect(a+2,r*43+2,b-a-4,4)}});
// Süt Kalesi duvarı: harcı sütle karıldığı için derzleri süt beyazı.
const milkTex=stoneTexture(x=>{x.fillStyle=COL.milk;x.fillRect(0,0,128,128);
  for(let r=0;r<3;r++)for(const [a,b,n] of r%2?[[0,40,1],[40,128,2]]:[[0,76,3],[76,128,4]]){x.fillStyle=`hsl(245,6%,${50+noise(r,n)*16}%)`;x.fillRect(a+4,r*43+4,b-a-8,35)}});
const floorTex=stoneTexture(x=>{x.fillStyle='#8f93a8';x.fillRect(0,0,128,128);x.fillStyle='#c9ccdc';x.fillRect(3,3,122,122);
  for(let i=0;i<60;i++){x.fillStyle=`rgba(70,74,100,${noise(i,5)*0.3})`;x.fillRect(noise(i,1)*122,noise(i,2)*122,4,3)}});
const M={wall:mat('#ffffff',{map:wallTex}),floor:mat('#ffffff',{map:floorTex,roughness:0.95}),
  crackWall:mat('#ffffff',{map:milkTex}),
  milk:mat(COL.milk,{emissive:COL.milk,emissiveIntensity:0.3,roughness:0.4}),
  gold:mat(COL.torch,{emissive:COL.torch,emissiveIntensity:0.9,metalness:0.3,roughness:0.4}),
  flame:new THREE.MeshBasicMaterial({color:'#ff6a12'}),
  wood:mat('#6b4322'),darkWood:mat('#4a2f16'),clay:mat('#9a5c2c'),iron:mat('#9a9aa6',{metalness:0.6,roughness:0.45}),
  dress:mat('#2f8f83'),white:mat(COL.milk),sash:mat(COL.torch),skin:mat('#f2c9a0'),hair:mat('#4a2414'),
  bag:mat('#d98a24'),horse:mat('#5a3420'),mane:mat('#1c100a'),canvas:mat('#d8cdb0'),glass:mat('#26345e',{roughness:0.65}),
  road:mat('#24242e'),pave:mat('#5c5b68'),bus:mat('#e6e2d4'),leaf:mat('#1b2440'),ribbon:mat(COL.guard),guard:mat(COL.guard),dark:mat('#221a22'),stoneDark:mat('#77747f')};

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
  guard(){const b=new THREE.Group();for(const s of [-1,1])part(b,Box(0.13,0.2,0.18),M.dark,s*0.1,0.1,0);
    part(b,Cyl(0.18,0.27,0.5),M.guard,0,0.43,0);part(b,Cyl(0.25,0.25,0.08),M.darkWood,0,0.4,0);
    part(b,Ball(0.17),M.skin,0,0.82,0);part(b,Box(0.18,0.04,0.05),M.dark,0,0.77,0.16);
    part(b,Cyl(0.02,0.2,0.24),M.iron,0,1.02,0);
    part(b,Cyl(0.022,0.022,1.3,8),M.wood,-0.32,0.65,0.06);part(b,new THREE.ConeGeometry(0.06,0.2,8),M.iron,-0.32,1.38,0.06);return b}};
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
  const mn=make('minaret');mn.position.set(0.6,0,12.6);mn.traverse(o=>{o.castShadow=false});world.add(mn)}
// Bölüm 3: araba surun dışındaki yoldan gelir, gelince kapı açılır ve içeri girer.
function updateCart(){const c=W.cart,on=!!cart;c.visible=on;W.door.visible=!on;W.stop.visible=on;if(!on)return;
  const dx=U(door.x),dz=U(door.y);if(cart.wait>0){W.in=0;const x=dx+1+cart.wait*0.9;W.cartX=W.cartX===undefined?x:W.cartX+(Math.min(W.cartX,x)-W.cartX)*0.1;
    c.position.set(W.cartX,0,15.9);c.rotation.y=Math.PI;rollCart(c,W.cartX)}
  else{W.in=Math.min(1,W.in+0.012);const k=W.in*W.in*(3-2*W.in);c.position.set(W.cartX+(dx-W.cartX)*Math.min(1,k*2),0,15.9-k*2);c.rotation.y=Math.PI-Math.PI/2*Math.min(1,k*2);rollCart(c,k*4)}}
// Kırılan taş ve süt damlaları (yalnızca görüntü).
const bitGeo=Box(1,1,1);
function bit(m,x,y,z,s){const o=new THREE.Mesh(bitGeo,m);o.scale.setScalar(s);o.position.set(x,y,z);o.v=new THREE.Vector3((x%1-0.5)*2.5,1.5+(x*7%1)*1.5,(z%1-0.5)*2.5);o.castShadow=true;o.life=1.4;world.add(o);W.bits.push(o);return o}
function updateBits(dt){W.bits=W.bits.filter(o=>{o.life-=dt;if(o.life<=0){world.remove(o);return false}
  o.v.y-=9*dt;o.position.addScaledVector(o.v,dt);if(o.position.y<o.scale.x/2){o.position.y=o.scale.x/2;o.v.set(0,0,0)}else o.rotation.x+=dt*6;return true})}

// ---------- models/*.glb : dosya varsa basit şeklin yerine geçer ----------
const HEIGHT={minaret:4.4,key:0.75,jar:0.6,arch:1.6,door:1.35,guard:1.25},models={};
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
const make=name=>models[name]?cloneModel(models[name]):shapes[name]();
const wallGeo=Box(1,V.wallH,1).translate(0,V.wallH/2,0);
function wallParts(){if(!models.wall)return [{geo:wallGeo,material:M.wall}];
  const out=[];models.wall.updateMatrixWorld(true);
  models.wall.traverse(o=>{if(o.isMesh)out.push({geo:o.geometry.clone().applyMatrix4(o.matrixWorld),material:o.material})});return out}

// ---------- bölümü kur ----------
let builtMap=null,W=null;
const m4=new THREE.Matrix4(),q0=new THREE.Quaternion(),v1=new THREE.Vector3(),v2=new THREE.Vector3();
const at=(o,p)=>{o.position.set(U(p.x),o.position.y,U(p.y));return o};
function build(){
  if(W)W.girlMats.forEach(m=>m.dispose());world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.own){o.geometry.dispose();o.material.dispose()}});world.clear();
  W={walls:[],wallMeshes:[],cracks:[],torches:[],jars:[],guards:[],girlMats:[],bits:[],trail:new Map()};builtMap=map;
  const floors=[];
  map.forEach((r,y)=>r.forEach((c,x)=>{if(c!=='#')floors.push([x,y]);
    if(c==='#')W.walls.push({x,y,h:1});if(c==='C')W.cracks.push(crack(x,y));
    if(c==='#'&&y>0&&tile(x,y+1)==='.'&&x%5===2)W.torches.push(torch(x,y))}));
  // zemin
  const fl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),M.floor,floors.length),col=new THREE.Color();
  floors.forEach(([x,y],i)=>{fl.setMatrixAt(i,m4.makeTranslation(x+0.5,0,y+0.5));fl.setColorAt(i,col.setHSL(0.65,0.1,0.3+noise(x,y)*0.08))});
  fl.receiveShadow=true;world.add(fl);W.floor=fl;
  // duvarlar
  for(const p of wallParts()){const im=new THREE.InstancedMesh(p.geo,p.material,W.walls.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;
    W.walls.forEach((w,i)=>{im.setMatrixAt(i,m4.makeTranslation(w.x+0.5,0,w.y+0.5));im.setColorAt(i,col.setHSL(0.68,0.05,0.42+noise(w.x,w.y,1)*0.14))});
    im.computeBoundingSphere();world.add(im);W.wallMeshes.push(im)}
  // eşyalar
  for(const j of jars){const o=at(make('jar'),j);part(o,Cyl(0.17,0.17,0.03),M.milk,0,0.57,0);world.add(o)}
  W.key=at(make('key'),key);world.add(W.key);
  W.door=at(new THREE.Group(),door);W.door.add(make('arch'));W.hinge=new THREE.Group();W.hinge.position.x=-0.4;
  const leaf=make('door');leaf.position.x=0.4;W.hinge.add(leaf);W.door.add(W.hinge);world.add(W.door);
  // karakterler
  W.girl=buildGirl();world.add(W.girl);W.girlPos={x:P.x,y:P.y,step:0};
  for(const gd of guards){const body=make('guard');world.add(body);W.guards.push({body,cone:cone()})}
  W.girl.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;W.girlMats.push(o.material)}});
  if(lv===1)hideZone();if(lv===2){W.cart=buildCart();W.stop=stopSign();at(W.stop,door);W.stop.position.x+=0.75;world.add(W.cart,W.stop)}
  camTarget.copy(wantedTarget())}
function crack(x,y){const g=new THREE.Group();g.position.set(x+0.5,0,y+0.5);part(g,wallGeo,M.crackWall);
  const line=(pts,lift)=>{for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    lift(part(g,Box(l+0.04,0.05,0.05),M.milk),(a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]))}};
  const zig=[[-0.25,-0.46],[0.1,-0.12],[-0.15,0.1],[0.22,0.46]],branch=[[0.1,-0.12],[0.38,-0.22]];
  for(const p of [zig,branch]){line(p,(m,a,b,r)=>{m.position.set(a,V.wallH,b);m.rotation.y=-r}); // üst yüz
    for(const s of [-1,1])line(p,(m,a,b,r)=>{m.position.set(s*0.5,V.wallH/2-b*0.95,a);m.rotation.set(0,Math.PI/2,0);m.rotateZ(r)})} // yan yüzler
  world.add(g);return {x,y,h:1,g}}
function torch(x,y){const g=new THREE.Group();g.position.set(x+0.5,0,y+1);
  part(g,Cyl(0.045,0.03,0.34,8),M.darkWood,0,0.55,0.09,0.35);
  const flame=part(g,new THREE.SphereGeometry(0.1,12,10),M.flame,0,0.8,0.15);flame.castShadow=false;world.add(g);return {x,y,g,flame}}

// ---------- görüş konisi: oyunun kullandığı ışınların aynısı, yerde ----------
const RAYS=48;
function cone(){const geo=new THREE.BufferGeometry(),idx=[];geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array((RAYS+2)*3),3));
  for(let i=1;i<=RAYS;i++)idx.push(0,i+1,i);geo.setIndex(idx);
  const o={transparent:true,depthWrite:false,side:THREE.DoubleSide};
  const fill=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({...o,opacity:0.3})),edge=new THREE.LineLoop(geo.clone().setIndex(null),new THREE.LineBasicMaterial({...o,opacity:0.95}));
  for(const m of [fill,edge]){m.frustumCulled=false;m.userData.own=true;m.userData.noGlow=true;world.add(m)}fill.renderOrder=1;edge.renderOrder=2;return {fill,edge}}
function updateCone(c,gd){const p=c.fill.geometry.attributes.position;p.setXYZ(0,U(gd.x),0.035,U(gd.y));
  for(let i=0;i<=RAYS;i++){const a=gd.dir-CFG.fov+CFG.fov*2*i/RAYS;let d=0;while(d<CFG.view&&!solid(gd.x+Math.cos(a)*d,gd.y+Math.sin(a)*d))d+=2;
    p.setXYZ(i+1,U(gd.x+Math.cos(a)*d),0.035,U(gd.y+Math.sin(a)*d))}
  p.needsUpdate=true;c.edge.geometry.attributes.position.copy(p).needsUpdate=true;
  for(const m of [c.fill,c.edge])m.material.color.set(gd.alert>0?'#ff2a14':'#ffb43c');c.fill.material.opacity=gd.alert>0?0.5:0.28}

// ---------- süt izleri ----------
const puddleGeo=new THREE.CircleGeometry(U(11),28).rotateX(-Math.PI/2),printGeo=new THREE.CircleGeometry(U(4),14).rotateX(-Math.PI/2);
function updateTrail(){const live=new Set(trail);
  for(const [t,m] of W.trail)if(!live.has(t)){world.remove(m);m.material.dispose();W.trail.delete(t)}
  for(const t of trail){let m=W.trail.get(t);
    if(!m){m=new THREE.Mesh(t.puddle?puddleGeo:printGeo,M.milk.clone());m.material.transparent=true;m.position.set(U(t.x),0.02,U(t.y));m.userData.glow=true;m.receiveShadow=true;world.add(m);W.trail.set(t,m);
      if(t.puddle&&!t.seep)for(let i=0;i<14;i++){const b=bit(M.milk,U(P.x),0.5,U(P.y),0.045);b.v.set((U(t.x)-U(P.x))*2.2+noise(i,1)*0.5-0.25,1.6+noise(i,2),(U(t.y)-U(P.y))*2.2+noise(i,3)*0.5-0.25)}}
    if(t.seep)m.scale.set(1.45,1,1.45);
    m.material.opacity=Math.max(0,Math.min(1,t.life/3))}}

// ---------- kamera ----------
const camTarget=new THREE.Vector3(),clamp=THREE.MathUtils.clamp;
const wantedTarget=()=>v1.set(clamp(U(P.x),6,map[0].length-6),0,clamp(U(P.y),3.5,map.length-3.5));
function updateCamera(dt){camTarget.lerp(wantedTarget(),1-Math.exp(-V.follow*dt));const a=THREE.MathUtils.degToRad(V.pitch);
  camera.position.set(camTarget.x,Math.sin(a)*V.distance,camTarget.z+Math.cos(a)*V.distance);camera.lookAt(camTarget);
  if(shake>0){camera.position.x+=Math.random()*0.16-0.08;camera.position.y+=Math.random()*0.16-0.08}
  camera.updateMatrixWorld()}
// Oyuncunun hemen önündeki (kameraya yakın) duvarlar alçalır, arkasındaki kız görünür.
function updateWalls(dt){const px=U(P.x),pz=U(P.y),k=1-Math.exp(-12*dt);let changed=false;
  const step=w=>{const dz=w.y-pz,gate=lv===2&&cart&&cart.wait<=0&&w.y===14&&Math.abs(w.x+0.5-U(door.x))<1.2;
    const want=gate?0.03:dz>-0.1&&dz<1.3&&Math.abs(w.x+0.5-px)<1.6?V.lowH/V.wallH:1;
    if(Math.abs(w.h-want)<0.002)return false;w.h+=(want-w.h)*k;return true};
  W.walls.forEach((w,i)=>{if(!step(w))return;changed=true;m4.compose(v1.set(w.x+0.5,0,w.y+0.5),q0,v2.set(1,w.h,1));for(const im of W.wallMeshes)im.setMatrixAt(i,m4)});
  if(changed)for(const im of W.wallMeshes)im.instanceMatrix.needsUpdate=true;
  W.cracks=W.cracks.filter(c=>{if(map[c.y][c.x]!=='C'&&!c.open){c.open=true;for(let i=0;i<16;i++)bit(M.crackWall,c.x+noise(i,1),0.2+noise(i,2)*0.8,c.y+noise(i,3),0.07+noise(i,4)*0.1);
      for(let i=0;i<18;i++)bit(M.milk,c.x+noise(i,5),0.9,c.y+noise(i,6),0.04)}
    if(map[c.y][c.x]==='C'){step(c);c.g.scale.y=c.h;return true}
    c.h-=dt*2.5;c.g.scale.y=Math.max(0.01,c.h);if(c.h>0)return true;world.remove(c.g);return false}); // süt dökülünce çöker
  for(const t of W.torches){const w=W.walls.find(w=>w.x===t.x&&w.y===t.y);t.g.scale.y=w.h}}


// ---------- her kare ----------
const turn=(from,to,k)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
function updateActors(dt){const s=W.girlPos,dx=P.x-s.x,dy=P.y-s.y,d=Math.hypot(dx,dy),b=W.girl;s.x=P.x;s.y=P.y;
  if(d>0.05&&d<20){s.step+=d/6;b.rotation.y=turn(b.rotation.y,Math.atan2(dx,dy),1-Math.exp(-14*dt))}else s.step=0;
  at(b,P);b.position.y=s.step?Math.abs(Math.sin(s.step))*0.05:0;
  const sw=Math.sin(s.step)*0.1;b.feet[0].position.z=0.03+sw;b.feet[1].position.z=0.03-sw;b.braid.rotation.x=0.15+Math.abs(sw)*2;
  guards.forEach((gd,i)=>{const w=W.guards[i];at(w.body,gd).rotation.y=turn(w.body.rotation.y,Math.PI/2-gd.dir,1-Math.exp(-14*dt));
    w.body.position.y=Math.abs(Math.sin(clock*5))*0.03;updateCone(w.cone,gd)});
  const hid=inShadow(P);for(const m of W.girlMats)m.opacity+=((hid?0.5:1)-m.opacity)*0.2;
  b.rotation.x=0;b.scale.setScalar(1.12);pose(b,0);
  W.key.visible=!hasKey;W.key.rotation.y=clock*1.6;W.key.position.y=0.1+Math.sin(clock*2.5)*0.05;
  W.hinge.rotation.y+=((hasKey?-1.9:0)-W.hinge.rotation.y)*(1-Math.exp(-5*dt));if(W.cart)updateCart()}
function updateTorches(){for(const t of W.torches){const f=Math.sin(clock*11+t.x)*0.5+Math.sin(clock*23+t.y*3)*0.5;t.flame.scale.set(1-f*0.08,1.5+f*0.25,1-f*0.08);t.f=f;t.d=Math.hypot(t.x+0.5-U(P.x),t.y+1-U(P.y))}
  const near=[...W.torches].sort((a,b)=>a.d-b.d);
  setLights(near.slice(0,V.torchLights).map(t=>[t.x+0.5,0.95*t.g.scale.y+0.1,t.y+1.3,V.torch*(1+t.f*0.12)*(1-THREE.MathUtils.smoothstep(t.d,8.5,11.5))]));
  lantern.position.set(U(P.x),1.5,U(P.y)+0.3)}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio,2);
  if(renderer.getPixelRatio()!==r||canvas.width!==Math.floor(w*r)||canvas.height!==Math.floor(h*r)){renderer.setPixelRatio(r);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    for(const c of [glow,final]){c.setPixelRatio(r);c.setSize(w,h)}}}

// ---------- tıklama: ekran noktası → oyun noktası ----------
const ray=new THREE.Raycaster(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0);
window.pick3d=m=>{if(state!=='play'||!W)return null;
  ray.setFromCamera(new THREE.Vector2(m.x/400-1,1-m.y/240),camera);
  // Duvara tıklanırsa nokta o karenin içinde kalsın ki oyun doğru kareyi görsün.
  const cell=(x,y,p)=>({x:clamp(p.x,x+0.03,x+0.97)*T,y:clamp(p.z,y+0.03,y+0.97)*T});
  const hit=ray.intersectObjects([...W.wallMeshes,...W.cracks.map(c=>c.g)],true)[0];
  if(hit){const w=hit.instanceId!==undefined?W.walls[hit.instanceId]:W.cracks.find(c=>c.g===hit.object.parent);return cell(w.x,w.y,hit.point)}
  const p=ray.ray.intersectPlane(ground,v1);return p&&{x:p.x*T,y:p.z*T}};

// ---------- yazılar (saydam 2D katman, art.js'teki göstergeyle aynı) ----------
function drawHud(){
  guards.forEach(gd=>{if(gd.alert>0){v1.set(U(gd.x),1.75,U(gd.y)).project(camera);text('!',(v1.x+1)*400,(1-v1.y)*240,34,'#ff5a3c')}});
  if(cart&&state==='play'){v1.set(U(door.x),1.9,U(door.y)).project(camera);
    if(cart.wait>0)text('5 numara: '+Math.ceil(cart.wait)+' sn',clamp((v1.x+1)*400,90,710),clamp((1-v1.y)*240,55,430),18,COL.torch);
    else text('5 numara geldi! Bin!',clamp((v1.x+1)*400,110,690),clamp((1-v1.y)*240,55,430),20,COL.torch)}
  if(state==='won')return drawEnd();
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
  fragmentShader:'uniform sampler2D base,glow;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(base,u).rgb+texture2D(glow,u).rgb,1.);}'}),'base');
final.addPass(mix);final.addPass(new OutputPass());
const black=new THREE.MeshBasicMaterial({color:0}),glows=new Set([M.milk,M.gold,M.flame]);
function render(){const undo=[],bg=scene.background;
  scene.traverseVisible(o=>{if(!o.material)return;
    if(o.userData.noGlow)undo.push(o);
    else if(!glows.has(o.material)&&!o.userData.glow){const m=o.material;o.material=black;undo.push(()=>o.material=m)}});
  const off=undo.filter(o=>o.isObject3D);off.forEach(o=>o.visible=false);
  scene.background=null;glow.render();scene.background=bg;for(const f of undo)f.isObject3D?f.visible=true:f();
  mix.uniforms.glow.value=glow.readBuffer.texture;final.render()}

// ---------- hikâye sahneleri ----------
const castle=new THREE.Group(),stop=new THREE.Group();scene.add(castle,stop);
function tiled(m,x,y){const c=m.clone();c.map=m.map.clone();c.map.wrapS=c.map.wrapT=THREE.RepeatWrapping;c.map.repeat.set(x,y);return c}
{ // Süt Kalesi: menü ve kaçış
  const wall=tiled(M.wall,10,2),tower=tiled(M.wall,4,3);wall.color.set('#8a8896');tower.color.set('#8a8896');
  part(castle,new THREE.PlaneGeometry(60,40),tiled(M.floor,60,40),0,0,0,-Math.PI/2).material.color.set('#3d3b4c');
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
  part(stop,new THREE.PlaneGeometry(60,4),tiled(M.floor,60,4),0,0,-0.5,-Math.PI/2).material.color.set('#55536a');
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
const look=(x,y,z,tx,ty,tz)=>{camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld()};
function drawCastle(){const won=state==='won',c=castle.cart,b=castle.girl,x=won?-3+winT*1.5:1.9;mood(won?0.75:0,0,0,-4,12,9);
  setLights(castle.fl.map((f,i)=>{const k=Math.sin(clock*11+i*2)*0.5+Math.sin(clock*23+i)*0.5;f.scale.set(1,1.5+k*0.25,1);return [f.position.x,1.6,-2,6*(1+k*0.12)]}));
  lantern.position.set(won?x+0.5:-0.5,1.1,3.9);c.position.set(x,won?Math.abs(Math.sin(winT*9))*0.02:0,won?1.2:0.9);c.rotation.y=won?0:0.12;rollCart(c,won?winT*1.5:0);pose(b,0,won);
  if(won){b.position.set(x+0.08,0.55+c.position.y,1.3);b.rotation.set(0,1.15,0);b.scale.setScalar(1)}else{b.position.set(-0.75,Math.abs(Math.sin(clock*1.6))*0.015,2.3);b.rotation.set(0,0.3+Math.sin(clock*0.7)*0.15,0);b.scale.setScalar(1.15)}
  if(won)look(x*0.8,1.9,7,x*0.8,1.1,0);else look(Math.sin(clock*0.2)*0.25,1.7,7.6,0,0.85,0)}
function drawStop(){const won=state==='won',t=won?winT:storyT,b=stop.girl,up=won?ramp(t,WIN.bus,WIN.bus+1):0;mood(won?0.9:0,0,0,6,12,9);
  setLights([[-1,2,-0.5,5,'#ffd9a0'],[2.7,2.6,1,4,'#ffd9a0'],[1,2,-0.5,3,'#ffd9a0']]);lantern.position.set(0,1.3,0.8);
  const sleepy=won?1-ramp(t,WIN.stop+0.5,WIN.stop+1.4):t<STORY.nod?0:Math.max(ramp(t,STORY.nod,STORY.shut-1)*0.8,0)+0.2*Math.abs(Math.sin(t*2));
  pose(b,Math.min(1,sleepy),up<0.5);b.position.set(0.2+up*0.5,up<0.5?0.36:0,-0.9+up*1.5);b.rotation.set(0,up*-0.9,0);b.scale.setScalar(1.15);
  stop.bus.visible=won;stop.bus.position.set(-11+ramp(t,WIN.bus,WIN.text)*8.2,-0.05,2.9);
  if(won)look(0,2,8.6,-0.6,1.15,0);else{const k=ramp(t,0,STORY.shut);look(0.4-k*0.2,1.5,6-k*2.8,0.1,1.05-k*0.05,-0.9)}}
// Zindanda uyanış: 1. bölümün kendisinde, yerden kalkar; kamera oyun açısına çekilir.
function wakeUp(){const t=storyT,b=W.girl,up=ramp(t,STORY.open+0.3,STORY.legend-0.3),k=ramp(t,STORY.legend,STORY.end);
  b.rotation.set(-Math.PI/2*(1-up),0.35,0);b.position.y=0.22*(1-up);pose(b,1-ramp(t,STORY.wake+0.8,STORY.open+0.3));
  const a=THREE.MathUtils.degToRad(42+k*(V.pitch-42)),d=4.4+k*(V.distance-4.4),x=U(P.x)+(camTarget.x-U(P.x))*k,z=U(P.y)+(camTarget.z-U(P.y))*k;
  look(x,Math.sin(a)*d,z+Math.cos(a)*d,x,0.35*(1-k),z)}

window.drawScene=()=>{}; // menü/final arka planını artık 3D sahne çiziyor
let lastT=0;
window.draw=()=>{const now=performance.now(),dt=Math.min(0.05,(now-lastT)/1000);lastT=now;resize();
  castle.visible=state==='menu'||(state==='won'&&winT<WIN.stop);stop.visible=(state==='story'&&storyT<STORY.wake)||(state==='won'&&winT>=WIN.stop);world.visible=!castle.visible&&!stop.visible;
  if(castle.visible)drawCastle();else if(stop.visible)drawStop();
  else{if(builtMap!==map)build();
    const cx=map[0].length/2,cz=map.length/2;if(lv===1)mood(0,cx,cz,-12,16,6.5);else mood(lv===2?0.25+0.75*(1-timeLeft/CFG.time):0,cx,cz,-9,18,-7,0.3);
    updateWalls(dt);updateActors(dt);updateTrail();updateBits(dt);updateTorches();updateCamera(dt);if(state==='story')wakeUp()}
  render();g.clearRect(0,0,800,480);if(!drawIntro())drawHud()};
loadModels();
})();
