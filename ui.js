// C: ses, menü, hikâye ve bitiş ekranları
let ac;function beep(f,d=0.1,type='triangle',v=0.08){try{ac=ac||new AudioContext();const o=ac.createOscillator(),a=ac.createGain();
  o.type=type;o.frequency.value=f*(0.95+Math.random()*0.1);a.gain.setValueAtTime(v,ac.currentTime);a.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+d);
  o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function drawIntro(){
  if(state==='menu'){text('SÜT İZİ',400,110,64);text('Harput Kalesi’nden Kaçış · 1122',400,148,18,COL.torch);text('“5 numarayı beklerken 900 yıl geçti.”',400,176,15,COL.stone);
    ['Zindan 36 metre derinde, yukarıda 100 basamak var.','Su kıttı; kalenin harcı sütle karıldı. O harç hâlâ sütü tanır.','Gün doğmadan üç anahtarı bul. Kapıda V numara bekleyecek. Belki.','',
     'WASD yürü · Shift sessiz · Sol tık süt dök · E al/doldur','R bölümü yeniden başlat · P duraklat'].forEach((t,i)=>text(t,400,205+i*28,16));
    text('Başlamak için tıkla',400,415,22,COL.torch);text('Hikâye kurgudur.',400,460,12,COL.stone);return true}
  if(state==='story'){['Fırat Üniversitesi durağı. 5 numara yine gecikti.','Beklerken gözlerin kapandı...','',
      'Uyandığında Harput Kalesi’nin zindanındasın.','Yıl 1122.'].forEach((t,i)=>text(t,400,160+i*36,20));
    text('Devam etmek için tıkla',400,400,18,COL.torch);return true}
  return false}
function drawEnd(){
  if(state!=='play'){g.fillStyle='rgba(8,10,25,.85)';g.fillRect(0,0,800,480);
    if(state==='won'){text('UYANDIN!',400,200,56,COL.torch);text('Durakta uyandın. 5 numara nihayet gelmiş.',400,245,20);text('Kalan süre: '+Math.ceil(timeLeft)+' sn · Tekrar için tıkla',400,295,16)}
    else if(state==='lost'){text('5 numarayı kaçırdın.',400,200,36,COL.guard);text(msg,400,240,18);text('Sonrakini bekle: R veya tık',400,290,18,COL.torch)}
    else text('DURAKLATILDI (P)',400,240,32)}}
