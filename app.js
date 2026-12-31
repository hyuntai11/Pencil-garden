'use strict';
const $=id=>document.getElementById(id);
const levels={easy:'쉬움',medium:'보통',hard:'어려움'};
const svgNS='http://www.w3.org/2000/svg';
const createSVG=(tag,attrs={})=>{const e=document.createElementNS(svgNS,tag);Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));return e};
const getStore=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('pencil-garden-v1-'+key))??fallback}catch{return fallback}};
const setStore=(key,value)=>{try{localStorage.setItem('pencil-garden-v1-'+key,JSON.stringify(value))}catch{}};
let progress=getStore('progress',{}),completed=new Set(getStore('completed',[])),last=getStore('last','cat');
let speed=Number(getStore('speed',1));if(![0.65,1,1.7].includes(speed))speed=1;
let lesson=null,step=0,filter='all',myOnly=false,animating=false,raf=0,preview=false,grid=false,targetHidden=false,modal=false;
const lessonById=id=>LESSONS.find(l=>l.id===id);
const stepMax=l=>Math.max(0,Math.min(l.strokes.length,Number(progress[l.id])||0));
function drawPath(s,extra=''){
  return createSVG('path',{d:s.d,class:'draw-line '+s.kind+' '+extra});
}
function illustration(l,count=l.strokes.length){
  const svg=createSVG('svg',{viewBox:'0 0 320 320','aria-hidden':'true',preserveAspectRatio:'xMidYMid meet'});
  l.strokes.slice(0,count).forEach(s=>svg.append(drawPath(s)));
  return svg;
}
function replaceArt(el,l,count){el.replaceChildren(illustration(l,count))}
function showToast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>$('toast').classList.remove('show'),1800)}
function updateStats(){
  $('headerCount').textContent='🌱 '+completed.size+'/30';
  $('doneCount').textContent=completed.size;
  $('overallBar').style.width=completed.size/30*100+'%';
  $('dailyText').textContent=completed.size===30?'정원에 그림이 가득 피었어요!':completed.size?completed.size+'개의 멋진 그림이 피었어요.':'첫 그림에 도전해 볼까요?';
}
function renderGallery(){
  const q=$('search').value.trim().toLowerCase();
  const list=LESSONS.filter(l=>(filter==='all'||l.level===filter)&&(!myOnly||completed.has(l.id)||stepMax(l)>0)&&(!q||[l.name,l.category,l.skill,levels[l.level]].some(s=>s.toLowerCase().includes(q))));
  $('gallery').replaceChildren();
  list.forEach(l=>{
    const b=document.createElement('button');b.className='lesson-card';b.dataset.level=l.level;b.dataset.id=l.id;
    b.setAttribute('aria-label',l.name+' '+levels[l.level]+' '+l.strokes.length+'단계'+(completed.has(l.id)?' 완료':''));
    const thumb=document.createElement('div');thumb.className='thumb';thumb.append(illustration(l));
    const body=document.createElement('div');body.className='card-body';
    body.innerHTML='<div class="card-top"><span class="level-tag '+l.level+'">'+levels[l.level]+'</span><span class="steps">'+l.strokes.length+'단계</span></div><h3>'+l.name+'</h3><p>'+l.skill+'</p>';
    b.append(thumb,body);
    if(completed.has(l.id)){const badge=document.createElement('span');badge.className='completed-tag';badge.textContent='✓';b.append(badge)}
    else if(stepMax(l)>0){const badge=document.createElement('span');badge.className='resume-tag';badge.textContent='이어 그리기';b.append(badge)}
    b.addEventListener('click',()=>navigateLesson(l.id));$('gallery').append(b);
  });
  $('empty').hidden=list.length!==0;
}
function setMode(isMine,scroll=true){
  myOnly=isMine;filter='all';$('search').value='';
  document.querySelectorAll('.filter').forEach(b=>{b.classList.toggle('active',b.dataset.level==='all');b.setAttribute('aria-pressed',String(b.dataset.level==='all'))});
  $('libraryBtn').classList.toggle('active',!myOnly);$('myBtn').classList.toggle('active',myOnly);
  $('libraryTitle').textContent=myOnly?'나의 그림 모아 보기':'어떤 그림을 그릴까요?';
  $('librarySubtitle').textContent=myOnly?'완성하거나 연습하던 그림을 다시 만나요.':'마음에 드는 그림을 골라 연습해 보세요.';
  renderGallery();if(scroll)$('librarySection').scrollIntoView({behavior:'smooth',block:'start'});
}
function cancelAnimation(){cancelAnimationFrame(raf);animating=false}
function navigateLesson(id){if(location.hash==='#lesson='+id)openLesson(id);else location.hash='lesson='+id}
function navigateHome(mine=false){if(location.hash!==(mine?'#mine':'#library'))location.hash=mine?'mine':'library';else showHome(mine)}
function showHome(mine=false){
  cancelAnimation();closeComplete();document.body.classList.remove('focus-mode');lesson=null;
  $('lesson').hidden=true;$('home').hidden=false;$('footer').hidden=false;
  updateStats();setMode(mine,false);window.scrollTo(0,0);
}
function route(){
  if(location.hash.startsWith('#lesson=')){
    const id=location.hash.slice(8);if(lessonById(id)){openLesson(id);return}
  }
  showHome(location.hash==='#mine');
}
function openLesson(id){
  cancelAnimation();closeComplete();lesson=lessonById(id);if(!lesson)return;
  step=stepMax(lesson);preview=false;grid=false;targetHidden=false;
  last=id;setStore('last',last);$('home').hidden=true;$('lesson').hidden=false;
  document.body.classList.remove('focus-mode');$('focusBtn').innerHTML='⛶ <span>집중 모드</span>';
  $('lessonName').textContent=lesson.name;
  $('lessonDifficulty').innerHTML='<span class="level-tag '+lesson.level+'">'+levels[lesson.level]+'</span>';
  $('lessonSkill').textContent='연습 포인트 · '+lesson.skill;
  $('paper').classList.remove('grid-on');$('gridBtn').setAttribute('aria-pressed','false');
  $('previewBtn').setAttribute('aria-pressed','false');$('previewBtn').textContent='완성 그림 보기';$('hideTarget').textContent='가리기';$('targetArt').classList.remove('covered');
  replaceArt($('targetArt'),lesson);drawSheet();updateStep();window.scrollTo(0,0);
}
function drawSheet(){
  if(!lesson)return;
  const s=illustration(lesson,step);
  if(preview)lesson.strokes.slice(step).forEach(p=>s.append(drawPath(p,'preview')));
  $('sheet').replaceChildren(s);
  return s;
}
function updateStep(){
  if(!lesson)return;
  const total=lesson.strokes.length,done=step===total;
  $('stepCount').textContent=step+' / '+total;
  $('stepProgress').style.width=step/total*100+'%';
  $('stepLabel').textContent=done?'완성!':animating?'연필이 움직이고 있어요':step===0?'준비 단계':'따라 그리기 · '+step+'단계';
  $('instruction').textContent=done?'멋진 그림을 완성했어요!':step===0&&!animating?'종이와 연필을 준비해요.':animating?lesson.strokes[step]?.label:lesson.strokes[step-1]?.label||'';
  $('subInstruction').textContent=done?'원하는 만큼 다시 연습할 수 있어요.':animating?'연필 끝이 움직이는 방향을 살펴봐요.':step===0?'화면을 한 번 터치하면 첫 선이 그려져요.':'방금 그려진 선을 종이에 따라 그린 뒤, 다음 선으로 넘어가요.';
  $('stepDots').replaceChildren(...lesson.strokes.map((s,i)=>{const dot=document.createElement('span');dot.className=i<step?'finished':i===step?'current':'';return dot}));
  $('previousBtn').disabled=step===0||animating;$('replayBtn').disabled=step===0||animating;$('nextBtn').disabled=animating;
  $('previewBtn').disabled=animating;$('restartBtn').disabled=animating;
  $('nextBtn').innerHTML=done?'다른 그림 그리기 <span>→</span>':animating?'연필이 그리는 중…':'다음 선 그리기 <span>→</span>';
  $('paperHint').hidden=step!==0||animating||preview;
  $('paperFooter').textContent=done?'완성! 종이의 그림과 비교해 보세요.':animating?lesson.strokes[step].label:step?'다음 선 · '+lesson.strokes[step].label:'한 번 터치하면 한 선씩 그려져요';
  $('paper').setAttribute('aria-label',done?'완성 그림 · 다른 그림 선택':animating?'연필이 그리는 중':step===0?'첫 선 그리기':'다음 선 그리기 '+(step+1)+'단계');
}
function saveStep(){
  progress[lesson.id]=step;setStore('progress',progress);
}
function pencil(){
  const g=createSVG('g',{class:'pencil-svg'});
  g.innerHTML='<path d="M0 0 L19 -5 L93 -5 L93 5 L19 5 Z" fill="#ddad61" stroke="#af854a" stroke-width=".65"/><path d="M0 0 L19 -5 L19 5 Z" fill="#e9cea5"/><path d="M0 0 L6 -1.6 L6 1.6 Z" fill="#34352e"/><path d="M19 -5 H93 V-2 H19 Z" fill="#f4cc81"/><path d="M19 2 H93 V5 H19 Z" fill="#ba8740"/><path d="M81 -5 H88 V5 H81 Z" fill="#c5c7bc"/><rect x="88" y="-5" width="11" height="10" rx="2" fill="#db9285"/>';
  return g;
}
function animateStroke(index,isReplay=false){
  if(!lesson||animating||index<0||index>=lesson.strokes.length)return;
  const id=lesson.id;animating=true;
  const s=illustration(lesson,index);
  if(preview)lesson.strokes.slice(index+1).forEach(p=>s.append(drawPath(p,'preview')));
  const stroke=lesson.strokes[index],p=drawPath(stroke,'current');
  s.append(p);$('sheet').replaceChildren(s);
  const length=Math.max(.5,p.getTotalLength());
  p.style.strokeDasharray=length+' '+(length+2);
  p.style.strokeDashoffset=length;
  const pen=pencil();s.append(pen);
  const start=p.getPointAtLength(0);pen.setAttribute('transform','translate('+start.x+' '+start.y+') rotate(-42)');
  // Step is set to the animated stroke index only while replaying; never skip a stroke.
  let originalStep=step;
  if(isReplay)step=index;
  updateStep();
  const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?Math.min(350,Math.max(180,length)):Math.min(2450,Math.max(500,length*7))/speed;
  let begin;
  function tick(now){
    if(!animating||!lesson||lesson.id!==id)return;
    if(begin===undefined)begin=now;
    const t=Math.min(1,(now-begin)/duration),eased=t<.15?t*t/.3:t>.85?1-(1-t)*(1-t)/.3:t-.075+(t-.15)*.2142857;
    const f=t===1?1:Math.max(0,Math.min(1,eased));
    const at=p.getPointAtLength(length*f);
    p.style.strokeDashoffset=String(length*(1-f));pen.setAttribute('transform','translate('+at.x+' '+at.y+') rotate(-42)');
    if(t<1){raf=requestAnimationFrame(tick);return}
    animating=false;step=isReplay?originalStep:index+1;saveStep();drawSheet();updateStep();
    if(step===lesson.strokes.length&&!isReplay){completed.add(id);setStore('completed',[...completed]);updateStats();openComplete()}
  }
  raf=requestAnimationFrame(tick);
}
function next(){if(!lesson||animating||modal)return;if(step===lesson.strokes.length){navigateHome();return}animateStroke(step)}
function previous(){if(!lesson||animating||step===0)return;step--;saveStep();drawSheet();updateStep()}
function replay(){if(!lesson||animating||step===0)return;animateStroke(step-1,true)}
function openComplete(){
  modal=true;replaceArt($('completeArt'),lesson);$('completeModal').hidden=false;$('nextLesson').focus();
}
function closeComplete(){modal=false;$('completeModal').hidden=true}
function selectSpeed(n){speed=n;setStore('speed',n);document.querySelectorAll('.speed button').forEach(b=>{b.classList.toggle('selected',Number(b.dataset.speed)===speed);b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===speed))})}
$('homeBtn').onclick=()=>navigateHome();$('libraryBtn').onclick=()=>navigateHome();$('myBtn').onclick=()=>navigateHome(true);$('goMy').onclick=()=>navigateHome(true);
$('startBtn').onclick=()=>navigateLesson(lessonById(last)?last:'cat');$('backBtn').onclick=()=>navigateHome();
$('search').addEventListener('input',renderGallery);
document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{filter=b.dataset.level;document.querySelectorAll('.filter').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});renderGallery()});
$('paper').onclick=next;$('nextBtn').onclick=next;$('previousBtn').onclick=previous;$('replayBtn').onclick=replay;
$('gridBtn').onclick=()=>{grid=!grid;$('paper').classList.toggle('grid-on',grid);$('gridBtn').setAttribute('aria-pressed',String(grid))};
$('previewBtn').onclick=()=>{if(animating)return;preview=!preview;$('previewBtn').setAttribute('aria-pressed',String(preview));$('previewBtn').textContent=preview?'완성 그림 가리기':'완성 그림 보기';drawSheet();updateStep()};
$('hideTarget').onclick=()=>{targetHidden=!targetHidden;$('targetArt').classList.toggle('covered',targetHidden);$('hideTarget').textContent=targetHidden?'보기':'가리기';if(targetHidden)$('targetArt').textContent='잠깐 가려 두었어요.';else replaceArt($('targetArt'),lesson)};
$('restartBtn').onclick=()=>{if(animating)return;step=0;saveStep();preview=false;$('previewBtn').setAttribute('aria-pressed','false');$('previewBtn').textContent='완성 그림 보기';drawSheet();updateStep();showToast('첫 선부터 다시 시작해요.')};
$('focusBtn').onclick=()=>{const on=document.body.classList.toggle('focus-mode');$('focusBtn').innerHTML=on?'↙ <span>집중 모드 종료</span>':'⛶ <span>집중 모드</span>';window.scrollTo(0,0)};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();return}if(document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();return}}catch{}showToast('기기 메뉴에서 홈 화면에 추가하거나 전체 화면을 사용해 주세요.')};
document.querySelectorAll('.speed button').forEach(b=>b.onclick=()=>selectSpeed(Number(b.dataset.speed)));selectSpeed(speed);
$('closeModal').onclick=()=>{closeComplete();$('nextBtn').focus()};$('nextLesson').onclick=()=>{closeComplete();const curr=LESSONS.indexOf(lesson),l=LESSONS.slice(curr+1).find(x=>x.level===lesson.level)||LESSONS.find(x=>!completed.has(x.id));if(l&&l!==lesson)navigateLesson(l.id);else navigateHome()};
$('completeModal').onclick=e=>{if(e.target===$('completeModal'))closeComplete()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(modal)closeComplete();else if(document.body.classList.contains('focus-mode'))$('focusBtn').click();return}if(!lesson||modal||e.target.matches('input,button,textarea'))return;if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();next()}else if(e.key==='ArrowLeft'){e.preventDefault();previous()}});
window.addEventListener('hashchange',route);replaceArt($('heroDrawing'),lessonById('fox'));route();
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
