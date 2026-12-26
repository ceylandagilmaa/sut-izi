// Anahtar öncesi tarihi bilmece. Her bölümün bir sorusu var; açıkken oyun (süre ve nöbetçiler) durur.
// Doğru şık dizide hep ilk yazılır, ekranda sırası karıştırılır.
const BILMECE=[
 {soru:'1115’te Harput’ta öne çıkan ve 1122 zindanıyla anılan komutan kimdir?',sik:['Belek Gazi','Çubuk Bey','Artuk Bey'],
  ipucu:'Artuklu beyidir; 1122’de Haçlı kontu Joscelin’i esir alıp Harput’ta tuttu.'},
 {soru:'Harput Kalesi efsanesine göre harca su yerine ne karıştırılmıştır?',sik:['Süt','Bal','Kül'],
  ipucu:'Su kıttı, bu boldu. Küpten doldurup çatlağa döktüğün şey.'},
 {soru:'Harput’ta Artuklu döneminden kalan, eğik duruşuyla bilinen yapı hangisidir?',sik:['Eğri Minare','Demir Kapı','Gözetleme Kulesi'],
  ipucu:'Ulu Cami’nin yanında yükselir, adını duruşundan alır.'}];
let bilmece=null; // {b: soru, sira: ekrandaki şıklar, yanlis: denenmiş yanlışlar, uste: farenin üstünde durduğu şık}
const SIK={x:200,w:400,h:40,y:i=>222+i*50};
function bilmeceAc(){const b=BILMECE[lv],sira=[0,1,2];for(let i=2;i>0;i--){const j=Math.random()*(i+1)|0;[sira[i],sira[j]]=[sira[j],sira[i]]}
  bilmece={b,sira,yanlis:[],uste:-1};state='bilmece';if(document.pointerLockElement)document.exitPointerLock()}
function bilmeceSec(i){if(state!=='bilmece'||!(i in bilmece.sira))return;
  if(bilmece.sira[i]!==0){if(!bilmece.yanlis.includes(i))bilmece.yanlis.push(i);beep(196,0.25);return}
  bilmece=null;state='play';lockMouse();anahtarAl();beep(1568,1.1,'sine',0.12);beep(2093,1.4,'sine',0.06)} // zil
const sikBul=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*800/r.width,y=(e.clientY-r.top)*480/r.height;return [0,1,2].findIndex(i=>x>SIK.x&&x<SIK.x+SIK.w&&y>SIK.y(i)&&y<SIK.y(i)+SIK.h)};
addEventListener('keydown',e=>{if(state!=='bilmece'||e.repeat)return;const m=/^(?:Digit|Numpad)([123])$/.exec(e.code);
  if(m)bilmeceSec(m[1]-1);else if(e.code==='Escape'){bilmece=null;state='pause'}});
document.addEventListener('mousemove',e=>{if(state==='bilmece')bilmece.uste=sikBul(e)});
function drawBilmece(){const B=bilmece,kutu=(x,y,w,h,r,dolgu,cizgi)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=dolgu;g.fill();g.strokeStyle=cizgi;g.lineWidth=1.5;g.stroke()};
  g.fillStyle='rgba(5,6,16,.62)';g.fillRect(0,0,800,480);kutu(110,64,580,368,12,'rgba(20,27,60,.97)',COL.torch); // gece laciverti, altın çerçeve
  text('Tarihi Bilmece',400,104,24,COL.torch);
  const satir=[''];g.font='bold 19px Georgia,serif';for(const k of B.b.soru.split(' ')){const s=(satir[satir.length-1]+' '+k).trim();if(g.measureText(s).width>500)satir.push(k);else satir[satir.length-1]=s}
  satir.forEach((s,i)=>text(s,400,(satir.length>1?146:160)+i*27,19));
  B.sira.forEach((n,i)=>{const y=SIK.y(i),kotu=B.yanlis.includes(i),ust=B.uste===i&&!kotu;kutu(SIK.x,y,SIK.w,SIK.h,8,ust?'rgba(242,160,51,.22)':'rgba(255,255,255,.05)',kotu?'rgba(200,64,47,.7)':ust?COL.torch:'rgba(242,160,51,.45)');
    text(String(i+1),SIK.x+24,y+27,18,kotu?'#8a5a55':COL.torch);text(B.b.sik[n],420,y+27,18,kotu?'#8d8a96':COL.milk)});
  if(B.yanlis.length)text('İpucu: '+B.b.ipucu,400,396,14,COL.torch);
  text(B.yanlis.length?'Yanlış. Tekrar dene: 1, 2, 3 ya da fareyle seç':'1, 2, 3 tuşlarıyla ya da fareyle seç · Esc: vazgeç',400,B.yanlis.length?418:404,13,'#b9b8c8')}
