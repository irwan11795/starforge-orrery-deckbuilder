// STARFORGE ORRERY — 9 Planets Align, 48 Star Cards, Every Orbit Rewrites Your Deck.
// A roguelike deckbuilder on a brass orrery: every card you play rotates one planet one step.
// When all 9 planets align on the golden spoke, the deck is rewritten — damage doubles,
// block doubles, and the whole hand is redrawn. Climb 9 orbits to the CELESTIAL WARDEN.
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const W = 1280, H = 800;
function fit(){ const s = Math.min(innerWidth/W, innerHeight/H); cv.width=W; cv.height=H;
  cv.style.width=(W*s)+'px'; cv.style.height=(H*s)+'px';
  cv.style.position='fixed'; cv.style.left=((innerWidth-W*s)/2)+'px'; cv.style.top=((innerHeight-H*s)/2)+'px'; }
addEventListener('resize', fit); fit();

const qs = new URLSearchParams(location.search);
let seed = parseInt(qs.get('seed')||'7',10)>>>0;
const rnd = ()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
const ri = (a,b)=>a+Math.floor(rnd()*(b-a+1));
const pick = a=>a[Math.floor(rnd()*a.length)];
const shuffle = a=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

// ---------- content ----------
const PLANETS = [
  {n:'EMBER',  c:'#ff7a4d', r:13}, {n:'TIDE',   c:'#4dc3ff', r:15}, {n:'VERDANT',c:'#5fe08a', r:14},
  {n:'GILDED', c:'#ffd24d', r:17}, {n:'CRIMSON',c:'#ff4d6d', r:15}, {n:'VIOLET', c:'#b98cff', r:16},
  {n:'FROST',  c:'#bfe9ff', r:14}, {n:'ONYX',   c:'#8d99c9', r:18}, {n:'AURORA', c:'#4dffd2', r:20},
];
const CARDS = [
  {n:'Comet Strike', cost:1, kind:'ATK', dmg:9,  planet:0, txt:'Deal 9. Rotate EMBER.'},
  {n:'Solar Flare',  cost:2, kind:'ATK', dmg:17, planet:3, txt:'Deal 17. Rotate GILDED.'},
  {n:'Meteor Fall',  cost:3, kind:'ATK', dmg:30, planet:4, txt:'Deal 30. Rotate CRIMSON.'},
  {n:'Star Lance',   cost:1, kind:'ATK', dmg:7,  planet:8, txt:'Deal 7. Rotate AURORA.'},
  {n:'Nova Burst',   cost:2, kind:'ATK', dmg:12, all:1, planet:5, txt:'Deal 12 to ALL. Rotate VIOLET.'},
  {n:'Tidal Slam',   cost:1, kind:'ATK', dmg:8,  planet:1, txt:'Deal 8. Rotate TIDE.'},
  {n:'Thorn Orbit',  cost:1, kind:'ATK', dmg:6,  block:6, planet:2, txt:'Deal 6, gain 6 Block.'},
  {n:'Frost Shard',  cost:0, kind:'ATK', dmg:4,  planet:6, txt:'Deal 4. Rotate FROST.'},
  {n:'Gravity Well', cost:2, kind:'ATK', dmg:10, weak:2, planet:7, txt:'Deal 10, Weak 2. Rotate ONYX.'},
  {n:'Aegis Ring',   cost:1, kind:'DEF', block:11, planet:6, txt:'Gain 11 Block. Rotate FROST.'},
  {n:'Brass Shield', cost:1, kind:'DEF', block:9,  planet:3, txt:'Gain 9 Block. Rotate GILDED.'},
  {n:'Nebula Veil',  cost:2, kind:'DEF', block:18, planet:5, txt:'Gain 18 Block. Rotate VIOLET.'},
  {n:'Verdant Ward', cost:1, kind:'DEF', block:7, heal:3, planet:2, txt:'Gain 7 Block, heal 3.'},
  {n:'Orbit Shift',  cost:0, kind:'SKL', draw:2, planet:-1, txt:'Draw 2. Rotate ANY planet.'},
  {n:'Star Chart',   cost:1, kind:'SKL', draw:3, planet:8, txt:'Draw 3. Rotate AURORA.'},
  {n:'Align the Ninth', cost:1, kind:'SKL', align:1, planet:-2, txt:'Snap the furthest planet into line.'},
  {n:'Second Dawn',  cost:2, kind:'SKL', energy:2, draw:1, planet:0, txt:'Gain 2 Energy, draw 1.'},
  {n:'Forge Blessing',cost:1, kind:'SKL', str:2, planet:3, txt:'Gain 2 Strength forever.'},
  {n:'Eclipse Edge', cost:2, kind:'ATK', dmg:14, vuln:2, planet:7, txt:'Deal 14, Vulnerable 2.'},
  {n:'Aurora Spear', cost:3, kind:'ATK', dmg:24, draw:2, planet:8, txt:'Deal 24, draw 2. Rotate AURORA.'},
];
const RELICS = [
  ['Brass Astrolabe','+1 Energy on turn 1'],['Comet Tail','First card each turn draws 1'],
  ['Golden Spoke','Alignment also heals 8'],['Starforge Hammer','+2 damage on ATK cards'],
  ['Orrery Key','Start each fight with 10 Block'],['Ninth Bell','Alignment grants 2 Energy'],
  ['Void Lens','Weak lasts +1 turn'],['Planetarium','+12 Max HP'],
];
const FOES = [
  {n:'VOID MOTH', hp:42, c:'#b98cff'}, {n:'RUST SERAPH', hp:58, c:'#ff9a4d'},
  {n:'ECLIPSE HOUND', hp:50, c:'#8d99c9'}, {n:'STAR REVENANT', hp:66, c:'#4dc3ff'},
  {n:'GILDED WRAITH', hp:74, c:'#ffd24d'}, {n:'NEBULA TITAN', hp:120, c:'#ff4d6d', elite:1},
  {n:'COMET WYRM', hp:104, c:'#5fe08a', elite:1},
];
const BOSS = {n:'CELESTIAL WARDEN', hp:340, c:'#ffd24d', boss:1};
const COMPANIONS = [
  {n:'ECLIPSE ACOLYTE', hp:72, c:'#b98cff', intentBase:9, kind:'acolyte'},
  {n:'COMET HOUND', hp:58, c:'#4dffd2', intentBase:12, kind:'hound'},
];

// ---------- state ----------
let G;
function newRun(){
  G = { mode:'map', hp:64, maxhp:64, gold:180, orbit:1, deck:[], relics:[], kills:0, aligns:0,
        planets:PLANETS.map((_,i)=> (i*3)%8 ), // angle step 0..7, 0 = golden spoke
        map:[], node:null, foes:[], hand:[], drawPile:[], discard:[], energy:3, block:0, str:0,
        turn:1, target:0, msg:'', draft:[], shop:[], flash:0, alignedNow:false, log:[] };
  const starter = [0,0,0,5,3,7,9,9,10,13,14,2];
  G.deck = starter.map(i=>({...CARDS[i]}));
  for(let o=1;o<=9;o++){
    const row=[]; const cnt = o===9?1:ri(2,3);
    for(let k=0;k<cnt;k++) row.push({ orbit:o, type: o===9?'boss':pick(['fight','fight','fight','elite','shop','rest','event']), done:false, x:0, y:0 });
    G.map.push(row);
  }
  G.relics.push(RELICS[4]);
}
const alignedCount = ()=>G.planets.filter(p=>p===0).length;
function say(m){ G.msg=m; G.log.unshift(m); G.log=G.log.slice(0,4); }

// ---------- combat ----------
function startFight(node){
  G.node=node; G.mode='combat'; G.turn=1; G.block=10; G.str=0; G.target=0;
  const pool = node.type==='boss'?[BOSS,...COMPANIONS]: node.type==='elite'?[pick(FOES.filter(f=>f.elite)), pick(FOES)] :
               shuffle([...FOES.filter(f=>!f.elite)]).slice(0, ri(1,2)+(G.orbit>5?1:0));
  G.foes = pool.map(f=>({ ...f, maxhp:f.hp+ (f.boss?0:G.orbit*4), hp:f.hp+(f.boss?0:G.orbit*4),
                         intent:0, weak:0, vuln:0, phase:ri(0,2) }));
  G.drawPile = shuffle([...G.deck]); G.discard=[]; G.hand=[];
  G.planets = PLANETS.map((_,i)=> (i*2+ri(0,3))%8 );
  rollIntents(); drawCards(5); G.energy=3;
  say(node.type==='boss'?'THE WARDEN TURNS THE ORRERY AGAINST YOU': node.type==='elite'?'AN ELITE GUARDS THIS ORBIT':'THE ORRERY SPINS — FIGHT!');
}
function rollIntents(){ for(const f of G.foes){ if(f.hp<=0) continue;
  const base = f.boss? [16,22,34][f.phase%3] : f.intentBase? f.intentBase : f.elite? ri(13,19) : ri(7,13);
  f.intent = base + (f.intentBase?0:Math.floor(G.orbit*0.8)); f.phase++; } }
function drawCards(n){ for(let i=0;i<n;i++){ if(!G.drawPile.length){ G.drawPile=shuffle(G.discard); G.discard=[]; }
  if(G.drawPile.length && G.hand.length<9) G.hand.push(G.drawPile.pop()); } }
function rotatePlanet(i){
  if(i===-1){ // any: rotate the one furthest from line
    let best=0,bd=-1; G.planets.forEach((p,k)=>{ const d=Math.min(p,8-p); if(d>bd){bd=d;best=k;} }); i=best; }
  if(i===-2){ let best=0,bd=-1; G.planets.forEach((p,k)=>{ const d=Math.min(p,8-p); if(d>bd){bd=d;best=k;} });
    G.planets[best]=0; checkAlign(); return; }
  G.planets[i]=(G.planets[i]+1)%8; checkAlign();
}
function checkAlign(){
  if(alignedCount()===9 && !G.alignedNow){
    G.alignedNow=true; G.aligns++; G.flash=1;
    if(G.relics.some(r=>r[0]==='Golden Spoke')) G.hp=Math.min(G.maxhp,G.hp+8);
    if(G.relics.some(r=>r[0]==='Ninth Bell')) G.energy+=2;
    say('ALL 9 PLANETS ALIGN — THE DECK IS REWRITTEN! DAMAGE x2');
  } else if(alignedCount()<9) G.alignedNow=false;
}
const mult = ()=> alignedCount()===9?2:1;
function playCard(idx){
  const c=G.hand[idx]; if(!c || c.cost>G.energy) return;
  G.energy-=c.cost; G.hand.splice(idx,1); G.discard.push(c);
  const hammer = G.relics.some(r=>r[0]==='Starforge Hammer')?2:0;
  if(c.dmg){ const d=(c.dmg+G.str+hammer)*mult();
    const hit=f=>{ const dd=f.vuln>0?Math.floor(d*1.5):d; f.hp-=dd; if(c.weak)f.weak+=c.weak; if(c.vuln)f.vuln+=c.vuln; };
    if(c.all) G.foes.filter(f=>f.hp>0).forEach(hit);
    else { let t=G.foes[G.target]; if(!t||t.hp<=0) t=G.foes.find(f=>f.hp>0); if(t) hit(t); } }
  if(c.block) G.block+=c.block*mult();
  if(c.heal) G.hp=Math.min(G.maxhp,G.hp+c.heal);
  if(c.draw) drawCards(c.draw);
  if(c.energy) G.energy+=c.energy;
  if(c.str) G.str+=c.str;
  rotatePlanet(c.planet);
  if(G.foes.every(f=>f.hp<=0)) winFight();
}
function endTurn(){
  for(const f of G.foes){ if(f.hp<=0) continue;
    let d=f.intent; if(f.weak>0){ d=Math.floor(d*0.75); f.weak--; } if(f.vuln>0)f.vuln--;
    const absorbed=Math.min(G.block,d); G.block-=absorbed; G.hp-=(d-absorbed);
    if(G.hp<=0){ G.hp=0; G.mode='lose'; return; } }
  G.discard.push(...G.hand); G.hand=[]; G.block=0; G.turn++; G.energy=3;
  if(G.turn===2 && G.relics.some(r=>r[0]==='Brass Astrolabe')) G.energy+=1;
  rollIntents(); drawCards(5);
}
function winFight(){
  G.kills+=G.foes.length; G.gold+=ri(35,70); G.node.done=true;
  if(G.node.type==='boss'){ G.mode='win'; return; }
  G.draft=shuffle([...CARDS]).slice(0,3).map(c=>({...c})); G.mode='draft';
  say('ORBIT CLEARED — DRAFT A STAR CARD (deck grows toward 48)');
}
function afterNode(){ G.orbit=Math.min(9,G.orbit+1); G.mode='map'; }

// ---------- drawing helpers ----------
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function txt(s,x,y,size,color,align='left',weight=800){ ctx.fillStyle=color; ctx.font=`${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign=align; ctx.textBaseline='middle'; ctx.fillText(s,x,y); }
function stars(){ const bg=ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#fff8e2'); bg.addColorStop(0.55,'#fdf0cd'); bg.addColorStop(1,'#f7e3b2');
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);
  let s=42; const r=()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; };
  for(let i=0;i<260;i++){ const x=r()*W,y=r()*H,rad=r()*1.8+0.4;
    ctx.globalAlpha=0.25+r()*0.75; ctx.fillStyle=r()>0.85?'#c98a1e':'#8a7bd8';
    ctx.beginPath(); ctx.arc(x,y,rad,0,7); ctx.fill(); }
  ctx.globalAlpha=1;
  const g=ctx.createRadialGradient(450,360,60,450,360,620);
  g.addColorStop(0,'rgba(255,210,77,0.30)'); g.addColorStop(0.55,'rgba(255,180,120,0.14)'); g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
function filigree(x,y,w,h){ ctx.strokeStyle='rgba(255,210,77,0.55)'; ctx.lineWidth=1.5; rr(x,y,w,h,10); ctx.stroke();
  ctx.strokeStyle='rgba(255,210,77,0.25)'; rr(x+5,y+5,w-10,h-10,7); ctx.stroke();
  for(const [cx,cy] of [[x+12,y+12],[x+w-12,y+12],[x+12,y+h-12],[x+w-12,y+h-12]]){
    ctx.fillStyle='#ffd24d'; ctx.beginPath(); ctx.arc(cx,cy,3,0,7); ctx.fill(); } }

function drawOrrery(cx,cy,R,scale=1){
  // golden spoke (alignment line)
  ctx.save(); ctx.translate(cx,cy);
  const grd=ctx.createLinearGradient(0,-R-30,0,R+30);
  grd.addColorStop(0,'rgba(255,210,77,0)'); grd.addColorStop(0.5,'rgba(255,210,77,0.5)'); grd.addColorStop(1,'rgba(255,210,77,0)');
  ctx.fillStyle=grd; ctx.fillRect(-7,-R-34,14,2*R+68);
  // rings
  for(let i=0;i<9;i++){ const rad=R*(0.24+i*0.095);
    ctx.strokeStyle=i%2?'rgba(169,106,10,0.55)':'rgba(109,76,190,0.5)'; ctx.lineWidth=i%3===0?2.4:1.3;
    ctx.beginPath(); ctx.ellipse(0,0,rad,rad*0.62,0,0,7); ctx.stroke();
    // tick marks
    for(let t=0;t<8;t++){ const a=t/8*Math.PI*2-Math.PI/2;
      ctx.fillStyle='rgba(169,106,10,0.75)';
      ctx.beginPath(); ctx.arc(Math.cos(a)*rad,Math.sin(a)*rad*0.62,1.8,0,7); ctx.fill(); } }
  // dense astrolabe dressing: outer arcs, gears, moons, comets, shards
  for(let i=0;i<3;i++){ const rad=R*(1.02+i*0.07);
    ctx.strokeStyle=`rgba(169,106,10,${0.45-i*0.08})`; ctx.lineWidth=2-i*0.4;
    ctx.beginPath(); ctx.ellipse(0,0,rad,rad*0.62,0,Math.PI*(0.08+i*0.3),Math.PI*(1.15+i*0.3)); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0,0,rad,rad*0.62,0,Math.PI*(1.25+i*0.3),Math.PI*(2.05+i*0.3)); ctx.stroke(); }
  const gear=(gx,gy,gr,teeth,col)=>{ ctx.save(); ctx.translate(gx,gy);
    ctx.strokeStyle=col; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(0,0,gr,0,7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0,0,gr*0.45,0,7); ctx.stroke();
    for(let t=0;t<teeth;t++){ const a=t/teeth*Math.PI*2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a)*gr,Math.sin(a)*gr);
      ctx.lineTo(Math.cos(a)*(gr+7),Math.sin(a)*(gr+7)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*gr*0.45,Math.sin(a)*gr*0.45); ctx.stroke(); }
    ctx.fillStyle='#ffe98a'; ctx.beginPath(); ctx.arc(0,0,3.5,0,7); ctx.fill(); ctx.restore(); };
  gear(-R*0.78,-R*0.52,26,12,'rgba(169,106,10,0.8)');
  gear(R*0.82,-R*0.40,20,10,'rgba(185,140,255,0.75)');
  gear(-R*0.66,R*0.55,18,10,'rgba(77,195,255,0.7)');
  gear(R*0.70,R*0.58,24,12,'rgba(169,106,10,0.7)');
  // small moons + comet trails + constellation lines
  let ms=97; const mr=()=>{ ms=(ms*1664525+1013904223)>>>0; return ms/4294967296; };
  const pts=[];
  for(let i=0;i<46;i++){ const a=mr()*Math.PI*2, rad=R*(0.3+mr()*0.85);
    const mx=Math.cos(a)*rad, my=Math.sin(a)*rad*0.62; pts.push([mx,my]);
    ctx.globalAlpha=0.5+mr()*0.5; ctx.fillStyle=mr()>0.7?'#c98a1e':'#7a68c9';
    ctx.beginPath(); ctx.arc(mx,my,1.4+mr()*2.6,0,7); ctx.fill(); }
  ctx.globalAlpha=1; ctx.strokeStyle='rgba(109,76,190,0.35)'; ctx.lineWidth=1;
  for(let i=0;i<pts.length-4;i+=4){ ctx.beginPath(); ctx.moveTo(pts[i][0],pts[i][1]);
    ctx.lineTo(pts[i+2][0],pts[i+2][1]); ctx.lineTo(pts[i+4][0],pts[i+4][1]); ctx.stroke(); }
  for(const [cx2,cy2,ang,col] of [[-R*0.9,-R*0.15,0.5,'#4dffd2'],[R*0.55,-R*0.72,2.6,'#ff8fa5'],[-R*0.35,R*0.78,-0.4,'#ffd24d']]){
    const cg=ctx.createLinearGradient(cx2,cy2,cx2-Math.cos(ang)*90,cy2-Math.sin(ang)*55);
    cg.addColorStop(0,col); cg.addColorStop(1,'rgba(0,0,0,0)');
    ctx.strokeStyle=cg; ctx.lineWidth=4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(cx2,cy2); ctx.lineTo(cx2-Math.cos(ang)*90,cy2-Math.sin(ang)*55); ctx.stroke();
    ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(cx2,cy2,5,0,7); ctx.fill(); }
  // floating brass shards
  for(let i=0;i<14;i++){ const a=i/14*Math.PI*2+0.2, rad=R*(0.88+(i%3)*0.09);
    const sx=Math.cos(a)*rad, sy=Math.sin(a)*rad*0.62;
    ctx.save(); ctx.translate(sx,sy); ctx.rotate(a+Math.PI/2);
    ctx.fillStyle=i%2?'rgba(201,138,30,0.9)':'rgba(124,84,214,0.9)';
    ctx.beginPath(); ctx.moveTo(0,-9); ctx.lineTo(5,6); ctx.lineTo(-5,6); ctx.closePath(); ctx.fill(); ctx.restore(); }
  // alignment beams from sun to aligned planets
  for(let i=0;i<9;i++){ if(G.planets[i]!==0) continue; const rad=R*(0.24+i*0.095);
    ctx.strokeStyle='rgba(201,138,30,0.65)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-rad*0.62); ctx.stroke(); }
  // central sun-forge
  const sun=ctx.createRadialGradient(0,0,2,0,0,46*scale);
  sun.addColorStop(0,'#fff6d8'); sun.addColorStop(0.45,'#ffd24d'); sun.addColorStop(1,'rgba(255,140,40,0)');
  ctx.fillStyle=sun; ctx.beginPath(); ctx.arc(0,0,46*scale,0,7); ctx.fill();
  ctx.fillStyle='#fff3c4'; ctx.beginPath(); ctx.arc(0,0,17*scale,0,7); ctx.fill();
  ctx.strokeStyle='#c98a1e'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(0,0,24*scale,0,7); ctx.stroke();
  for(let t=0;t<12;t++){ const a=t/12*Math.PI*2;
    ctx.strokeStyle='rgba(255,210,77,0.8)'; ctx.lineWidth=2.5;
    ctx.beginPath(); ctx.moveTo(Math.cos(a)*27*scale,Math.sin(a)*27*scale);
    ctx.lineTo(Math.cos(a)*38*scale,Math.sin(a)*38*scale); ctx.stroke(); }
  // planets
  for(let i=0;i<9;i++){ const rad=R*(0.24+i*0.095), a=G.planets[i]/8*Math.PI*2-Math.PI/2;
    const px=Math.cos(a)*rad, py=Math.sin(a)*rad*0.62, pr=PLANETS[i].r*scale;
    const glow=ctx.createRadialGradient(px,py,1,px,py,pr*2.6);
    glow.addColorStop(0,PLANETS[i].c); glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.globalAlpha=0.55; ctx.fillStyle=glow; ctx.beginPath(); ctx.arc(px,py,pr*2.6,0,7); ctx.fill(); ctx.globalAlpha=1;
    const pg=ctx.createRadialGradient(px-pr*0.4,py-pr*0.4,1,px,py,pr);
    pg.addColorStop(0,'#ffffff'); pg.addColorStop(0.35,PLANETS[i].c); pg.addColorStop(1,'#14102e');
    ctx.fillStyle=pg; ctx.beginPath(); ctx.arc(px,py,pr,0,7); ctx.fill();
    if(G.planets[i]===0){ ctx.strokeStyle='#ffe98a'; ctx.lineWidth=2.5;
      ctx.beginPath(); ctx.arc(px,py,pr+4,0,7); ctx.stroke(); }
    if(i===8){ ctx.strokeStyle='rgba(77,255,210,0.8)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.ellipse(px,py,pr*1.9,pr*0.55,-0.4,0,7); ctx.stroke(); } }
  ctx.restore();
}
function drawFigure(x,y,s,color,boss,kind){
  ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
  const aura=ctx.createRadialGradient(0,-40,10,0,-40,160);
  aura.addColorStop(0,color+'66'); aura.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=aura; ctx.beginPath(); ctx.arc(0,-40,160,0,7); ctx.fill();
  // ground sigil ring
  ctx.strokeStyle='rgba(255,210,77,0.7)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(0,96,64,14,0,0,7); ctx.stroke();
  ctx.strokeStyle='rgba(255,210,77,0.35)';
  ctx.beginPath(); ctx.ellipse(0,96,50,10,0,0,7); ctx.stroke();
  for(let t=0;t<12;t++){ const a=t/12*Math.PI*2;
    ctx.fillStyle='#ffe98a'; ctx.beginPath();
    ctx.arc(Math.cos(a)*64,96+Math.sin(a)*14,2.2,0,7); ctx.fill(); }
  if(kind==='hound'){
    // comet hound: quadruped body, comet tail, star collar
    const tail=ctx.createLinearGradient(-40,-30,-130,-70);
    tail.addColorStop(0,'#4dffd2'); tail.addColorStop(1,'rgba(0,0,0,0)');
    ctx.strokeStyle=tail; ctx.lineWidth=13; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-42,-28); ctx.quadraticCurveTo(-95,-55,-128,-78); ctx.stroke();
    ctx.strokeStyle='rgba(77,255,210,0.5)'; ctx.lineWidth=6;
    ctx.beginPath(); ctx.moveTo(-42,-16); ctx.quadraticCurveTo(-88,-30,-118,-44); ctx.stroke();
    ctx.fillStyle='#14264a'; ctx.strokeStyle=color; ctx.lineWidth=3;
    ctx.beginPath(); ctx.ellipse(0,-6,58,34,0,0,7); ctx.fill(); ctx.stroke();
    // legs with gold paws
    ctx.strokeStyle=color; ctx.lineWidth=10;
    for(const lx of [-38,-18,26,44]){ ctx.beginPath(); ctx.moveTo(lx,18); ctx.lineTo(lx+(lx<0?-6:6),82); ctx.stroke();
      ctx.fillStyle='#ffd24d'; ctx.beginPath(); ctx.ellipse(lx+(lx<0?-6:6),86,10,5,0,0,7); ctx.fill(); }
    // mane spikes
    ctx.fillStyle='#4dffd2';
    for(let i=0;i<6;i++){ const mx=18+i*9,my=-38+Math.abs(i-2)*5;
      ctx.beginPath(); ctx.moveTo(mx,my); ctx.lineTo(mx+7,my-26); ctx.lineTo(mx+15,my+2); ctx.closePath(); ctx.fill(); }
    // head, ear, snout, eye, fangs
    ctx.fillStyle='#1b3260'; ctx.strokeStyle=color; ctx.lineWidth=3;
    ctx.beginPath(); ctx.arc(58,-42,30,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#4dffd2'; ctx.beginPath(); ctx.moveTo(42,-66); ctx.lineTo(52,-96); ctx.lineTo(64,-68); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#24457e'; ctx.beginPath(); ctx.ellipse(84,-32,20,13,0.2,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle='#0a0a22'; ctx.beginPath(); ctx.arc(99,-38,5,0,7); ctx.fill();
    ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.moveTo(78,-22); ctx.lineTo(83,-8); ctx.lineTo(88,-22); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#ffe98a'; ctx.beginPath(); ctx.arc(64,-50,5,0,7); ctx.fill();
    ctx.fillStyle='#241a4d'; ctx.beginPath(); ctx.arc(65,-50,2.4,0,7); ctx.fill();
    // star collar + body gems
    ctx.strokeStyle='#ffd24d'; ctx.lineWidth=6;
    ctx.beginPath(); ctx.arc(40,-34,24,0.4,2.4); ctx.stroke();
    ctx.fillStyle='#ffe98a'; [[-24,-16],[2,-26],[20,-8],[-6,4]].forEach(([gx,gy])=>{
      ctx.beginPath(); ctx.arc(gx,gy,4,0,7); ctx.fill(); });
    ctx.restore(); return;
  }
  // wings behind robe (warden grand, acolyte/hero smaller)
  const wing=boss?1.02:kind==='acolyte'?0.8:0.95;
  for(const dir of [-1,1]){ ctx.save(); ctx.scale(dir*wing,wing);
    for(let f=0;f<4;f++){ const wy=-58+f*26;
      const wg=ctx.createLinearGradient(30,wy,150,wy+40);
      wg.addColorStop(0,boss?'rgba(255,210,77,0.45)':'rgba(150,170,255,0.75)');
      wg.addColorStop(1,'rgba(40,24,90,0.15)');
      ctx.fillStyle=wg; ctx.beginPath();
      ctx.moveTo(28,wy); ctx.quadraticCurveTo(105,wy-34-f*4,152,wy+18+f*10);
      ctx.quadraticCurveTo(95,wy+30,30,wy+26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle='rgba(255,233,138,0.6)'; ctx.lineWidth=1.6; ctx.stroke(); }
    ctx.restore(); }
  // layered robe with gradient + inner panel
  const rg=ctx.createLinearGradient(0,-90,0,95);
  rg.addColorStop(0,boss?'#3a2566':'#26306e'); rg.addColorStop(0.6,'#1a1440'); rg.addColorStop(1,'#0e0a28');
  ctx.fillStyle=rg; ctx.strokeStyle=color; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(-56,92); ctx.quadraticCurveTo(-62,-34,-28,-80);
  ctx.quadraticCurveTo(0,-98,28,-80); ctx.quadraticCurveTo(62,-34,56,92); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle=boss?'rgba(255,210,77,0.16)':'rgba(120,160,255,0.14)';
  ctx.beginPath(); ctx.moveTo(-26,90); ctx.quadraticCurveTo(-20,-30,0,-72);
  ctx.quadraticCurveTo(20,-30,26,90); ctx.closePath(); ctx.fill();
  // sash, belt, gems, hem trim
  ctx.strokeStyle='#ffd24d'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.moveTo(-34,-52); ctx.lineTo(30,18); ctx.stroke();
  ctx.fillStyle='#8f1030'; ctx.fillRect(-40,26,80,13);
  ctx.strokeStyle='#ffd24d'; ctx.lineWidth=2; ctx.strokeRect(-40,26,80,13);
  const gem=ctx.createRadialGradient(0,32,1,0,32,11);
  gem.addColorStop(0,'#ffffff'); gem.addColorStop(0.5,color); gem.addColorStop(1,'#14102e');
  ctx.fillStyle=gem; ctx.beginPath(); ctx.arc(0,32,10,0,7); ctx.fill();
  ctx.strokeStyle='rgba(255,210,77,0.9)'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(-48,90); ctx.quadraticCurveTo(0,72,48,90); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-44,80); ctx.quadraticCurveTo(0,63,44,80); ctx.stroke();
  ctx.fillStyle='#ffe98a';
  [[-30,52],[-14,66],[16,60],[32,48],[-24,-18],[26,-26],[0,-44]].forEach(([sx,sy])=>{
    ctx.save(); ctx.translate(sx,sy); ctx.rotate(Math.PI/4); ctx.fillRect(-3,-3,6,6); ctx.restore(); });
  // pauldrons
  for(const dir of [-1,1]){ const pg2=ctx.createRadialGradient(dir*38,-62,2,dir*40,-58,26);
    pg2.addColorStop(0,'#fff6d8'); pg2.addColorStop(0.55,'#c98a1e'); pg2.addColorStop(1,'#5e3d08');
    ctx.fillStyle=pg2; ctx.beginPath(); ctx.ellipse(dir*40,-58,24,17,dir*0.4,0,7); ctx.fill();
    ctx.strokeStyle='#ffe98a'; ctx.lineWidth=1.8; ctx.stroke(); }
  // head, hair/hood, face
  if(kind==='acolyte'){ ctx.fillStyle='#2a1a5e'; ctx.strokeStyle=color; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(-34,-72); ctx.quadraticCurveTo(-38,-146,0,-152);
    ctx.quadraticCurveTo(38,-146,34,-72); ctx.quadraticCurveTo(0,-58,-34,-72); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle='#f2e4c8'; ctx.beginPath(); ctx.arc(0,-104,27,0,7); ctx.fill();
  ctx.fillStyle=boss?'#e8dcc0':'#3a2a5e';
  ctx.beginPath(); ctx.arc(0,-116,27,Math.PI*1.02,Math.PI*1.98); ctx.quadraticCurveTo(0,-128,-27,-116); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#241a4d'; ctx.beginPath(); ctx.arc(-9,-105,3.6,0,7); ctx.arc(9,-105,3.6,0,7); ctx.fill();
  ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(-10,-107,1.3,0,7); ctx.arc(8,-107,1.3,0,7); ctx.fill();
  ctx.strokeStyle='#8a5a3a'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.arc(0,-93,9,boss?1.15*Math.PI:0.15*Math.PI,boss?1.85*Math.PI:0.85*Math.PI,boss); ctx.stroke();
  ctx.fillStyle='rgba(255,120,150,0.55)';
  ctx.beginPath(); ctx.arc(-16,-95,5,0,7); ctx.arc(16,-95,5,0,7); ctx.fill();
  // crown / halo / eclipse circlet
  if(boss){ for(let i=-2;i<=2;i++){ const cg2=ctx.createLinearGradient(0,-166,0,-124);
      cg2.addColorStop(0,'#fff6d8'); cg2.addColorStop(1,'#c98a1e'); ctx.fillStyle=cg2;
      ctx.beginPath(); ctx.moveTo(i*16-7,-126); ctx.lineTo(i*16,-160-Math.abs(2-Math.abs(i))*10);
      ctx.lineTo(i*16+7,-126); ctx.closePath(); ctx.fill();
      ctx.fillStyle=['#ff4d6d','#4dc3ff','#4dffd2','#b98cff','#ffd24d'][i+2];
      ctx.beginPath(); ctx.arc(i*16,-132,4.4,0,7); ctx.fill(); }
    ctx.fillStyle='#c98a1e'; ctx.fillRect(-40,-130,80,10);
    ctx.strokeStyle='#ffe98a'; ctx.lineWidth=1.6; ctx.strokeRect(-40,-130,80,10); }
  else if(kind==='acolyte'){ ctx.strokeStyle='#b98cff'; ctx.lineWidth=5;
    ctx.beginPath(); ctx.arc(0,-138,17,0,7); ctx.stroke();
    ctx.fillStyle='#171233'; ctx.beginPath(); ctx.arc(9,-142,14,0,7); ctx.fill();
    ctx.strokeStyle='#ffe98a'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(0,-138,17,0,7); ctx.stroke(); }
  else { ctx.strokeStyle='#ffd24d'; ctx.lineWidth=4;
    ctx.beginPath(); ctx.ellipse(0,-142,36,10,0,0,7); ctx.stroke();
    ctx.strokeStyle='rgba(255,233,138,0.55)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(0,-142,44,13,0,0,7); ctx.stroke(); }
  // arms + held star / staff
  ctx.strokeStyle=color; ctx.lineWidth=10; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(-36,-42); ctx.quadraticCurveTo(-70,-8,-32,18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(36,-42); ctx.quadraticCurveTo(70,-8,32,18); ctx.stroke();
  ctx.fillStyle='#f2e4c8';
  ctx.beginPath(); ctx.arc(-31,19,8,0,7); ctx.arc(31,19,8,0,7); ctx.fill();
  if(kind==='acolyte'){ ctx.strokeStyle='#c98a1e'; ctx.lineWidth=5;
    ctx.beginPath(); ctx.moveTo(52,74); ctx.lineTo(66,-96); ctx.stroke();
    const og2=ctx.createRadialGradient(68,-108,1,68,-108,24);
    og2.addColorStop(0,'#ffffff'); og2.addColorStop(0.5,'#b98cff'); og2.addColorStop(1,'rgba(120,60,255,0)');
    ctx.fillStyle=og2; ctx.beginPath(); ctx.arc(68,-108,24,0,7); ctx.fill(); }
  const st=ctx.createRadialGradient(0,8,1,0,8,34);
  st.addColorStop(0,'#ffffff'); st.addColorStop(0.5,'#ffd24d'); st.addColorStop(1,'rgba(255,160,40,0)');
  ctx.fillStyle=st; ctx.beginPath(); ctx.arc(0,8,34,0,7); ctx.fill();
  ctx.fillStyle='#fff6d8'; ctx.save(); ctx.translate(0,8); ctx.rotate(Math.PI/4); ctx.fillRect(-8,-8,16,16); ctx.restore();
  ctx.restore();
}
function hpBar(x,y,w,hp,max,color){ ctx.fillStyle='rgba(10,8,30,0.85)'; rr(x,y,w,16,8); ctx.fill();
  ctx.fillStyle=color; const fw=Math.max(0,w*hp/max); if(fw>4){ rr(x,y,fw,16,8); ctx.fill(); }
  txt(`${hp} / ${max}`,x+w/2,y+8,13,'#ffffff','center'); }
function drawCard(c,x,y,w,h,rot,hot){
  ctx.save(); ctx.translate(x,y); ctx.rotate(rot);
  const cols={ATK:'#ff4d6d',DEF:'#4dc3ff',SKL:'#b98cff'};
  ctx.shadowColor=hot?'rgba(255,210,77,0.9)':'rgba(0,0,0,0.6)'; ctx.shadowBlur=hot?26:12;
  const g=ctx.createLinearGradient(0,-h/2,0,h/2);
  g.addColorStop(0,'#fffaf0'); g.addColorStop(0.55,'#fdf0cd'); g.addColorStop(1,'#f3ddab');
  ctx.fillStyle=g; rr(-w/2,-h/2,w,h,14); ctx.fill(); ctx.shadowBlur=0;
  ctx.strokeStyle=hot?'#ffd24d':cols[c.kind]; ctx.lineWidth=hot?4:2.6; rr(-w/2,-h/2,w,h,14); ctx.stroke();
  ctx.strokeStyle='rgba(169,106,10,0.45)'; ctx.lineWidth=1.2; rr(-w/2+6,-h/2+6,w-12,h-12,10); ctx.stroke();
  // cost orb
  const og=ctx.createRadialGradient(-w/2+16,-h/2+14,1,-w/2+20,-h/2+20,20);
  og.addColorStop(0,'#fff6d8'); og.addColorStop(1,'#c98a1e');
  ctx.fillStyle=og; ctx.beginPath(); ctx.arc(-w/2+20,-h/2+20,17,0,7); ctx.fill();
  txt(String(c.cost),-w/2+20,-h/2+21,22,'#3a2400','center');
  txt(c.kind,w/2-10,-h/2+20,11,cols[c.kind],'right');
  // art: planet
  const p=PLANETS[Math.max(0,c.planet)];
  const ag=ctx.createRadialGradient(0,-h*0.16,4,0,-h*0.16,w*0.42);
  ag.addColorStop(0,p.c); ag.addColorStop(0.6,'#241a5e'); ag.addColorStop(1,'#120c33');
  ctx.fillStyle=ag; rr(-w/2+12,-h/2+44,w-24,h*0.34,10); ctx.fill();
  const pg=ctx.createRadialGradient(-10,-h*0.22,2,0,-h*0.16,34);
  pg.addColorStop(0,'#ffffff'); pg.addColorStop(0.4,p.c); pg.addColorStop(1,'#14102e');
  ctx.fillStyle=pg; ctx.beginPath(); ctx.arc(0,-h*0.16,30,0,7); ctx.fill();
  ctx.strokeStyle='rgba(255,210,77,0.85)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(0,-h*0.16,52,15,-0.35,0,7); ctx.stroke();
  txt(c.n.toUpperCase(),0,-h/2+36,hot?16:13,'#241a4d','center');
  // text wrapped
  ctx.fillStyle='#33245e'; ctx.font=`700 ${hot?17:15}px Georgia, serif`; ctx.textAlign='center';
  const words=c.txt.split(' '); let line='',ly=h*0.16;
  for(const wd of words){ if((line+' '+wd).length>18){ ctx.fillText(line,0,ly); ly+=21; line=wd; } else line=line?line+' '+wd:wd; }
  ctx.fillText(line,0,ly);
  txt(p.n,0,h/2-18,13,'#5b3ea8','center');
  ctx.restore();
}
function hud(){
  ctx.fillStyle='rgba(255,248,226,0.96)'; ctx.fillRect(0,0,W,56);
  ctx.fillStyle='#ffd24d'; ctx.fillRect(0,56,W,3);
  txt('STARFORGE ORRERY',18,28,25,'#7a4a00');
  const items=[['HP',`${G.hp}/${G.maxhp}`,'#ff5d7a'],['ENERGY',`${G.energy}/3`,'#a96a0a'],
    ['BLOCK',String(G.block),'#0b6fa8'],['GOLD',String(G.gold),'#a96a0a'],
    ['ORBIT',`${G.orbit}/9`,'#6d4cbe'],['DECK',`${G.deck.length}/48`,'#241a4d'],
    ['DRAW',String(G.drawPile.length),'#241a4d'],['DISCARD',String(G.discard.length),'#241a4d']];
  let x=330;
  for(const [k,v,c] of items){ txt(k,x,16,12,'#6b5a8f'); txt(v,x,40,25,c); x+=118; }
}
function rightPanel(){
  const x=912,y=72,w=352,h=668;
  const pg=ctx.createLinearGradient(0,y,0,y+h);
  pg.addColorStop(0,'#fffaf0'); pg.addColorStop(1,'#f6e2b4');
  ctx.fillStyle=pg; rr(x,y,w,h,14); ctx.fill(); filigree(x,y,w,h);
  const ac=alignedCount();
  txt('ALIGNMENT',x+w/2,y+34,22,'#7a4a00','center');
  // giant badge: the 8/9 reads at thumbnail size
  ctx.fillStyle=ac===9?'#0b7a5c':'#8f1030';
  ctx.beginPath(); ctx.arc(x+w/2,y+128,74,0,7); ctx.fill();
  ctx.strokeStyle='#c98a1e'; ctx.lineWidth=5; ctx.beginPath(); ctx.arc(x+w/2,y+128,74,0,7); ctx.stroke();
  ctx.strokeStyle='rgba(255,246,220,0.85)'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.arc(x+w/2,y+128,63,0,7); ctx.stroke();
  txt(`${ac}/9`,x+w/2,y+112,60,'#fff6dc','center',900);
  txt('PLANETS IN LINE',x+w/2,y+158,15,'#fff6dc','center',900);
  // one strip of 9 big planet dots; the unaligned one is hollow + named
  for(let i=0;i<9;i++){ const dx=x+42+i*34, dy=y+238;
    if(G.planets[i]===0){ ctx.fillStyle=PLANETS[i].c; ctx.beginPath(); ctx.arc(dx,dy,15,0,7); ctx.fill();
      ctx.strokeStyle='#a96a0a'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(dx,dy,15,0,7); ctx.stroke();
      txt('✓',dx,dy+1,16,'#241a4d','center',900); }
    else { ctx.fillStyle='#fffaf0'; ctx.beginPath(); ctx.arc(dx,dy,15,0,7); ctx.fill();
      ctx.strokeStyle='#8f1030'; ctx.lineWidth=3.5; ctx.beginPath(); ctx.arc(dx,dy,15,0,7); ctx.stroke();
      txt('!',dx,dy+1,20,'#8f1030','center',900); } }
  txt(ac===9?'DECK REWRITTEN — DAMAGE x2':`${9-ac} MORE TO REWRITE THE DECK`,x+w/2,y+282,19,ac===9?'#0b7a5c':'#8f1030','center',900);
  const out=PLANETS.find((p,i)=>G.planets[i]!==0);
  if(out) txt(`${out.n} IS ${((8-G.planets[PLANETS.indexOf(out)])%8)} STEPS OUT`,x+w/2,y+312,17,'#6d4cbe','center',900);
  const ry=y+352;
  txt(`RELICS ${G.relics.length}/8`,x+28,ry,19,'#7a4a00');
  G.relics.slice(0,4).forEach((r,i)=>{ txt('◆ '+r[0],x+28,ry+34+i*30,18,'#33245e'); });
  txt(`Alignments forged: ${G.aligns} · Kills: ${G.kills}`,x+28,y+h-24,15,'#6b5a8f');
}
function footer(){ ctx.fillStyle='rgba(255,248,226,0.96)'; ctx.fillRect(0,H-30,W,30);
  txt('9 PLANETS · 48 STAR CARDS · EVERY CARD ROTATES A PLANET · ALIGN ALL 9 TO REWRITE THE DECK',
      W/2,H-15,15,'#33245e','center'); }

function foePos(f,i){
  if(f.boss) return [728,372,1.18];
  if(f.kind==='acolyte') return [562,408,0.74];
  if(f.kind==='hound') return [830,410,0.66];
  return [600+i*185,398,0.95];
}
function drawCombat(){
  stars(); hud();
  const boss=G.foes.find(f=>f.boss);
  const lead=G.foes.filter(f=>f.hp>0).sort((a,b)=>b.intent-a.intent)[0];
  // headline crisis
  if(lead){ txt(boss?'THE WARDEN COLLECTS IN 1 TURN!':'THE ORBITS TURN AGAINST YOU!',24,92,30,'#5e2400');
    txt(`INTENT ${lead.intent} vs YOUR ${G.hp} HP — ALIGN OR DIE`,24,126,22,'#8f1030');
    // intent badge
    ctx.fillStyle='#8f1030'; rr(640,72,190,46,23); ctx.fill();
    ctx.strokeStyle='#ff5d7a'; ctx.lineWidth=2.5; rr(640,72,190,46,23); ctx.stroke();
    txt(`⚔ INTENT ${lead.intent}`,735,95,24,'#ffffff','center'); }
  drawOrrery(425,352,318,1.05);
  // pale cream arena throughout (stars() bg) — no thin wash needed
  // B06 bedah: giant exact-math crisis formula on a pale banner, fully uncovered
  if(lead){ const ac=alignedCount();
    ctx.fillStyle='#fff6dc'; rr(16,156,572,96,14); ctx.fill();
    ctx.strokeStyle='#c98a1e'; ctx.lineWidth=3; rr(16,156,572,96,14); ctx.stroke();
    txt(`${lead.intent} INCOMING  >  ${G.hp} HP`,302,190,44,'#8f1030','center',900);
    txt(ac===9?'ALIGN 9/9 = DAMAGE x2':`ALIGN ${ac}/9  →  9/9 = DAMAGE x2`,302,230,29,'#241a4d','center',900); }
  // hero
  drawFigure(122,408,0.88,'#4dc3ff',false);
  ctx.fillStyle='rgba(8,6,26,0.88)'; rr(6,499,232,26,13); ctx.fill();
  txt('YOU · THE STARFORGER',122,512,16,'#bfe9ff','center');
  hpBar(42,526,160,G.hp,G.maxhp,'#ff5d7a');
  // foes (boss flanked by two companions)
  [...G.foes.keys()].sort((a,b)=>(G.foes[a].boss?1:0)-(G.foes[b].boss?1:0)).forEach(i=>{ const f=G.foes[i]; const [fx,fy,s]=foePos(f,i);
    if(f.hp>0){ drawFigure(fx,fy,s,f.c,!!f.boss,f.kind);
      const bw=f.boss?176:f.kind==='hound'?112:124;
      const ly=f.boss?518:f.kind==='hound'?448:462;
      const lx=f.boss?696:f.kind==='hound'?846:fx;
      ctx.fillStyle='rgba(8,6,26,0.88)'; rr(lx-bw/2-6,ly-13,bw+12,26,13); ctx.fill();
      ctx.strokeStyle=f.c; ctx.lineWidth=1.6; rr(lx-bw/2-6,ly-13,bw+12,26,13); ctx.stroke();
      txt(f.n,lx,ly,f.boss?18:15,'#ffffff','center');
      hpBar(lx-bw/2,ly+16,bw,Math.max(0,f.hp),f.maxhp,'#ff4d6d');
      const iw=f.boss?150:104;
      ctx.fillStyle='#8f1030'; rr(fx-iw/2,fy-200*s,iw,36,18); ctx.fill();
      ctx.strokeStyle='#ff5d7a'; ctx.lineWidth=2; rr(fx-iw/2,fy-200*s,iw,36,18); ctx.stroke();
      txt(`⚔ ${f.intent}`,fx,fy-182*s,f.boss?21:18,'#ffffff','center');
      if(f.weak) txt(`WEAK ${f.weak}`,fx-42,fy+152*s,13,'#b98cff','center');
      if(f.vuln) txt(`VULN ${f.vuln}`,fx+42,fy+152*s,13,'#ffb3c2','center');
      if(G.target===i){ ctx.strokeStyle='#ffe98a'; ctx.lineWidth=2.4;
        ctx.beginPath(); ctx.ellipse(fx,fy+96*s,72*s,15*s,0,0,7); ctx.stroke(); }
    } else txt('✦ SHATTERED ✦',fx,fy,17,'#9aa7d9','center'); });
  // companion labels redrawn on top so the Warden robe never clips them
  G.foes.forEach((f,i)=>{ if(f.kind!=='hound'||f.hp<=0) return; const [fx,fy,s]=foePos(f,i);
    const ly=448, lx=846;
    ctx.fillStyle='rgba(8,6,26,0.92)'; rr(lx-62,ly-13,124,26,13); ctx.fill();
    ctx.strokeStyle=f.c; ctx.lineWidth=1.6; rr(lx-62,ly-13,124,26,13); ctx.stroke();
    txt(f.n,lx,ly,15,'#ffffff','center');
    hpBar(lx-56,ly+16,112,Math.max(0,f.hp),f.maxhp,'#ff4d6d'); });
  // hand — spaced so no card label is covered by its neighbour
  const n=G.hand.length;
  G.hand.forEach((c,i)=>{ const t=n===1?0:(i/(n-1)-0.5);
    const hot=i===Math.floor(n/2);
    drawCard(c,450+t*688,hot?652:668,hot?176:150,hot?232:196,t*0.07,hot); });
  rightPanel();
  // end turn lives in the right panel — never overlaps the hand
  ctx.fillStyle='#8f1030'; rr(940,648,296,56,14); ctx.fill();
  ctx.strokeStyle='#ffd24d'; ctx.lineWidth=2.5; rr(940,648,296,56,14); ctx.stroke();
  txt('END TURN ⏎',1088,676,24,'#ffffff','center');
  footer();
  if(G.flash>0){ ctx.fillStyle=`rgba(255,233,138,${G.flash*0.35})`; ctx.fillRect(0,0,W,H); G.flash-=0.02; }
}
function drawMap(){
  stars(); hud();
  txt('CHOOSE YOUR ORBIT',24,96,36,'#5e2400');
  txt(`Orbit ${G.orbit} of 9 — draft toward a 48-card deck, then face the WARDEN`,24,130,19,'#33245e');
  drawOrrery(240,430,190,0.8);
  const icons={fight:'⚔',elite:'☠',shop:'◆',rest:'✚',event:'?',boss:'♛'};
  const names={fight:'FIGHT',elite:'ELITE',shop:'SHOP',rest:'REST',event:'OMEN',boss:'WARDEN'};
  G.map.forEach((row,o)=>{ const x=430+o*56;
    txt('O'+(o+1),x,176,15,o+1===G.orbit?'#a96a0a':'#6b5a8f','center');
    row.forEach((node,k)=>{ const y=300+(k-(row.length-1)/2)*150; node.x=x; node.y=y;
      const active=o+1===G.orbit;
      ctx.strokeStyle=active?'#a96a0a':'rgba(109,76,190,0.45)'; ctx.lineWidth=active?3:1.6;
      if(o<8){ const nx=430+(o+1)*56; G.map[o+1].forEach((nn,kk)=>{ const ny=300+(kk-(G.map[o+1].length-1)/2)*150;
        ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(nx,ny); ctx.stroke(); }); }
      ctx.fillStyle=node.done?'#bfe3c8':active?'#e8d5ff':'#fffaf0';
      ctx.beginPath(); ctx.arc(x,y,node.type==='boss'?34:27,0,7); ctx.fill();
      ctx.strokeStyle=node.type==='boss'?'#ff5d7a':active?'#ffd24d':'#8d99c9'; ctx.lineWidth=2.6;
      ctx.beginPath(); ctx.arc(x,y,node.type==='boss'?34:27,0,7); ctx.stroke();
      txt(icons[node.type],x,y-2,26,'#ffffff','center');
      txt(names[node.type],x,y+44,12,active?'#5e2400':'#6b5a8f','center'); }); });
  txt(`Deck ${G.deck.length}/48 · Gold ${G.gold} · HP ${G.hp}/${G.maxhp} · Relics ${G.relics.length}/8`,450,690,20,'#33245e','center');
  rightPanel(); footer();
}
function drawDraft(){
  stars(); hud(); drawOrrery(450,330,240,0.9);
  txt('ORBIT CLEARED — DRAFT A STAR CARD',450,104,34,'#5e2400','center');
  txt(`Deck ${G.deck.length} → ${G.deck.length+1} of 48 · every card rotates its planet`,450,140,19,'#33245e','center');
  G.draft.forEach((c,i)=>drawCard(c,240+i*210,470,190,262,0,i===1));
  txt('Click a card · S to skip',450,660,17,'#6b5a8f','center');
  rightPanel(); footer();
}
function drawShopRestEvent(){
  stars(); hud(); drawOrrery(300,420,210,0.85);
  const titles={shop:'THE BRASS MARKET',rest:'THE QUIET OBSERVATORY',event:'A STRANGE OMEN'};
  txt(titles[G.mode]||'',560,120,36,'#5e2400','center');
  if(G.mode==='shop'){ txt(`Gold ${G.gold} — buy a star card (60) or a relic (120)`,560,160,19,'#33245e','center');
    G.shop.forEach((c,i)=>drawCard(c,350+i*210,440,190,262,0,false));
    txt('Click card to buy · ENTER to leave',560,640,17,'#6b5a8f','center'); }
  else if(G.mode==='rest'){ txt('Heal 18 HP, or forge: +6 Max HP and heal 6',560,170,20,'#33245e','center');
    txt('[1] REST +18 HP        [2] FORGE +6 MAX HP',560,300,26,'#241a4d','center'); }
  else { txt('A comet offers a bargain: lose 8 HP, gain a rare relic.',560,170,20,'#33245e','center');
    txt('[1] ACCEPT THE OMEN        [2] WALK AWAY',560,300,26,'#241a4d','center'); }
  rightPanel(); footer();
}
function drawEnd(win){
  stars(); drawOrrery(640,360,320,1.1);
  txt(win?'THE NINE PLANETS SING':'THE ORRERY STOPS',640,120,52,win?'#0b7a5c':'#8f1030','center');
  txt(win?`The Warden shatters. ${G.aligns} alignments forged · deck ${G.deck.length}/48`
         :`You fell on orbit ${G.orbit}. ${G.aligns} alignments forged · ${G.kills} kills`,640,170,22,'#33245e','center');
  txt('Press R for a new run',640,680,20,'#6b5a8f','center'); footer();
}
function draw(){
  if(G.mode==='combat') drawCombat();
  else if(G.mode==='map') drawMap();
  else if(G.mode==='draft') drawDraft();
  else if(G.mode==='win') drawEnd(true);
  else if(G.mode==='lose') drawEnd(false);
  else drawShopRestEvent();
  requestAnimationFrame(draw);
}

// ---------- input ----------
function pos(e){ const r=cv.getBoundingClientRect();
  return { x:(e.clientX-r.left)/r.width*W, y:(e.clientY-r.top)/r.height*H }; }
cv.addEventListener('click',e=>{ const p=pos(e);
  if(G.mode==='map'){ const row=G.map[G.orbit-1];
    const node=row.find(nd=>Math.hypot(p.x-nd.x,p.y-nd.y)<40);
    if(node) enterNode(node); }
  else if(G.mode==='combat'){
    if(p.x>940&&p.x<1236&&p.y>648&&p.y<704){ endTurn(); return; }
    const foe=G.foes.findIndex((f,i)=>{ const [fx,fy]=foePos(f,i); return f.hp>0&&Math.abs(p.x-fx)<88&&Math.abs(p.y-fy)<150; });
    if(foe>=0){ G.target=foe; return; }
    const n=G.hand.length;
    for(let i=0;i<n;i++){ const t=n===1?0:(i/(n-1)-0.5), hot=i===Math.floor(n/2);
      if(Math.abs(p.x-(450+t*688))<(hot?88:75)&&Math.abs(p.y-(hot?652:668))<(hot?116:98)){ playCard(i); return; } } }
  else if(G.mode==='draft'){ for(let i=0;i<3;i++)
    if(Math.abs(p.x-(240+i*210))<95&&Math.abs(p.y-470)<131){ G.deck.push(G.draft[i]); afterNode(); return; } }
  else if(G.mode==='shop'){ for(let i=0;i<G.shop.length;i++)
    if(Math.abs(p.x-(350+i*210))<95&&Math.abs(p.y-440)<131&&G.gold>=60){
      G.gold-=60; G.deck.push(G.shop[i]); G.shop.splice(i,1); return; } }
});
function enterNode(node){
  if(node.type==='fight'||node.type==='elite'||node.type==='boss') startFight(node);
  else { G.node=node; G.mode=node.type;
    if(node.type==='shop') G.shop=shuffle([...CARDS]).slice(0,3).map(c=>({...c})); }
}
addEventListener('keydown',e=>{ const k=e.key.toLowerCase();
  if((G.mode==='win'||G.mode==='lose')&&k==='r'){ newRun(); return; }
  if(G.mode==='combat'){ if(k==='enter'||k==='e') endTurn();
    const i=parseInt(k,10)-1; if(i>=0&&i<G.hand.length) playCard(i); }
  else if(G.mode==='draft'&&k==='s') afterNode();
  else if(G.mode==='shop'&&k==='enter'){ G.node.done=true; afterNode(); }
  else if(G.mode==='rest'){ if(k==='1'){ G.hp=Math.min(G.maxhp,G.hp+18); G.node.done=true; afterNode(); }
    if(k==='2'){ G.maxhp+=6; G.hp+=6; G.node.done=true; afterNode(); } }
  else if(G.mode==='event'){ if(k==='1'){ G.hp-=8;
      const left=RELICS.filter(r=>!G.relics.includes(r)); if(left.length)G.relics.push(pick(left));
      G.node.done=true; if(G.hp<=0){G.hp=0;G.mode='lose';} else afterNode(); }
    if(k==='2'){ G.node.done=true; afterNode(); } }
});

// ---------- shot staging ----------
newRun();
const shot=qs.get('shot');
if(shot==='1'){ // boss crisis cover
  G.orbit=9; G.hp=18; G.gold=214; G.aligns=3; G.kills=23;
  while(G.deck.length<48) G.deck.push({...pick(CARDS)});
  G.relics=[RELICS[0],RELICS[2],RELICS[3]];
  startFight({type:'boss',done:false});
  G.planets=[0,0,0,0,0,0,0,0,1]; G.hp=18; G.block=0; G.energy=3;
  G.foes[0].hp=186; G.foes[0].intent=34;
  if(G.foes[1]){ G.foes[1].hp=54; G.foes[1].intent=9; }
  if(G.foes[2]){ G.foes[2].hp=41; G.foes[2].intent=12; }
  G.hand=[{...CARDS[0]},{...CARDS[9]},{n:'ALIGN THE NINTH',cost:1,kind:'SKL',align:1,planet:8,txt:'Snap AURORA into line. ALL 9 ALIGN: damage x2.'},{...CARDS[4]},{...CARDS[14]}];
  G.drawPile=G.deck.slice(0,23); G.discard=G.deck.slice(23,35);
  say('8 OF 9 PLANETS IN LINE — ONE CARD FROM REWRITING THE DECK');
} else if(shot==='2'){ G.orbit=5; G.gold=264; while(G.deck.length<31)G.deck.push({...pick(CARDS)});
  G.relics=[RELICS[4],RELICS[0]]; G.planets=[0,2,0,5,0,3,0,6,1]; }
else if(shot==='3'){ G.orbit=7; G.hp=41; while(G.deck.length<39)G.deck.push({...pick(CARDS)});
  G.relics=[RELICS[4],RELICS[3],RELICS[5]];
  startFight({type:'elite',done:false});
  G.planets=[0,0,0,0,0,0,0,0,0]; G.alignedNow=true; G.aligns=2; G.hp=41; G.block=14;
  G.foes.forEach((f,i)=>{ f.hp=Math.floor(f.maxhp*(i?0.55:0.38)); f.intent=17-i*4; });
  G.hand=[{...CARDS[2]},{...CARDS[11]},{...CARDS[19]},{...CARDS[13]},{...CARDS[1]}];
  say('ALL 9 PLANETS ALIGN — THE DECK IS REWRITTEN! DAMAGE x2');
} else if(shot==='4'){ G.orbit=6; while(G.deck.length<36)G.deck.push({...pick(CARDS)});
  G.draft=[{...CARDS[19]},{...CARDS[15]},{...CARDS[4]}]; G.mode='draft';
  G.planets=[0,1,0,0,4,0,0,2,0]; }
draw();
