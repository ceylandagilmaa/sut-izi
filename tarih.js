// Harput tarihi: duvarlardaki taş kabartmalar ve sancaklar. Çizimler tuvalde yapılır, resim dosyası yok.
// yer: [bölüm, duvar karesi x, y, duvarın baktığı yön (dx, dy)]
const TARIH=[
 {ad:'Süt Kalesi',yil:'',bilgi:'Su kıt, süt boldu: efsaneye göre harcı sütle karıldı.',ciz:'sut',yer:[0,7,2,-1,0]},
 {ad:'Urartular',yil:'MÖ 8. yy',bilgi:'Kaleyi sarp kayanın üstüne ilk Urartular kurdu.',ciz:'urartu',yer:[0,11,0,0,1]},
 {ad:'Çubuk Bey',yil:'1085',bilgi:'Harput’u alıp burada bir Türk beyliği kurdu.',ciz:'atli',yer:[0,16,0,0,1]},
 {ad:'Belek Gazi',yil:'1115',bilgi:'Artuklu beyi. Haçlı tutsaklarını bu kalede tuttu.',ciz:'kilic',yer:[0,13,11,0,-1]},
 {ad:'Eğri Minare',yil:'1156',bilgi:'Ulu Cami’nin eğik minaresi, Artuklu döneminden.',ciz:'minare',yer:[2,4,14,0,-1]},
 {ad:'Osmanlı',yil:'1516',bilgi:'Harput, Yavuz Sultan Selim döneminde Osmanlı’ya geçti.',ciz:'lale',yer:[2,7,5,-1,0]}];
const SANCAK=[[0,7,6,-1,0],[0,4,7,0,1],[0,21,0,0,1],[0,18,12,1,0],[1,4,0,0,1],[1,12,2,-1,0],[1,16,14,0,-1],[2,0,5,1,0],[2,8,9,0,1],[2,16,9,0,1]];
const TARIH_CIZ=(()=>{
 const yol=(x,p,kapa=true)=>{x.beginPath();for(let i=0;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);if(kapa)x.closePath()};
 const kale=(x,a,b,k)=>{x.save();x.translate(a,b);x.scale(k,k);x.beginPath(); // tepesi mazgallı üç kule, ortada kapı
   for(const [l,w,h] of [[-100,46,70],[-58,34,104],[-24,48,150],[24,34,104],[54,46,70]]){x.rect(l,-h,w,h);for(let i=0;i<3;i++)x.rect(l+i*w*0.38,-h-10,w*0.24,11)}x.fill();
   yol(x,[-26,-160,0,-206,26,-160]);x.fill();yol(x,[-60,-114,-41,-144,-22,-114]);x.fill();yol(x,[22,-114,41,-144,60,-114]);x.fill();
   x.globalCompositeOperation='destination-out';x.beginPath();x.arc(0,-34,20,Math.PI,0);x.lineTo(20,2);x.lineTo(-20,2);x.fill();for(const [q,r] of [[0,-110],[-41,-80],[41,-80]]){x.beginPath();x.rect(q-4,r-10,8,20);x.fill()}x.restore()};
 const C={
  kale:x=>kale(x,0,95,1.15),
  sut:x=>{kale(x,46,120,0.8);x.save();x.translate(-78,-62);x.rotate(0.95);x.beginPath();x.ellipse(0,0,34,44,0,0,7);x.fill();x.fillRect(-14,-66,28,30);x.fillRect(-20,-72,40,9);x.restore();
    x.lineWidth=9;x.beginPath();x.moveTo(-18,-92);x.bezierCurveTo(20,-108,38,-90,40,-40);x.stroke();for(const [a,b] of [[30,-8],[52,-22]]){x.beginPath();x.arc(a,b,6,0,7);x.fill()}},
  urartu:x=>{yol(x,[-130,120,-104,54,-80,62,-60,28,60,28,86,58,108,46,132,120]);x.fill();kale(x,0,30,0.72);for(let i=0;i<7;i++){const a=-108+i*36;yol(x,[a,134,a+16,134,a+8,156]);x.fill()}},
  atli:x=>{x.beginPath();x.ellipse(0,40,66,30,0,0,7);x.fill();yol(x,[40,30,74,-34,112,-22,108,-6,84,-4,66,56]);x.fill();yol(x,[74,-34,80,-52,88,-32]);x.fill();
    for(const [a,b] of [[-52,-66],[-34,-26],[36,52],[50,74]]){x.lineWidth=13;x.beginPath();x.moveTo(a,56);x.lineTo(b,122);x.stroke()}x.lineWidth=11;x.beginPath();x.moveTo(-62,30);x.quadraticCurveTo(-98,40,-92,88);x.stroke();
    yol(x,[-18,24,-14,-52,18,-52,24,24]);x.fill();x.beginPath();x.arc(2,-72,17,0,7);x.fill();yol(x,[-18,-78,2,-108,22,-78]);x.fill();x.lineWidth=6;x.beginPath();x.moveTo(34,40);x.lineTo(34,-130);x.stroke();yol(x,[34,-130,-26,-112,34,-92]);x.fill()},
  kilic:x=>{for(const s of [-1,1]){x.save();x.rotate(s*0.72);yol(x,[-8,70,-8,-128,0,-150,8,-128,8,70]);x.fill();x.fillRect(-30,68,60,11);x.fillRect(-6,78,12,38);x.beginPath();x.arc(0,122,10,0,7);x.fill();x.restore()}
    x.save();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(0,8,66,0,7);x.fill();x.restore();x.lineWidth=9;x.beginPath();x.arc(0,8,56,0,7);x.stroke();x.beginPath();x.arc(0,8,15,0,7);x.fill();for(let i=0;i<8;i++){x.beginPath();x.arc(Math.cos(i*0.785)*36,8+Math.sin(i*0.785)*36,6,0,7);x.fill()}},
  minare:x=>{x.save();x.translate(34,118);x.rotate(-0.13);x.fillRect(-22,-190,44,190);yol(x,[-34,-190,34,-190,28,-206,-28,-206]);x.fill();x.fillRect(-15,-240,30,36);yol(x,[-20,-240,0,-282,20,-240]);x.fill();x.globalCompositeOperation='destination-out';for(const h of [-46,-94,-142])for(let i=0;i<4;i++){yol(x,[-20+i*11,h,-14.5+i*11,h-9,-9+i*11,h,-14.5+i*11,h+9]);x.fill()}x.restore();
    x.beginPath();x.arc(-66,72,48,Math.PI,0);x.fill();x.fillRect(-122,72,112,48);x.fillRect(-126,116,240,10)},
  lale:x=>{yol(x,[0,40,-46,0,-44,-78,-20,-44,0,-104,20,-44,44,-78,46,0]);x.fill();x.lineWidth=9;x.beginPath();x.moveTo(0,36);x.lineTo(0,136);x.stroke();for(const s of [-1,1]){x.beginPath();x.moveTo(0,126);x.quadraticCurveTo(s*56,104,s*60,20);x.quadraticCurveTo(s*18,64,0,126);x.fill();x.beginPath();x.arc(s*92,-60,20,0,7);x.fill();x.save();x.globalCompositeOperation='destination-out';x.beginPath();x.arc(s*92+7,-64,16,0,7);x.fill();x.restore()}}};
 // Çizim ayrı katmanda yapılır (delikler zemini silmesin), sonra renk ve kabartma payıyla basılır.
 const kat=(ad,w,h,cx,cy,k,renk)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.translate(cx,cy);x.scale(k,k);x.fillStyle=x.strokeStyle=renk;x.lineCap='round';C[ad](x);return c};
 const tuval=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
 return {
  sancak(){const [c,x]=tuval(512,800);x.beginPath();x.moveTo(0,0);x.lineTo(512,0);x.lineTo(512,590);x.lineTo(256,800);x.lineTo(0,590);x.closePath();x.clip();x.fillStyle='#5c0f1c';x.fillRect(0,0,512,800);
    for(let i=0;i<5000;i++){x.fillStyle=i%2?'rgba(0,0,0,.10)':'rgba(255,190,150,.05)';x.fillRect(noise(i,1)*512,noise(i,2)*800,2,9)}
    x.strokeStyle='#b98d4a';x.lineWidth=7;yol(x,[20,16,492,16,492,580,256,772,20,580]);x.stroke();x.lineWidth=2;yol(x,[34,30,478,30,478,573,256,754,34,573]);x.stroke();x.drawImage(kat('kale',512,800,256,250,1.25,'#c79d5c'),0,0);
    x.fillStyle='#c79d5c';x.textAlign='center';x.font='bold 84px Georgia,serif';x.fillText('HARPUT',256,470);x.font='bold 76px Georgia,serif';x.fillText('KALESİ',256,552);return c},
  kabartma(t){const w=512,h=640,[c,x]=tuval(w,h),[d,y]=tuval(w,h);x.fillStyle='#8d7f6e';x.fillRect(0,0,w,h);y.fillStyle='#808080';y.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){const a=noise(i,3)*w,b=noise(i,4)*h,q=1+noise(i,5)*3;x.fillStyle=i%2?'rgba(40,30,22,.16)':'rgba(255,240,215,.10)';x.fillRect(a,b,q,q);y.fillStyle=i%2?'rgba(0,0,0,.12)':'rgba(255,255,255,.10)';y.fillRect(a,b,q,q)}
    const kab=(cb)=>{cb(x,'rgba(30,20,12,.75)',5,6);cb(x,'rgba(255,240,214,.55)',-3,-3);cb(x,'#b5a48c',0,0);cb(y,'#e8e8e8',0,0)};
    kab((z,r,a,b)=>{z.save();z.translate(a,b);z.strokeStyle=r;z.lineWidth=16;z.strokeRect(20,20,w-40,h-40);z.lineWidth=4;z.strokeRect(40,40,w-80,h-80);z.drawImage(kat(t.ciz,w,h,w/2,262,1.25,r),0,0);
      z.fillStyle=r;z.textAlign='center';z.font='bold 62px Georgia,serif';if(t.yil)z.fillText(t.yil,w/2,508);z.font=`bold ${t.yil?54:64}px Georgia,serif`;z.fillText(t.ad,w/2,t.yil?570:548);z.restore()});return [c,d]}}})();
