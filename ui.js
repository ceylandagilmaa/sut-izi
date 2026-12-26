// C: ses, menü, hikâye ve bitiş ekranları
let ac;function beep(f,d=0.1,type='triangle',v=0.08){try{ac=ac||new AudioContext();const o=ac.createOscillator(),a=ac.createGain();
  o.type=type;o.frequency.value=f*(0.95+Math.random()*0.1);a.gain.setValueAtTime(v,ac.currentTime);a.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+d);
  o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
// Açılış (sn): durakta bekler → gözleri kapanır → Harput zindanında uyanır → oyun başlar. Tık: atla.
const STORY={nod:1.5,shut:3.5,ruya:4,kapi:9.2,wake:13.5,open:14.8,legend:16,gec:18.1,end:19};
// Final (sn): at arabası kaleden uzaklaşır → gözler kapanır/açılır, durak → 5 numara gelir → yazılar.
const WIN={shut:4.5,stop:5.5,bus:10,text:13};
const ramp=(t,a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k)};
function eyelids(c){if(c<=0)return;g.fillStyle='#020208'; // c: 0 açık, 1 kapalı
  for(const s of [1,-1]){const y=s>0?0:480,h=y+s*(300*c-60);g.beginPath();g.moveTo(-5,y-s*5);g.lineTo(-5,h);
    g.quadraticCurveTo(400,h+s*120*c,805,h);g.lineTo(805,y-s*5);g.fill()}}
function caption(t,y=440,s=20,c=COL.milk){g.font=`bold ${s}px Georgia,serif`;const w=g.measureText(t).width+36;
  g.fillStyle='rgba(5,6,16,.72)';g.fillRect(400-w/2,y-s-6,w,s*1.9);text(t,400,y,s,c)}
// Uyurken görülen rüya: video/ara-sahne.mp4 (Harput Kalesi → zindan kapısı), oyunun saatine bağlı oynar.
const ruyada=()=>state==='story'&&storyT>STORY.ruya&&storyT<STORY.wake,ara=document.getElementById('ara');
function araSahne(){const v=ruyada();if(v===ara.hidden){ara.hidden=!v;if(v){ara.currentTime=0;ara.play().catch(()=>{})}else ara.pause()}
  if(v&&ara.error)storyT=STORY.wake;
  else if(v&&ara.currentTime>0&&ara.readyState>2&&!ara.ended)storyT=Math.min(STORY.ruya+ara.currentTime,STORY.wake-0.01)} // saat videoyu izler; ileri sarmak her sunucuda çalışmaz
function drawIntro(){araSahne();
  if(state==='menu'){drawScene();
    text('SÜT İZİ',400,74,66);text('Harput Kalesi’nden Kaçış',400,106,22,COL.torch);
    text('1122 · Gün doğmadan anahtarı bul, 5 numarayı yakala',400,130,15,'#d5d4e0');
    g.fillStyle='rgba(5,6,16,.78)';g.fillRect(0,388,800,92);
    text('Başlamak için tıkla',400,414,22,COL.torch);
    text('WASD yürü · Fare bak · Sol tık süt dök · E al/doldur · Shift sessiz · R yeniden · Esc duraklat',400,440,14,'#d5d4e0');
    text('Bu hikâye kurgudur; Harput’un farklı çağlarını tek gecede buluşturur.',400,466,13,'#b9b8c8');return true}
  if(state==='story'){const t=storyT;drawScene();
    const nod=0.45*Math.max(0,Math.sin((t-STORY.nod)*2.6))*(t>STORY.nod&&t<STORY.shut?1:0);
    if(!ruyada())eyelids(t<STORY.wake?Math.max(nod,ramp(t,STORY.shut-1.2,STORY.shut)):Math.max(1-ramp(t,STORY.wake,STORY.open),0.85*Math.max(0,1-Math.abs(t-STORY.open-0.35)/0.22),1-Math.min(1,Math.abs(t-STORY.gec)/0.3)));
    if(t<STORY.nod)caption('Fırat Üniversitesi durağı. 5 numara yine gecikti.');
    else if(ruyada()){const q=t-STORY.ruya;if(q>0.8&&q<4.4)caption('Rüyanda Harput Kalesi’ni ve Eğri Minare’yi görüyorsun...');else if(t>STORY.kapi-0.2&&t<STORY.wake-1.5)caption('Surların altında bir zindan kapısı aralanıyor...')}
    else if(t<STORY.wake)caption(t<STORY.shut?'Beklerken gözlerin kapanıyor...':'z z z',t<STORY.shut?440:250,t<STORY.shut?20:32);
    else if(t<STORY.legend)caption('Yıl 1122. Harput Kalesi’nin zindanında uyandın.');
    else{caption('Burası Süt Kalesi: su kıttı, harcı sütle karıldı.',408);caption('Çatlağa süt dök, taşlar yol versin. 5 numarayı kaçırma!',444,18,COL.torch)}
    text('Atlamak için tıkla',785,24,13,'#b9b8c8','right');return true}
  return false}
function drawEnd(){
  if(state==='play')return;if(state==='bilmece')return drawBilmece();
  if(state==='won'){const t=winT;drawScene();
    eyelids(t<WIN.stop?ramp(t,WIN.shut-0.8,WIN.shut):1-ramp(t,WIN.stop,WIN.stop+1));
    if(t<WIN.shut)return caption('At arabalı 5 numaraya yetiştin!');
    if(t<WIN.text)return t>WIN.stop+0.5?caption(t<WIN.bus+0.5?'Üç katman zindandan çıktım, beş numara hâlâ gelmemiş...':'Aa, 5 numara nihayet geliyor!'):undefined;
    g.fillStyle='rgba(5,6,16,.62)';g.fillRect(0,0,800,218);
    text('KAÇTIN!',400,62,52,COL.torch);text('Durakta uyandın. 5 numara nihayet geldi.',400,96,20);
    text('Süt Kalesi efsanesi',400,134,19,COL.torch);text('Su kıt, süt boldu; kalenin harcı sütle karıldı.',400,160,16);
    text('O yüzden taşları sütü hâlâ tanır.',400,184,16);
    return caption('Kalan süre: '+Math.ceil(timeLeft)+' sn · Tekrar için tıkla',450,17)}
  g.fillStyle='rgba(5,6,16,.8)';g.fillRect(0,0,800,480);
  if(state==='lost'){text('5 numarayı kaçırdın.',400,195,40,COL.guard);text('Sonrakini bekle.',400,238,26);text(msg,400,272,17,'#b9b8c8');
    text('Yeniden başlıyor... (hemen için R veya tık)',400,318,18,COL.torch)}
  else {text('DURAKLATILDI',400,230,32);text('Devam etmek için tıkla',400,270,18,COL.torch)}}
