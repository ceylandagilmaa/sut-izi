// B: oyun dünyasının çizimi
function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function text(t,x,y,s=16,c=COL.milk,al='center'){g.font=`bold ${s}px Georgia,serif`;g.textAlign=al;g.fillStyle=c;g.fillText(t,x,y)}
function drawCart(x,y){g.fillStyle='#8a5a2b';g.fillRect(x-22,y-14,40,24);g.fillStyle='#4a2f16';circle(x-14,y+12,7,'#2b1b0d');circle(x+10,y+12,7,'#2b1b0d');
  circle(x+28,y-2,9,'#5b3a22');g.fillStyle='#5b3a22';g.fillRect(x+18,y-2,10,8);text('V',x-2,y+4,18)}
function draw(){g.save();if(shake>0)g.translate(Math.random()*6-3,Math.random()*6-3);
  g.fillStyle=COL.night;g.fillRect(-5,-5,810,490);
  if(drawIntro())return g.restore();
  drawTiles();
  drawTorches();
  for(const s of LEVELS[lv].shadows){g.fillStyle='rgba(5,7,18,.75)';g.beginPath();s.forEach((p,i)=>{const m=mid(...p);i?g.lineTo(m.x,m.y):g.moveTo(m.x,m.y)});g.fill()}
  if(lv===1){g.save();g.translate(18,400);g.rotate(0.13);g.fillStyle='#8a8894';g.fillRect(-7,-52,14,56);circle(0,-55,9,'#8a8894');g.restore()}
  for(const m of trail){g.globalAlpha=Math.min(1,m.life/3);circle(m.x,m.y,m.puddle?11:4,COL.milk)}g.globalAlpha=1;
  for(const j of jars){circle(j.x,j.y+2,11,'#7a4a24');circle(j.x,j.y-7,6,COL.milk)}
  if(!hasKey){g.shadowColor=COL.torch;g.shadowBlur=12+6*Math.sin(clock*5);g.strokeStyle=COL.torch;g.lineWidth=4;g.beginPath();g.arc(key.x-5,key.y,6,0,7);g.moveTo(key.x+1,key.y);g.lineTo(key.x+13,key.y);g.lineTo(key.x+13,key.y+7);g.stroke();g.shadowBlur=0;g.lineWidth=1}
  if(cart){if(cart.wait<=0)drawCart(door.x-4,door.y);else{g.strokeStyle=COL.torch;g.strokeRect(door.x-16,door.y-16,32,32);text('V numara: '+Math.ceil(cart.wait)+' sn',door.x,door.y-22,13,COL.torch)}}
  else{g.fillStyle=hasKey?COL.torch:'#5a3a1e';g.fillRect(door.x-14,door.y-16,28,32);g.fillStyle='#222';g.fillRect(door.x-14,door.y-6,28,3);g.fillRect(door.x-14,door.y+6,28,3)}
  for(const gd of guards){g.fillStyle=gd.alert>0?'rgba(200,64,47,.45)':'rgba(242,160,51,.2)';g.beginPath();g.moveTo(gd.x,gd.y);
    for(let i=0;i<=20;i++){const a=gd.dir-CFG.fov+CFG.fov*i/10;let d=0;while(d<CFG.view&&!solid(gd.x+Math.cos(a)*d,gd.y+Math.sin(a)*d))d+=5;g.lineTo(gd.x+Math.cos(a)*d,gd.y+Math.sin(a)*d)}g.fill();
    circle(gd.x,gd.y,11,COL.guard);circle(gd.x+Math.cos(gd.dir)*7,gd.y+Math.sin(gd.dir)*7,4,'#f0c8a0');
    if(gd.alert>0)text('!',gd.x,gd.y-16,22,COL.guard)}
  g.globalAlpha=inShadow(P)?0.55:1;circle(P.x,P.y,10,'#7fb0a0');circle(P.x,P.y-3,5,'#f0c8a0');g.globalAlpha=1;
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
    const l=20+noise(x,y)*5;g.fillStyle=`hsl(229,38%,${l}%)`;g.fillRect(X,Y,T,T);
    g.fillStyle=`hsl(229,40%,${l-6}%)`;g.fillRect(X,Y+T-1,T,1);g.fillRect(X+T-1,Y,1,T);
    if(noise(x,y,2)>0.8){g.fillRect(X+6+noise(x,y,3)*18,Y+6+noise(x,y,4)*18,3,2)}
    if(tile(x,y-1)!=='.'){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(X,Y,T,6)} // duvar dibi gölgesi
    return}
  g.fillStyle='#33323f';g.fillRect(X,Y,T,T); // harç
  for(let row=0;row<2;row++){const cut=row===(y%2)?16:8+(x%2)*14;
    for(const [from,to,n] of [[0,cut,row*2],[cut,T,row*2+1]]){const l=38+noise(x,y,n)*12;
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
