// C: sesler. game.js'e dokunmaz: beep() çağrılarını sounds/ dosyalarına çevirir, gerisini oyun durumundan izler. M: ses aç/kapat.
(()=>{
const FILES=['step1','step2','step3','pour','wall_open','key','jar_fill','alert','caught','horse_cart','win','wind','torch','chain','drip','guard_step1','guard_step2','iron_door','drum'];
// beep frekansı → ses. Boş liste: önceki beep ile aynı olayın ikinci notası, çalınmaz.
const BEEP={90:['caught'],220:['pour','wall_open'],500:['pour'],660:['jar_fill'],880:['key'],1320:[],150:['alert'],160:['horse_cart',0.25],700:['iron_door'],523:['win'],784:[]};
const VOL={wind:0.35,torch:0.8,step:0.4,guard:0.9,ambient:0.3,drum:0.9}, HEAR={torch:4*T,guard:6*T};
const ctx=new AudioContext(),out=ctx.createGain(),buf={},loops={};out.connect(ctx.destination);
let muted=false,step=0,walked=0,lastP=null,lastLv=-1,cartHere=false,uyandi=false,acildi=false,nextAmbient=10;const guardWalk=new WeakMap();
function play(name,v=1){if(!buf[name]||ctx.state!=='running')return;const s=ctx.createBufferSource(),a=ctx.createGain();
  s.buffer=buf[name];a.gain.value=v;s.connect(a);a.connect(out);s.start()}
function loop(name){const s=ctx.createBufferSource(),a=ctx.createGain();s.buffer=buf[name];s.loop=true;a.gain.value=0;s.connect(a);a.connect(out);s.start();loops[name]=a}
// Çift tıklayınca (file://) tarayıcı fetch'e izin vermez: gömülü kopya yüklenir.
const gomulu=location.protocol==='file:'&&new Promise((ok,no)=>{const s=document.createElement('script');s.src='sounds/sounds.js';s.onload=ok;s.onerror=no;document.head.append(s)});
const al=n=>gomulu?gomulu.then(()=>Uint8Array.from(atob(SES[n]),c=>c.charCodeAt(0)).buffer):fetch(`sounds/${n}.ogg`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()});
for(const n of FILES)al(n).then(b=>ctx.decodeAudioData(b))
  .then(b=>{buf[n]=b;if(['wind','torch','drum'].includes(n))loop(n)}).catch(e=>console.warn('ses yüklenemedi:',n,e));
const oldBeep=beep;
beep=(f,...rest)=>{if(muted)return;const m=BEEP[f];if(!m)return oldBeep(f,...rest);const v=typeof m[1]==='number'?m[1]:1,names=m.filter(n=>typeof n==='string');
  if(names.some(n=>!buf[n]))return oldBeep(f,...rest);names.forEach(n=>play(n,v))}; // dosya yoksa eski bip kalır
const wake=()=>{if(!document.hidden)ctx.resume()};
addEventListener('mousedown',wake,true);addEventListener('keydown',e=>{wake();if(e.code==='KeyM'&&!e.repeat){muted=!muted;out.gain.value=muted?0:1}});
document.addEventListener('visibilitychange',()=>document.hidden?ctx.suspend():ctx.resume());
const near=(d,max)=>Math.max(0,1-d/max)**2;
const fade=(n,v)=>loops[n]&&loops[n].gain.setTargetAtTime(v,ctx.currentTime,0.2);
function torchDist(){let best=1e9;if(window.MESALE){for(const t of MESALE)best=Math.min(best,Math.hypot(P.x-t.x*T,P.y-t.z*T));return best}map.forEach((r,y)=>r.forEach((c,x)=>{if(c==='#'&&tile(x,y+1)==='.'&&x%5===2)best=Math.min(best,dist(P,{x:x*T+T/2,y:(y+1)*T}))}));return best} // art3d.js'teki meşale kuralı
function tick(){requestAnimationFrame(tick);
  const on=state==='play',uyanis=state==='story'&&storyT>STORY.wake;if(uyanis&&!uyandi){play('drip',0.6);setTimeout(()=>state==='story'&&play('chain',0.4),1800)}uyandi=uyanis;const kapi=state==='story'&&storyT>STORY.kapi;if(kapi&&!acildi)play('iron_door',0.7);acildi=kapi;fade('wind',state==='pause'||state==='lost'?0:ruyada()&&storyT<STORY.kapi?VOL.wind*2:VOL.wind);fade('torch',on||uyanis?VOL.torch*near(torchDist(),HEAR.torch):0);
  fade('drum',on&&cart?VOL.drum:0); // Ferman: 3. anahtar alınınca davullar
  if(!on){lastP=null;return}
  if(lv!==lastLv){lastLv=lv;lastP=null}
  if(lastP){const d=dist(P,lastP);if(d<T)walked+=d;if(walked>20){walked=0;play('step'+(1+step++%3),keys.ShiftLeft||keys.ShiftRight?VOL.step*0.35:VOL.step)}}
  lastP={x:P.x,y:P.y};
  for(const gd of guards){const w=guardWalk.get(gd)||{x:gd.x,y:gd.y,n:0,i:0,seen:false};w.n+=dist(gd,w);w.x=gd.x;w.y=gd.y;
    if(w.n>18){w.n=0;play('guard_step'+(1+w.i++%2),VOL.guard*near(dist(gd,P),HEAR.guard))}
    if(gd.alert>0&&!w.seen)play('alert',0.7);w.seen=gd.alert>0;guardWalk.set(gd,w)}
  const here=!!cart&&cart.wait<=0;if(here&&!cartHere)play('horse_cart');cartHere=here;
  if(clock>nextAmbient){nextAmbient=clock+8+Math.random()*12;play(Math.random()<0.6?'drip':'chain',VOL.ambient)}}
tick();
})();
