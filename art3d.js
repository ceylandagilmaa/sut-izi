// A: oyun dünyasının 3D çizimi (Three.js). Kurallar game.js'te; burası yalnızca onun verisini çizer.
// Ölçek: 1 birim = 1 kare (T piksel). Oyundaki x → x, oyundaki y → z.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneModel} from 'three/addons/utils/SkeletonUtils.js';

// ---------- ayarlar ----------
const V={levels:[0],          // 3D çizilen bölümler; diğerleri art.js ile 2D kalır
  wallH:0.95,lowH:0.28,       // duvar boyu / oyuncunun önündeki duvarın alçalmış boyu
  fov:38,pitch:60,distance:14.5,follow:5};

const canvas=document.getElementById('c3d');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
const scene=new THREE.Scene();scene.background=new THREE.Color('#05060f');
const camera=new THREE.PerspectiveCamera(V.fov,5/3,0.1,60);
const world=new THREE.Group();scene.add(world); // bölüm değişince baştan kurulan her şey
const U=v=>v/T;

// ---------- ışık ----------
scene.add(new THREE.HemisphereLight('#9fb0ff','#2a2433',1.6));
const moon=new THREE.DirectionalLight('#b9c8ff',2);moon.position.set(4,16,-2);scene.add(moon,moon.target);

// ---------- malzemeler ----------
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:0.85,...o});
function stoneTexture(paint){const c=document.createElement('canvas');c.width=c.height=128;paint(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const wallTex=stoneTexture(x=>{x.fillStyle='#55525c';x.fillRect(0,0,128,128);
  for(let r=0;r<3;r++)for(const [a,b,n] of r%2?[[0,40,1],[40,128,2]]:[[0,76,3],[76,128,4]]){
    const l=68+noise(r,n)*20;x.fillStyle=`hsl(245,6%,${l}%)`;x.fillRect(a+2,r*43+2,b-a-4,39);
    x.fillStyle=`hsl(245,8%,${l+8}%)`;x.fillRect(a+2,r*43+2,b-a-4,4)}});
const floorTex=stoneTexture(x=>{x.fillStyle='#8f93a8';x.fillRect(0,0,128,128);x.fillStyle='#c9ccdc';x.fillRect(3,3,122,122);
  for(let i=0;i<60;i++){x.fillStyle=`rgba(70,74,100,${noise(i,5)*0.3})`;x.fillRect(noise(i,1)*122,noise(i,2)*122,4,3)}});
const M={wall:mat('#ffffff',{map:wallTex}),floor:mat('#ffffff',{map:floorTex,roughness:0.95}),
  crackWall:mat('#d9d2c4',{map:wallTex}),
  milk:mat(COL.milk,{emissive:COL.milk,emissiveIntensity:0.55,roughness:0.4}),
  gold:mat(COL.torch,{emissive:COL.torch,emissiveIntensity:0.9,metalness:0.3,roughness:0.4}),
  flame:new THREE.MeshBasicMaterial({color:'#ff9a2e'}),
  wood:mat('#6b4322'),darkWood:mat('#4a2f16'),clay:mat('#9a5c2c'),iron:mat('#9a9aa6',{metalness:0.6,roughness:0.45}),
  dress:mat('#2f8f83'),white:mat(COL.milk),sash:mat(COL.torch),skin:mat('#f2c9a0'),hair:mat('#4a2414'),
  ribbon:mat(COL.guard),guard:mat(COL.guard),dark:mat('#221a22'),stoneDark:mat('#77747f')};

// ---------- basit şekiller ----------
function part(parent,geo,material,x=0,y=0,z=0,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,material);
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
const Box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Ball=r=>new THREE.SphereGeometry(r,20,14),
  Cyl=(a,b,h,n=20)=>new THREE.CylinderGeometry(a,b,h,n);
const shapes={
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
function buildGirl(){const b=new THREE.Group();b.feet=[-1,1].map(s=>part(b,Box(0.11,0.1,0.18),M.hair,s*0.09,0.05,0.03));
  part(b,Cyl(0.12,0.28,0.46),M.dress,0,0.32,0);part(b,Cyl(0.275,0.29,0.05),M.white,0,0.12,0);part(b,Cyl(0.17,0.18,0.05),M.sash,0,0.4,0);
  part(b,Ball(0.18),M.skin,0,0.7,0.02);part(b,Ball(0.205),M.hair,0,0.74,-0.04);
  for(const s of [-1,1])part(b,Ball(0.025),M.dark,s*0.07,0.68,0.19);
  b.braid=new THREE.Group();b.braid.position.set(0,0.66,-0.2);b.add(b.braid);
  for(let i=0;i<4;i++)part(b.braid,Ball(0.075-i*0.009),M.hair,0,-i*0.1,-0.02);part(b.braid,Box(0.13,0.05,0.05),M.ribbon,0,-0.37,-0.02);
  part(b,Ball(0.11),M.clay,0.24,0.36,0.05);part(b,Cyl(0.035,0.035,0.08),M.white,0.24,0.49,0.05);return b}

// ---------- models/*.glb : dosya varsa basit şeklin yerine geçer ----------
const HEIGHT={key:0.75,jar:0.6,arch:1.6,door:1.35,guard:1.25},models={};
function fit(obj,sx,sy=sx,sz=sx){const g=new THREE.Group();obj.scale.set(obj.scale.x*sx,obj.scale.y*sy,obj.scale.z*sz);
  const b=new THREE.Box3().setFromObject(obj),c=b.getCenter(new THREE.Vector3());
  obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b.min.y;g.add(obj);return g}
async function loadModels(){const loader=new GLTFLoader();
  await Promise.all(['wall',...Object.keys(HEIGHT)].map(async name=>{const url=`models/${name}.glb`;
    try{if(!(await fetch(url,{method:'HEAD'})).ok)return;
      const obj=(await loader.loadAsync(url)).scene,s=new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
      models[name]=name==='wall'?fit(obj,1/s.x,V.wallH/s.y,1/s.z):fit(obj,HEIGHT[name]/s.y);
      models[name].traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})}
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
  world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.own){o.geometry.dispose();o.material.dispose()}});world.clear();
  W={walls:[],wallMeshes:[],cracks:[],torches:[],jars:[],guards:[],trail:new Map()};builtMap=map;
  const floors=[];
  map.forEach((r,y)=>r.forEach((c,x)=>{if(c!=='#')floors.push([x,y]);
    if(c==='#')W.walls.push({x,y,h:1});if(c==='C')W.cracks.push(crack(x,y));
    if(c==='#'&&y>0&&tile(x,y+1)==='.'&&x%5===2)W.torches.push(torch(x,y))}));
  // zemin
  const fl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),M.floor,floors.length),col=new THREE.Color();
  floors.forEach(([x,y],i)=>{fl.setMatrixAt(i,m4.makeTranslation(x+0.5,0,y+0.5));fl.setColorAt(i,col.setHSL(0.63,0.3,0.36+noise(x,y)*0.1))});
  fl.receiveShadow=true;world.add(fl);W.floor=fl;
  // duvarlar
  for(const p of wallParts()){const im=new THREE.InstancedMesh(p.geo,p.material,W.walls.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;
    W.walls.forEach((w,i)=>{im.setMatrixAt(i,m4.makeTranslation(w.x+0.5,0,w.y+0.5));im.setColorAt(i,col.setHSL(0.68,0.08,0.42+noise(w.x,w.y,1)*0.14))});
    im.computeBoundingSphere();world.add(im);W.wallMeshes.push(im)}
  // eşyalar
  for(const j of jars){const o=at(make('jar'),j);part(o,Cyl(0.17,0.17,0.03),M.milk,0,0.57,0);world.add(o)}
  W.key=at(make('key'),key);world.add(W.key);
  W.door=at(new THREE.Group(),door);W.door.add(make('arch'));W.hinge=new THREE.Group();W.hinge.position.x=-0.4;
  const leaf=make('door');leaf.position.x=0.4;W.hinge.add(leaf);W.door.add(W.hinge);world.add(W.door);
  // karakterler
  W.girl=buildGirl();world.add(W.girl);W.girlPos={x:P.x,y:P.y,step:0};
  for(const gd of guards){const body=make('guard');world.add(body);W.guards.push({body,cone:cone()})}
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
    if(!m){m=new THREE.Mesh(t.puddle?puddleGeo:printGeo,M.milk.clone());m.material.transparent=true;m.position.set(U(t.x),0.02,U(t.y));world.add(m);W.trail.set(t,m)}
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
  const step=w=>{const dz=w.y-pz,want=dz>-0.1&&dz<1.3&&Math.abs(w.x+0.5-px)<1.6?V.lowH/V.wallH:1;
    if(Math.abs(w.h-want)<0.002)return false;w.h+=(want-w.h)*k;return true};
  W.walls.forEach((w,i)=>{if(!step(w))return;changed=true;m4.compose(v1.set(w.x+0.5,0,w.y+0.5),q0,v2.set(1,w.h,1));for(const im of W.wallMeshes)im.setMatrixAt(i,m4)});
  if(changed)for(const im of W.wallMeshes)im.instanceMatrix.needsUpdate=true;
  W.cracks=W.cracks.filter(c=>{if(map[c.y][c.x]==='C'){step(c);c.g.scale.y=c.h;return true}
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
  W.key.visible=!hasKey;W.key.rotation.y=clock*1.6;W.key.position.y=0.1+Math.sin(clock*2.5)*0.05;
  W.hinge.rotation.y+=((hasKey?-1.9:0)-W.hinge.rotation.y)*(1-Math.exp(-5*dt))}
function updateTorches(){for(const t of W.torches){const f=Math.sin(clock*11+t.x)*0.5+Math.sin(clock*23+t.y*3)*0.5;t.flame.scale.set(1-f*0.08,1.5+f*0.25,1-f*0.08)}}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio,2);
  if(renderer.getPixelRatio()!==r||canvas.width!==Math.floor(w*r)||canvas.height!==Math.floor(h*r)){renderer.setPixelRatio(r);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}}

// ---------- tıklama: ekran noktası → oyun noktası ----------
const ray=new THREE.Raycaster(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const in3d=()=>V.levels.includes(lv)&&(state==='play'||state==='pause'||state==='lost');
window.pick3d=m=>{if(!in3d()||!W)return null;
  ray.setFromCamera(new THREE.Vector2(m.x/400-1,1-m.y/240),camera);
  // Duvara tıklanırsa nokta o karenin içinde kalsın ki oyun doğru kareyi görsün.
  const cell=(x,y,p)=>({x:clamp(p.x,x+0.03,x+0.97)*T,y:clamp(p.z,y+0.03,y+0.97)*T});
  const hit=ray.intersectObjects([...W.wallMeshes,...W.cracks.map(c=>c.g)],true)[0];
  if(hit){const w=hit.instanceId!==undefined?W.walls[hit.instanceId]:W.cracks.find(c=>c.g===hit.object.parent);return cell(w.x,w.y,hit.point)}
  const p=ray.ray.intersectPlane(ground,v1);return p&&{x:p.x*T,y:p.z*T}};

// ---------- yazılar (saydam 2D katman, art.js'teki göstergeyle aynı) ----------
function drawHud(){g.clearRect(0,0,800,480);
  guards.forEach(gd=>{if(gd.alert>0){v1.set(U(gd.x),1.75,U(gd.y)).project(camera);text('!',(v1.x+1)*400,(1-v1.y)*240,34,'#ff5a3c')}});
  g.fillStyle='rgba(8,10,25,.8)';g.fillRect(0,0,800,30);
  text(LEVELS[lv].name,10,20,15,COL.milk,'left');text('Süt '+'●'.repeat(milk)+'○'.repeat(CFG.maxMilk-milk),230,20,16);text('Anahtar '+(lv+(hasKey?1:0))+'/3',400,20,15,COL.torch);
  const s=Math.ceil(timeLeft);text('Şafağa '+(s/60|0)+':'+String(s%60).padStart(2,'0'),790,20,15,s<60?COL.guard:COL.milk,'right');
  if(msgT>0&&state==='play'){g.fillStyle='rgba(8,10,25,.85)';g.fillRect(90,448,620,28);text(msg,400,467,14)}
  drawEnd()}
function render(){renderer.render(scene,camera)}

const draw2d=window.draw;let lastT=0;
window.draw=()=>{const now=performance.now(),dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  if(!in3d()){canvas.style.visibility='hidden';return draw2d()}
  canvas.style.visibility='';resize();if(builtMap!==map)build();
  updateWalls(dt);updateActors(dt);updateTrail();updateTorches();updateCamera(dt);render();drawHud()};
// Test için: kare koordinatını ekran pikseline çevirir.
window.__proj=(x,y,h=0)=>{const p=new THREE.Vector3(x,h,y).project(camera),r=canvas.getBoundingClientRect();return {x:r.left+(p.x+1)/2*r.width,y:r.top+(1-p.y)/2*r.height}};
loadModels();
