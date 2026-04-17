const $ = id => document.getElementById(id);
const arena = $('arena'); const overlay = $('overlay');
let mode = 'flick';
let running = false;
let score = 0, hits = 0, misses = 0, timeLeft = 30;
let timerId = null;
let activeTargets = new Set();
let trackTarget = null;
let trackMoveId = null;

const high = JSON.parse(localStorage.getItem('aim:high') || '{}');
renderHigh();

// Audio
let ac=null;
const sfx = (freq, dur=0.05, type='square', gain=0.1)=>{
  try{ac ||= new (window.AudioContext||window.webkitAudioContext)();
    const o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.value=freq;g.gain.value=gain;
    g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+dur);
    o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+dur);
  }catch{}
};

document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{
  if(running)return;
  document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  mode = b.dataset.mode;
  renderHigh();
});

$('start').onclick = start;

function start(){
  score=0;hits=0;misses=0;timeLeft=30;running=true;
  updateStats();
  overlay.classList.add('hidden');
  ac ||= new (window.AudioContext||window.webkitAudioContext)();
  timerId = setInterval(()=>{
    timeLeft--;
    updateStats();
    if(timeLeft<=0) end();
  },1000);
  if(mode==='flick') spawnFlick();
  else if(mode==='track') spawnTrack();
  else if(mode==='grid') spawnGrid();
}

function end(){
  running=false;
  clearInterval(timerId);
  if(trackMoveId)cancelAnimationFrame(trackMoveId);
  arena.innerHTML='';
  activeTargets.clear();
  trackTarget=null;
  const acc = (hits+misses)?Math.round(hits/(hits+misses)*100):0;
  const prevHigh = high[mode]?.score||0;
  if(score > prevHigh){
    high[mode]={score,acc,date:Date.now()};
    localStorage.setItem('aim:high',JSON.stringify(high));
  }
  overlay.querySelector('h1').textContent = `Score: ${score}`;
  overlay.querySelector('p').innerHTML = `Accuracy: <b>${acc}%</b> · Hits: <b>${hits}</b> · Misses: <b>${misses}</b>`;
  $('start').textContent = 'Play again';
  overlay.classList.remove('hidden');
  renderHigh();
}

// ── Flick mode: one target at a time, click and new one spawns random
function spawnFlick(){
  if(!running) return;
  clearTargets();
  addTarget(randomPos(), 36+Math.random()*20, (t, good)=>{
    if(good){ hits++; score+=10; sfx(880,.06,'square',.12); }
    t.classList.add('hit');
    setTimeout(()=>t.remove(),250);
    activeTargets.delete(t);
    spawnFlick();
  });
}

// ── Grid mode: 9 fixed positions, one lights up at a time
function spawnGrid(){
  if(!running) return;
  clearTargets();
  const rect = arena.getBoundingClientRect();
  const cellW = rect.width/3, cellH = rect.height/3;
  const col = Math.floor(Math.random()*3), row = Math.floor(Math.random()*3);
  const x = col*cellW + cellW/2, y = row*cellH + cellH/2;
  addTarget({x,y},48,(t,good)=>{
    if(good){hits++;score+=10;sfx(880,.06,'square',.12);}
    t.classList.add('hit');setTimeout(()=>t.remove(),250);
    activeTargets.delete(t);spawnGrid();
  });
}

// ── Track mode: single target moving in a path, click = points while held
function spawnTrack(){
  clearTargets();
  const rect = arena.getBoundingClientRect();
  let x=rect.width/2,y=rect.height/2,vx=2,vy=1.2;
  const size=50;
  const t = createTarget(size);
  arena.appendChild(t);
  positionTarget(t,x,y);
  trackTarget = t;
  let holding = false;
  t.addEventListener('mousedown',()=>holding=true);
  document.addEventListener('mouseup',()=>holding=false);
  let frame=0;
  const tick = ()=>{
    if(!running)return;
    x+=vx;y+=vy;
    if(x<size/2||x>rect.width-size/2){vx*=-1;vx+=(Math.random()-.5)*.6}
    if(y<size/2||y>rect.height-size/2){vy*=-1;vy+=(Math.random()-.5)*.6}
    positionTarget(t,x,y);
    if(holding && frame%4===0){score++;hits++;if(frame%12===0)sfx(660,.03,'sine',.05);}
    frame++;
    updateStats();
    trackMoveId = requestAnimationFrame(tick);
  };
  tick();
}

function createTarget(size){
  const t = document.createElement('div');
  t.className='target';
  t.style.width=t.style.height=size+'px';
  t.innerHTML='<div class="core"></div>';
  return t;
}
function addTarget(pos,size,onClick){
  const t = createTarget(size);
  arena.appendChild(t);
  positionTarget(t,pos.x,pos.y);
  t.addEventListener('mousedown',e=>{e.stopPropagation();onClick(t,true);});
  activeTargets.add(t);
  return t;
}
function positionTarget(t,x,y){
  const s = parseFloat(t.style.width);
  t.style.left=(x-s/2)+'px';t.style.top=(y-s/2)+'px';
}
function randomPos(){
  const r = arena.getBoundingClientRect();
  const pad=80;
  return {x:pad+Math.random()*(r.width-pad*2), y:pad+Math.random()*(r.height-pad*2)};
}
function clearTargets(){ arena.innerHTML=''; activeTargets.clear(); }

// miss tracking
arena.addEventListener('mousedown',e=>{
  if(!running||mode==='track')return;
  if(e.target.classList.contains('target')||e.target.classList.contains('core'))return;
  misses++;
  sfx(200,.08,'sawtooth',.12);
  showMarker(e.clientX,e.clientY-65,'MISS',true);
  updateStats();
});
function showMarker(x,y,txt,miss){
  const m = document.createElement('div');
  m.className='hit-marker'+(miss?' miss':'');
  m.textContent=txt;m.style.left=x+'px';m.style.top=y+'px';
  document.body.appendChild(m);
  setTimeout(()=>m.remove(),700);
}

function updateStats(){
  $('stat-score').textContent=score;
  $('stat-time').textContent=timeLeft;
  const a = hits+misses;
  $('stat-acc').textContent = a?Math.round(hits/a*100)+'%':'—';
}

function renderHigh(){
  const h = high[mode];
  $('high').textContent = h?`${h.score} pts · ${h.acc}%`:'—';
}
