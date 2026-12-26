// B: Mixamo animasyon durum makinesi (idle, walk, run, pour_milk).
// models/student_rig.glb yoksa hiçbir şey yapmaz; kız kiz3d.js'teki kodla hareket etmeye devam eder.
window.ANIM=(()=>{
const NAMES=['idle','walk','run','pour_milk'],FADE=0.2;
let rig=null,mixer=null,actions={},current=null;
async function load(height,scene){
  if(location.protocol==='file:')return;
  if(!(await fetch('models/student_rig.glb',{method:'HEAD'})).ok)return; // dosya henüz eklenmemiş
  const loader=new THREE.GLTFLoader(),model=await loader.loadAsync('models/student_rig.glb'),clips={};
  const take=(name,list)=>{const c=list.find(c=>c.name.toLowerCase()===name)||(list.length===1&&list[0]);if(c)clips[name]=c};
  for(const n of NAMES){const inside=model.animations.find(c=>c.name.toLowerCase()===n);if(inside){clips[n]=inside;continue}
    const url=`models/anim/${n}.glb`;if((await fetch(url,{method:'HEAD'})).ok)take(n,(await loader.loadAsync(url)).animations)}
  if(!clips.idle){console.warn('student_rig.glb: "idle" animasyonu yok, kod ile harekete devam.');return}
  const root=model.scene,box=new THREE.Box3().setFromObject(root),k=height/(box.max.y-box.min.y);
  root.scale.multiplyScalar(k);root.position.y=-box.min.y*k;
  root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});
  mixer=new THREE.AnimationMixer(root);
  for(const n in clips)actions[n]=mixer.clipAction(clips[n]);
  if(actions.pour_milk){actions.pour_milk.setLoop(THREE.LoopOnce);actions.pour_milk.clampWhenFinished=true}
  rig=new THREE.Group();rig.add(root);rig.visible=false;scene.add(rig)}
function play(name){const next=actions[name]||actions[name==='run'?'walk':'idle']||actions.idle;if(next===current)return;
  next.reset().setEffectiveWeight(1).play();if(current)current.crossFadeTo(next,FADE,false);current=next}
// body: kodla çizilen kız. Rig hazırsa onun yerine geçer (açılış sahnesi hariç).
function update(dt,body,{moving,quiet,pouring,intro}){if(!rig)return;
  rig.visible=!intro&&body.parent.visible;body.visible=!rig.visible;if(!rig.visible)return;
  rig.position.copy(body.position);rig.rotation.y=body.rotation.y;
  play(pouring?'pour_milk':!moving?'idle':quiet?'walk':'run');mixer.update(dt)}
return {load,update,get state(){return current&&current.getClip().name}}})();
