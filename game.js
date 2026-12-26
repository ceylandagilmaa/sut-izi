// A: oynanış, nöbetçiler, kontroller
// ---------- ayarlar (tasarımcı buradan değiştirir) ----------
// Omuz kamerası: 1 kare (T=32 piksel) yaklaşık 2,6 metre. Hızlar buna göre düşük, süre ve iz ömürleri uzun.
const CFG={uyanik:1.5, // Ferman: 3. anahtardan sonra nöbetçi hızı çarpanı
  time:300,speed:46,quiet:25,guardSpeed:23,chaseSpeed:30,view:135,fov:0.65,
  detect:1.3,reach:75,use:52,maxMilk:3,prints:9,printLife:31,cartDelay:10,cartExtra:[5,4],seepLife:15,
  mouse:0.0022,startYaw:[0,-0.5,0]};
const look={yaw:0,pitch:0}; // bakış: yaw nöbetçinin dir açısıyla aynı düzende (0 = doğu)
const cv=document.getElementById('c'),g=cv.getContext('2d'),keys={};g.scale(2,2); // yazılar net olsun: 1600×960 tuval, 800×480 koordinat
let state='menu',lv=0,map,P,guards,milk,trail,timeLeft=CFG.time,levelStart=CFG.time,hasKey,key,door,jars,cart,msg='',msgT=0,clock=0,prints=0,stepD=0,mouse={x:0,y:0},shake=0,storyT=0,winT=0,lostT=0,gerilim=0; // gerilim: 2. bölümde duvar açılınca başlayan telaş (sn)
const mid=(x,y)=>({x:x*T+16,y:y*T+16}),tile=(x,y)=>(map[y|0]||[])[x|0]||'#';
const solid=(px,py)=>{const c=tile(px/T,py/T);return c==='#'||c==='C'};
const free=(x,y,r)=>!solid(x-r,y-r)&&!solid(x+r,y-r)&&!solid(x-r,y+r)&&!solid(x+r,y+r);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function sees(a,b){const n=Math.ceil(dist(a,b)/6);for(let i=1;i<n;i++)if(solid(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true}
function move(o,dx,dy,r){if(free(o.x+dx,o.y,r))o.x+=dx;if(free(o.x,o.y+dy,r))o.y+=dy}
function inShadow(p){return LEVELS[lv].shadows.some(s=>{let inside=false;for(let i=0,j=s.length-1;i<s.length;j=i++){
  const a=mid(...s[i]),b=mid(...s[j]);if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside})}
function say(t,s=3){msg=t;msgT=s}
function load(i){lv=i;const L=LEVELS[i];map=L.map.map(r=>r.split(''));jars=[];hasKey=false;cart=null;trail=[];milk=0;prints=0;gerilim=0;levelStart=timeLeft;look.yaw=CFG.startYaw[i];look.pitch=-0.08;
  map.forEach((r,y)=>r.forEach((c,x)=>{const p=mid(x,y);if(c==='P')P={...p};if(c==='K')key=p;if(c==='D')door=p;if(c==='J')jars.push(p);if('PKDJ'.includes(c))map[y][x]='.'}));
  guards=L.guards.map(w=>({...mid(...w[0]),way:w.map(a=>mid(...a)),i:1,dir:0,alert:0,path:[]}));say(L.hint,6)}
// Oyuncu takılmasın: ekranda mesaj yokken sıradaki görevi hatırlat.
function goal(){if(cart)return '5 numara yolda: kapının önünde bekle, nöbetçiden saklan.';
  if(hasKey)return 'Anahtar sende. Altın izi izle, ÇIKIŞ kapısının içine yürü.';
  if(!milk&&map.some(r=>r.includes('C')))return 'Süt küpünü (beyaz ağızlı testi) bul ve E ile doldur.';
  if(map.some(r=>r.includes('C')))return 'Parlayan çatlak duvara yaklaş, ortasına bakıp sol tıkla süt dök.';
  return 'Altın izi izle, anahtara gelince E ile bilmeceyi aç.'}
// Nöbetçi duvarlardan geçmesin diye kare bazlı en kısa yol.
function path(from,to){const s=[from.x/T|0,from.y/T|0],e=[to.x/T|0,to.y/T|0],prev={[s]:null},q=[s];
  while(q.length){const c=q.shift();if(c[0]===e[0]&&c[1]===e[1]){const out=[];for(let n=c;prev[n];n=prev[n])out.unshift(mid(...n));return out}
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[c[0]+dx,c[1]+dy],t=tile(...n);if(!(n in prev)&&t!=='#'&&t!=='C'){prev[n]=c;q.push(n)}}}return []}
function walk(gd,to,sp,dt){if(!gd.goal||dist(gd.goal,to)>8||!gd.path.length){gd.goal={...to};gd.path=path(gd,to)}
  const n=gd.path[0]||to,d=dist(gd,n);if(d<3){gd.path.shift();return}
  gd.dir=Math.atan2(n.y-gd.y,n.x-gd.x);const s=Math.min(sp*dt,d);gd.x+=Math.cos(gd.dir)*s;gd.y+=Math.sin(gd.dir)*s}
function canSee(gd,p,range){const d=dist(gd,p);let a=Math.atan2(p.y-gd.y,p.x-gd.x)-gd.dir;a=Math.atan2(Math.sin(a),Math.cos(a));
  return d<range&&Math.abs(a)<CFG.fov&&sees(gd,p)}
function lose(why){lostT=0;state='lost';msg=why;shake=0.3;beep(90,0.6,'sawtooth',0.15)}
function pour(){const t={x:mouse.x,y:mouse.y};if(dist(P,t)>CFG.reach)return say('Çok uzak: daha yakına ya da yere bak.',1.5);
  if(!milk)return say('Süt yok. Küpten doldur (E).',2);
  const tx=t.x/T|0,ty=t.y/T|0;
  if(tile(tx,ty)==='C'){map[ty][tx]='.';milk--;shake=0.15;beep(220,0.4);say('Süt harcı çözdü: geçit açıldı! Sütün izi nöbetçiyi çeker.',3);
    trail.push({...mid(tx,ty),life:CFG.seepLife,puddle:true,seep:true});
    if(lv===1){gerilim=12;say('Nöbetçi: “Süt izi!”',3.5);beep(150,0.5,'square')}} // geçitte kalan süt: nöbetçi izler, ayağı bulamaz
  else if(!solid(t.x,t.y)&&sees(P,t)){milk--;trail.push({x:t.x,y:t.y,life:CFG.printLife,puddle:true});beep(500,0.12,'sine')}}
function use(){const j=jars.find(j=>dist(P,j)<CFG.use);if(j){milk=CFG.maxMilk;beep(660,0.15);return say('Tulum doldu.',1.5)}
  if(!hasKey&&dist(P,key)<CFG.use)bilmeceAc()} // doğru cevap anahtarı verir
function anahtarAl(){hasKey=true;beep(880,0.15);beep(1320,0.3);
    if(lv===2){cart={wait:CFG.cartDelay,late:0};timeLeft=Math.max(timeLeft,60);say('KALE UYANDI! Nöbetçiler hızlandı. 5 numara yolda, saklan!',4);beep(150,1,'square')}
    else say('Anahtar alındı! Altın izi izle, ÇIKIŞ kapısına git.',2)}
function update(dt){clock+=dt;msgT-=dt;shake=Math.max(0,shake-dt);if(state==='won')winT+=dt;
  if(state==='lost'&&(lostT+=dt)>3)return retry(); // kaybedince kendiliğinden yeniden başlar
  if(state==='story'&&(storyT+=dt)>STORY.end)restartAll();if(state!=='play')return;
  gerilim=Math.max(0,gerilim-dt);if(msgT<=-5)say(goal(),5);
  timeLeft-=dt;if(timeLeft<=0){timeLeft=0;return lose('Gün doğdu!')}
  let dx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),dy=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  const quiet=keys.ShiftLeft||keys.ShiftRight,moving=dx||dy;
  if(window.pick3d){const f=-dy,s=dx,c=Math.cos(look.yaw),k=Math.sin(look.yaw);dx=c*f-k*s;dy=k*f+c*s} // bakılan yöne göre yürü
  if(moving){const n=Math.hypot(dx,dy),sp=(quiet?CFG.quiet:CFG.speed)*dt;move(P,dx/n*sp,dy/n*sp,9);
    for(const j of jars){const d=dist(P,j);if(d<20&&d>0)move(P,(P.x-j.x)/d*(20-d),(P.y-j.y)/d*(20-d),9)} // küpün içinden geçilmez
    
    stepD+=sp;if(stepD>20){stepD=0;if(prints>0){prints--;trail.push({x:P.x,y:P.y,life:CFG.printLife})}}}
  for(const m of trail){m.life-=dt;if(m.puddle&&!m.seep&&dist(P,m)<14){m.wet=m.wet??0;if(!m.wet){prints=CFG.prints;m.wet=1;say('Ayağın süte bulandı: iz bırakıyorsun!',2)}}else if(m.puddle&&dist(P,m)>24)m.wet=0}
  trail=trail.filter(m=>m.life>0);
  const hidden=inShadow(P);
  for(const gd of guards){
    const seen=!hidden&&canSee(gd,P,CFG.view);
    if(seen){gd.alert+=dt;gd.dir=Math.atan2(P.y-gd.y,P.x-gd.x);if(gd.alert>CFG.detect)return lose('Nöbetçi seni gördü!')}
    else{gd.alert=Math.max(0,gd.alert-dt);
      const near=trail.filter(m=>canSee(gd,m,CFG.view+30)||dist(gd,m)<40).sort((a,b)=>dist(gd,a)-dist(gd,b))[0];
      if(near){walk(gd,near,CFG.chaseSpeed*(cart?CFG.uyanik:1),dt);if(dist(gd,near)<12){near.life=near.puddle?Math.min(near.life,2.5):0;if(near.puddle)gd.dir+=dt*3}}
      else{const w=gd.way[gd.i];walk(gd,w,CFG.guardSpeed*(cart?CFG.uyanik:1),dt);if(dist(gd,w)<6)gd.i=(gd.i+1)%gd.way.length}}
    if(moving&&!quiet&&!hidden&&dist(gd,P)<48)gd.dir=Math.atan2(P.y-gd.y,P.x-gd.x);
    if(dist(gd,P)<17&&!hidden)return lose('Yakalandın!')}
  if(cart){cart.wait-=dt;
    if(cart.wait<=1&&cart.late<CFG.cartExtra.length){cart.wait+=CFG.cartExtra[cart.late++];say(cart.late===1?'5 numara yine gecikiyor...':'Yine gecikiyor! Sahte iz bırak, oyalan.',3);beep(160,0.5,'square')}if(cart.wait<=0&&dist(P,door)<30){state='won';winT=0;beep(523,0.2);beep(784,0.6)}}
  else if(dist(P,door)<20){if(!hasKey){if(msgT<=0)say('Kapı kilitli. Önce anahtar.',1.5)}else{beep(700,0.3);load(lv+1)}}}
function retry(){timeLeft=levelStart>20?levelStart:60;load(lv);state='play'}
function startStory(){timeLeft=CFG.time;load(0);storyT=0;state='story'}
function restartAll(){timeLeft=CFG.time;load(0);state='play'}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;
  if(e.code==='KeyE'&&state==='play')use();if(e.code==='KeyR'&&(state==='play'||state==='lost'))retry();
  if(e.code==='KeyP'){if(state==='play')state='pause';else if(state==='pause')state='play'}});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
// Fare kilidi: tıkla → kilitlenir, Esc → çözülür ve oyun duraklar. Tarayıcı izin vermezse kilitsiz de oynanır.
let lockFail=false;const locked=()=>document.pointerLockElement===cv;
function lockMouse(){if(!window.pick3d||locked())return;try{const p=cv.requestPointerLock();if(p&&p.catch)p.catch(()=>lockFail=true)}catch(e){lockFail=true}}
document.addEventListener('pointerlockchange',()=>{if(locked())lockFail=false;else if(state==='play')state='pause'});
document.addEventListener('mousemove',e=>{if(state!=='play'||!(locked()||lockFail))return;const m=v=>Math.max(-200,Math.min(200,v||0))*CFG.mouse;
  look.yaw+=m(e.movementX);look.pitch=Math.max(-1,Math.min(0.75,look.pitch-m(e.movementY)))});
cv.addEventListener('mousedown',e=>{cv.focus();if(state==='bilmece')return bilmeceSec(sikBul(e));const free=window.pick3d&&!locked()&&!lockFail;lockMouse();const r=cv.getBoundingClientRect();mouse={x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*480/r.height};
  if(window.pick3d)mouse=pick3d()||{x:-999,y:-999}; // 3D: ekranın ortasındaki nokta raycast ile bulunur
  if(state==='menu')startStory();else if(state==='won'){if(winT<WIN.text)winT=WIN.text;else startStory()}else if(state==='story')restartAll();else if(state==='lost')retry();else if(state==='pause')state='play';else if(state==='play'&&!free)pour()});
let last=0;function loop(t){const dt=Math.min(0.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
