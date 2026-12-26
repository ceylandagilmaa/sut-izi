// B: oyun dünyasının çizimi
function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function text(t,x,y,s=16,c=COL.milk,al='center'){g.font=`bold ${s}px Georgia,serif`;g.textAlign=al;g.fillStyle=c;g.fillText(t,x,y)}
function drawCart(x,y){g.save();g.translate(x,y);
  poly('#3b2414',-30,-4,22,-4,18,10,-26,10);box(-30,-7,52,4,'#8a5a2b');       // kasa
  g.strokeStyle='#8a5a2b';g.lineWidth=3;g.beginPath();g.arc(-6,-8,20,Math.PI,0);g.stroke(); // tente kemeri
  poly('#c9bfa6',-26,-8,-22,-22,-6,-28,10,-22,14,-8);text('V',-6,-10,17,'#7a1f16');
  for(const wx of [-18,10]){circle(wx,12,9,'#170e07');g.strokeStyle='#a5743c';g.lineWidth=1.5;g.beginPath();g.arc(wx,12,8,0,7);
    for(let k=0;k<6;k++){g.moveTo(wx,12);g.lineTo(wx+Math.cos(k*1.05)*8,12+Math.sin(k*1.05)*8)}g.stroke()}
  box(22,3,14,2,'#8a5a2b');box(34,-4,20,11,'#4a2c1a');poly('#4a2c1a',48,-2,54,-17,62,-13,57,2);   // at
  for(const lx of [35,40,47,51])box(lx,7,3,12,'#2f1b0f');box(31,-4,4,12,'#1c100a');box(50,-17,4,13,'#1c100a');
  g.restore();g.lineWidth=1}
function drawMinaret(x,y,k){g.save();g.translate(x,y);g.scale(k,k);box(-13,-8,26,22,'#4a495a');g.rotate(0.13);
  box(-8,-74,16,68,'#6d6b7e');box(-8,-74,5,68,'#8886a0');for(let h=-66;h<-10;h+=11)box(-8,h,16,1,'#3a3948');
  box(-13,-80,26,6,'#8886a0');box(-6,-98,12,18,'#6d6b7e');box(-2,-94,4,9,'#f2a033');
  poly('#3a3948',-8,-98,0,-118,8,-98);circle(0,-119,2,'#f2a033');g.restore()}
// Menü ve final için gece manzarası: ay, yıldızlar, kale, eğri minare, at arabası.
function drawScene(){const sky=g.createLinearGradient(0,0,0,480);sky.addColorStop(0,'#04050f');sky.addColorStop(1,'#1b2250');
  g.fillStyle=sky;g.fillRect(0,0,800,480);
  for(let i=0;i<90;i++){g.globalAlpha=0.3+0.5*Math.abs(Math.sin(clock+i));box(noise(i,1)*800,noise(i,2)*260,1.5,1.5,'#f4f1e4')}g.globalAlpha=1;
  g.shadowColor='#f4f1e4';g.shadowBlur=35;circle(680,90,30,'#e8e6da');g.shadowBlur=0;circle(668,82,27,'#0a0d22');
  poly('#10132c',0,480,0,370,130,305,300,268,500,272,660,320,800,362,800,480);
  const wall='#080a18';box(190,226,390,62,wall);for(let x=190;x<580;x+=26)box(x,214,14,14,wall);
  for(const [tx,h] of [[175,100],[300,82],[545,112]]){box(tx,288-h,54,h,wall);for(let i=0;i<3;i++)box(tx+i*21,276-h,12,14,wall)}
  for(const [wx,wy] of [[200,215],[323,232],[570,205],[440,250]]){g.shadowColor=COL.torch;g.shadowBlur=14;box(wx,wy,5,9,COL.torch);g.shadowBlur=0}
  drawMinaret(104,340,1.25);poly('#05060f',0,480,0,392,250,362,520,388,800,372,800,480);drawCart(668,378)}
function draw(){g.save();if(shake>0)g.translate(Math.random()*6-3,Math.random()*6-3);
  g.fillStyle=COL.night;g.fillRect(-5,-5,810,490);
  if(drawIntro())return g.restore();
  drawTiles();
  drawTorches();
  for(const s of LEVELS[lv].shadows){g.fillStyle='rgba(5,7,18,.75)';g.beginPath();s.forEach((p,i)=>{const m=mid(...p);i?g.lineTo(m.x,m.y):g.moveTo(m.x,m.y)});g.fill()}
  if(lv===1)drawMinaret(20,404,1);
  for(const m of trail){g.globalAlpha=Math.min(1,m.life/3);circle(m.x,m.y,m.puddle?11:4,COL.milk)}g.globalAlpha=1;
  for(const j of jars){circle(j.x,j.y+2,11,'#7a4a24');circle(j.x,j.y-7,6,COL.milk)}
  if(!hasKey){g.shadowColor=COL.torch;g.shadowBlur=12+6*Math.sin(clock*5);g.strokeStyle=COL.torch;g.lineWidth=4;g.beginPath();g.arc(key.x-5,key.y,6,0,7);g.moveTo(key.x+1,key.y);g.lineTo(key.x+13,key.y);g.lineTo(key.x+13,key.y+7);g.stroke();g.shadowBlur=0;g.lineWidth=1}
  if(cart){if(cart.wait<=0)drawCart(door.x-4,door.y);else{g.strokeStyle=COL.torch;g.strokeRect(door.x-16,door.y-16,32,32);text('5 numara: '+Math.ceil(cart.wait)+' sn',door.x,door.y-22,13,COL.torch)}}
  else{g.fillStyle=hasKey?COL.torch:'#5a3a1e';g.fillRect(door.x-14,door.y-16,28,32);g.fillStyle='#222';g.fillRect(door.x-14,door.y-6,28,3);g.fillRect(door.x-14,door.y+6,28,3)}
  drawDarkness();
  for(const gd of guards){g.fillStyle=gd.alert>0?'rgba(200,64,47,.45)':'rgba(242,160,51,.2)';g.beginPath();g.moveTo(gd.x,gd.y);
    for(let i=0;i<=20;i++){const a=gd.dir-CFG.fov+CFG.fov*i/10;let d=0;while(d<CFG.view&&!solid(gd.x+Math.cos(a)*d,gd.y+Math.sin(a)*d))d+=5;g.lineTo(gd.x+Math.cos(a)*d,gd.y+Math.sin(a)*d)}g.fill();
    drawGuard(gd);
    if(gd.alert>0)text('!',gd.x,gd.y-16,22,COL.guard)}
  drawGirl();
  if(lv===2){g.fillStyle=`rgba(242,130,60,${0.3*(1-timeLeft/CFG.time)})`;g.fillRect(0,0,800,480)}
  g.fillStyle='rgba(8,10,25,.8)';g.fillRect(0,0,800,30);
  text(LEVELS[lv].name,10,20,15,COL.milk,'left');text('Süt '+'●'.repeat(milk)+'○'.repeat(CFG.maxMilk-milk),230,20,16);text('Anahtar '+(lv+(hasKey?1:0))+'/3',400,20,15,COL.torch);
  const s=Math.ceil(timeLeft);text('Şafağa '+(s/60|0)+':'+String(s%60).padStart(2,'0'),790,20,15,s<60?COL.guard:COL.milk,'right');
  if(msgT>0&&state==='play'){g.fillStyle='rgba(8,10,25,.85)';g.fillRect(90,448,620,28);text(msg,400,467,14)}
  drawEnd();
  g.restore()}

// Her karede aynı sonucu veren sözde rastgele sayı (taşlar titremesin).
const noise=(x,y,n=0)=>{const v=Math.sin(x*127.1+y*311.7+n*74.7)*43758.5453;return v-Math.floor(v)};
function drawTiles(){map.forEach((r,y)=>r.forEach((c,x)=>{const X=x*T,Y=y*T;
  if(c==='.'){ // zemin: iri, düzensiz döşeme taşı
    const l=13+noise(x,y)*3;g.fillStyle=`hsl(229,38%,${l}%)`;g.fillRect(X,Y,T,T);
    g.fillStyle=`hsl(229,40%,${l-6}%)`;g.fillRect(X,Y+T-1,T,1);g.fillRect(X+T-1,Y,1,T);
    if(noise(x,y,2)>0.8){g.fillRect(X+6+noise(x,y,3)*18,Y+6+noise(x,y,4)*18,3,2)}
    if(tile(x,y-1)!=='.'){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(X,Y,T,6)} // duvar dibi gölgesi
    return}
  g.fillStyle='#15151f';g.fillRect(X,Y,T,T); // harç
  for(let row=0;row<2;row++){const cut=row===(y%2)?16:8+(x%2)*14;
    for(const [from,to,n] of [[0,cut,row*2],[cut,T,row*2+1]]){const l=23+noise(x,y,n)*9;
      g.fillStyle=`hsl(245,7%,${l}%)`;g.fillRect(X+from+1,Y+row*16+1,to-from-2,14);
      g.fillStyle=`hsl(245,9%,${l+10}%)`;g.fillRect(X+from+1,Y+row*16+1,to-from-2,2)}}
  if(noise(x,y,9)>0.9){g.fillStyle='rgba(244,241,228,.35)';g.fillRect(X+7,Y+15,12,2)} // süt karışmış harç
  if(c==='C'){g.globalAlpha=0.8+0.2*Math.sin(clock*4);g.strokeStyle=COL.milk;g.lineWidth=3;g.beginPath();
    g.moveTo(X+8,Y+2);g.lineTo(X+19,Y+12);g.lineTo(X+11,Y+19);g.lineTo(X+23,Y+30);g.moveTo(X+19,Y+12);g.lineTo(X+28,Y+9);g.stroke();g.globalAlpha=1;g.lineWidth=1}}))}
function drawTorches(){map.forEach((r,y)=>r.forEach((c,x)=>{
  if(c!=='#'||y<1||tile(x,y+1)!=='.'||x%5!==2)return;
  const X=x*T+16,Y=y*T+22,f=Math.sin(clock*11+x)*0.5+Math.sin(clock*23+y*3)*0.5; // titreme
  g.globalCompositeOperation='lighter';
  const light=g.createRadialGradient(X,Y+8,4,X,Y+8,74+f*5);
  light.addColorStop(0,'rgba(242,150,45,.30)');light.addColorStop(1,'rgba(242,150,45,0)');
  g.fillStyle=light;g.fillRect(X-85,Y-77,170,170);g.globalCompositeOperation='source-over';
  g.fillStyle='#4a2f16';g.fillRect(X-2,Y-3,4,10);
  g.fillStyle=COL.torch;g.beginPath();g.moveTo(X-5,Y-3);g.quadraticCurveTo(X+f*3,Y-20-f*2,X+5,Y-3);g.fill();
  circle(X,Y-5,2.5,'#ffe9a8')}))}

const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
const girl={x:0,y:0,face:1,step:0};
function drawGirl(){const dx=P.x-girl.x,moved=Math.hypot(dx,P.y-girl.y);
  if(moved>0.1&&moved<20){girl.step+=moved/5;if(Math.abs(dx)>0.1)girl.face=Math.sign(dx)}else girl.step=0;
  girl.x=P.x;girl.y=P.y;
  const swing=Math.sin(girl.step)*3,bob=Math.abs(Math.cos(girl.step))*(girl.step?1.5:0);
  g.save();g.translate(P.x,P.y);g.globalAlpha=inShadow(P)?0.55:1;
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,12,10,4,0,0,7);g.fill();
  g.scale(girl.face,1);g.translate(0,-bob);
  box(-5+swing,8,4,5,'#3a241a');box(1-swing,8,4,5,'#3a241a');                 // ayaklar
  poly('#2f8f83',-5,-3,5,-3,10,10,-10,10);box(-9,7,18,2,'#f4f1e4');            // elbise
  box(-6,0,12,2,'#f2a033');                                                    // kuşak
  circle(8,3,4,'#8a5a2b');box(6,-2,4,3,'#f4f1e4');                             // süt tulumu
  circle(0,-9,8,'#4a2414');circle(1,-8,6,'#f2c9a0');                           // saç, yüz
  box(-6,-16,12,5,'#4a2414');box(-7,-13,4,9,'#4a2414');                        // kâkül
  for(let i=0;i<3;i++)circle(-8-i*0.5,-4+i*4+swing*i*0.2,3-i*0.4,'#4a2414');   // örgü
  box(-11,6,4,2,'#c8402f');                                                    // kurdele
  box(1,-9,2,2,'#1a1020');box(5,-9,2,2,'#1a1020');
  g.restore()}
function drawGuard(gd){const face=Math.cos(gd.dir)<0?-1:1,swing=Math.sin(clock*8+gd.x/9)*2;
  g.save();g.translate(gd.x,gd.y);
  g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,13,11,4,0,0,7);g.fill();
  g.scale(face,1);
  box(-6+swing,7,5,7,'#221a22');box(1-swing,7,5,7,'#221a22');
  poly(COL.guard,-8,-4,8,-4,9,9,-9,9);box(-8,3,16,3,'#4a2f16');                // zırh, kemer
  circle(0,-9,6,'#e0b088');box(1,-10,2,2,'#1a1020');box(1,-6,6,2,'#2b1b14');   // yüz, bıyık
  poly('#9a9aa6',-8,-10,-6,-16,0,-21,6,-16,8,-10);                             // miğfer
  box(10,-20,2,34,'#6b4a2a');poly('#d8d8e0',8,-20,11,-28,14,-20);              // mızrak
  g.restore()}

const dark=document.createElement('canvas');dark.width=800;dark.height=480;const dg=dark.getContext('2d');
function hole(x,y,r,a=1){const l=dg.createRadialGradient(x,y,r*0.2,x,y,r);l.addColorStop(0,`rgba(0,0,0,${a})`);l.addColorStop(1,'rgba(0,0,0,0)');
  dg.fillStyle=l;dg.fillRect(x-r,y-r,r*2,r*2)}
function drawDarkness(){const dawn=lv===2?0.35*(1-timeLeft/CFG.time):0;
  dg.globalCompositeOperation='source-over';dg.clearRect(0,0,800,480);dg.fillStyle=`rgba(3,4,12,${0.64-dawn})`;dg.fillRect(0,0,800,480);
  dg.globalCompositeOperation='destination-out';
  hole(P.x,P.y,145,0.95);if(lv===1)hole(30,350,80,0.85);
  map.forEach((r,y)=>r.forEach((c,x)=>{if(c==='#'&&tile(x,y+1)==='.'&&y>0&&x%5===2)hole(x*T+16,y*T+30,90,0.85);if(c==='C')hole(x*T+16,y*T+16,30,0.6)}));
  if(!hasKey)hole(key.x,key.y,55);hole(door.x,door.y,55,0.8);for(const j of jars)hole(j.x,j.y,40,0.7);for(const m of trail)hole(m.x,m.y,18,0.6);
  g.drawImage(dark,0,0);
  const v=g.createRadialGradient(400,240,220,400,240,500);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');
  g.fillStyle=v;g.fillRect(0,0,800,480)}
