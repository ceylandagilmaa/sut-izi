// C: ses, menü, hikâye ve bitiş ekranları
let ac;function beep(f,d=0.1,type='triangle',v=0.08){try{ac=ac||new AudioContext();const o=ac.createOscillator(),a=ac.createGain();
  o.type=type;o.frequency.value=f*(0.95+Math.random()*0.1);a.gain.setValueAtTime(v,ac.currentTime);a.gain.exponentialRampToValueAtTime(0.001,ac.currentTime+d);
  o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function drawIntro(){
  if(state==='menu'){drawScene();
    text('SÜT İZİ',400,108,70);text('Harput Kalesi’nden Kaçış',400,146,24,COL.torch);
    text('1122 · Gün doğmadan üç anahtarı bul',400,168,16,'#b9b8c8');
    text('WASD yürü · Shift sessiz · Sol tık süt dök · E al/doldur · R yeniden · P duraklat',400,444,14,'#b9b8c8');
    text('Başlamak için tıkla',400,416,22,COL.torch);text('Hikâye kurgudur.',400,468,11,COL.stone);return true}
  if(state==='story'){drawScene();g.fillStyle='rgba(5,6,16,.82)';g.fillRect(0,0,800,480);
    ['Fırat Üniversitesi durağı. 5 numara yine gecikti.','Beklerken gözlerin kapandı...','',
     'Uyandığında Harput Kalesi’nin zindanındasın.','Yıl 1122.'].forEach((t,i)=>text(t,400,160+i*36,20));
    text('Devam etmek için tıkla',400,400,18,COL.torch);return true}
  return false}
function drawEnd(){
  if(state==='play')return;
  if(state==='won'){drawScene();g.fillStyle='rgba(5,6,16,.78)';g.fillRect(0,0,800,480);
    text('KAÇTIN!',400,130,56,COL.torch);text('Durakta uyandın. 5 numara nihayet gelmiş.',400,175,20);
    ['Süt Kalesi efsanesi','Su kıt, süt boldu; kalenin harcı sütle karıldı.','O yüzden taşları sütü hâlâ tanır.']
      .forEach((t,i)=>text(t,400,240+i*30,i?17:21,i?COL.milk:COL.torch));
    text('Kalan süre: '+Math.ceil(timeLeft)+' sn · Tekrar için tıkla',400,400,16);return}
  g.fillStyle='rgba(5,6,16,.86)';g.fillRect(0,0,800,480);
  if(state==='lost'){text('5 numarayı kaçırdın.',400,200,36,COL.guard);text(msg,400,240,18);text('Sonrakini bekle: R veya tık',400,290,18,COL.torch)}
  else text('DURAKLATILDI (P)',400,240,32)}
