const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const ico=n=>`<svg class="i" aria-hidden="true"><use href="#ic-${n}"/></svg>`;
const keys=Object.keys(BOOK).map(Number), groups=Object.fromEntries(pathways.map(([start,,name],i)=>[start,pad(i+1)+'　'+name]));
const slug=(p,k)=>pad(p)+'-'+pad(k);
const all=keys.flatMap(p=>BOOK[p].lessons.map((l,i)=>({p,i:i+1,l,id:slug(p,i+1),title:BOOK[p].title})));
const total=all.length;
const expand=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const termNames=Object.keys(terms).sort((a,b)=>b.length-a.length).map(expand).join('|');
const tregex=new RegExp('(?<![A-Za-z0-9_])('+termNames+')(?![A-Za-z0-9_]|[.][A-Za-z0-9_])','g');
function rich(s,seen=new Set()){
 const annotate=text=>esc(keepMeasureTogether(text)).replace(tregex,(t,match,offset,source)=>{
  if(seen.has(t)||(/^[가-힣]/.test(t)&&/[가-힣]/.test(source[offset-1]||'')))return t;
  seen.add(t);return `<button class="term" data-term="${t}">${t}</button>`
 });
 return s.split('`').map((x,i)=>{
  if(i%2)return '<code>'+esc(x)+'</code>';
  // A glossary button can otherwise leave a lone parenthesis at the end of a line.
  return x.split(/(\([A-Za-z][A-Za-z0-9+_-]{1,13}\))/g).map((t,k)=>k%2?'<span class="term-bracket">'+annotate(t)+'</span>':annotate(t)).join('')
 }).join('').replaceAll('\n','<br>');
}
const STORE='physical-ai.reader.v1',modes=['theory','lab','quiz','seminar'];
const fieldPages=['field','study','optional','portfolio'];
const modeFor=tab=>fieldPages.includes(tab)?'field':['design','pipeline'].includes(tab)?'lab':modes.includes(tab)?tab:'theory';
const unitLink=(n,where='field')=>slug(n,1)+'/'+where;
const completedLabs=()=>keys.filter(k=>state.practiceDone[k]).length;
const newState=()=>({version:1,visited:false,dark:false,done:{},practiceDone:{},controls:{},quiz:{},tasks:{},marks:{},notes:{},answers:{},drafts:{},solutions:{},passed:{},records:{},supplies:{},materialTrack:'board',withRos:true,lastLesson:'',lastPractice:'',last:'01-01/theory'});
let state=newState(),storageError=false;
function clean(raw){
 if(!raw||raw.version!==1)throw Error();
 const s=newState();
 if(['python','vm','board'].includes(raw.materialTrack))s.materialTrack=raw.materialTrack;
 s.withRos=s.materialTrack!=='web'&&raw.withRos===true;
 supplyRows.forEach((_,i)=>{if(raw.supplies?.[i]===true)s.supplies[i]=true});
 s.dark=!!raw.dark;s.visited=!!raw.visited;
 const valid=(value,inProject)=>{
  if(typeof value!=='string'||value.length>30)return false;
  const [code,tab,extra]=value.split('/');
  return extra===undefined&&all.some(o=>o.id===code)&&(inProject?fieldPages.includes(tab):modes.includes(tab)||tab==='design'||(tab==='pipeline'&&code.startsWith('18-')))
 };
 if(valid(raw.last,true)||valid(raw.last,false))s.last=raw.last;
 for(const [key,flag] of [['lastPractice',true],['lastLesson',false]]){
  if(valid(raw[key],flag))s[key]=raw[key];
  else if((s.visited||s.last!=='01-01/theory')&&valid(s.last,flag))s[key]=s.last
 }
 const loadControl=(key,c)=>{
  const value=raw.controls?.[key];
  if(Number.isFinite(value)&&value>=c.lo&&value<=c.hi&&Math.abs((value-c.lo)/c.step-Math.round((value-c.lo)/c.step))<1e-6)s.controls[key]=value
 };
 for(const key of keys){
  loadControl('sem-'+key,seminarInteractive[key]);
  if(raw.practiceDone?.[key]===true)s.practiceDone[key]=true;
  for(const [k] of recordFields){
   const text=raw.records?.[key]?.[k];
   if(typeof text==='string'&&text.trim())(s.records[key]??={})[k]=text.slice(0,3600)
  }
  if(typeof raw.solutions?.[key]==='string')s.solutions[key]=raw.solutions[key].slice(0,40000);
  if(raw.passed?.[key]===true && s.solutions[key])s.passed[key]=true
 }
 for(const {id} of all){
  loadControl(exampleControlKey(id),lessonsInteractive[id]);
  if(alternateInteractive[id])loadControl(id,alternateInteractive[id]);
  for(const k of ['done','marks'])if(raw[k]?.[id]===true)s[k][id]=true;
  for(const k of ['notes','answers','drafts'])if(typeof raw[k]?.[id]==='string')s[k][id]=raw[k][id].slice(0,40000);
  if([0,1,2,3].includes(raw.quiz?.[id]))s.quiz[id]=raw.quiz[id];
  for(let j=0;j<3;j++)if(raw.tasks?.[id+j]===true)s.tasks[id+j]=true;
 }
 return s;
}
try{let data=localStorage.getItem(STORE);if(data)state=clean(JSON.parse(data))}catch{storageError=true}
let part=1,idx=1,mode='theory',lesson,id,chapter,expanded=1,notify,runToken=0;
const modal=$('#modal');
const toast=msg=>{const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(notify);notify=setTimeout(()=>t.classList.remove('show'),2600)};
function persist(){try{localStorage.setItem(STORE,JSON.stringify(state))}catch{if(!storageError)toast('브라우저 저장 공간이 부족합니다. 기록을 파일로 저장하세요.');storageError=true}}
function theme(){document.documentElement.classList.toggle('dark',state.dark);$('#theme').innerHTML=state.dark?ico('sun')+'라이트 모드':ico('moon')+'다크 모드'}
function menu(on){document.body.classList.toggle('menu',on);$('#reader').inert=on; if(on){$('.brand .mob').focus();revealNav()}}
function revealNav(){const sel=$('.sub.on')||$('.group.on');if(!sel)return;const nav=$('#toc');let d=sel.getBoundingClientRect().top-nav.getBoundingClientRect().top;if(d<5||d>nav.clientHeight-45)nav.scrollTop+=d-Math.min(110,nav.clientHeight*.4)}
function toc(){
 const project=mode==='field',cnt=project?completedLabs():all.filter(k=>state.done[k.id]).length,n=project?keys.length:total,pc=Math.round(cnt/n*100);
 $('#track-name').textContent=project?'프로젝트 진도':'수업 진도';
 $('#track-index').textContent=project?'설계 프로젝트 목차':'이론 수업 목차';
 $('#total').textContent=pc+'%  ·  '+cnt+'/'+n;$('#prog').style.width=pc+'%';
 if(project){
  $('#toc').innerHTML=pathways.map(([a,b],i)=>`<div class="navhead nav-stage">${i+1}단계　${esc(stages[i][1])}</div>`+
    keys.filter(k=>k>=a&&k<=b).map(k=>`<button class="sub project-sub${part===k?' on':''}" ${part===k?'aria-current="page"':''} data-go="${unitLink(k)}"><span>${pad(k)}</span> <span>${esc(BOOK[k].practical.name)}</span>${state.practiceDone[k]?'<span class="tick">'+ico('check')+'</span>':''}</button>`).join('')).join('');
  return
 }
 $('#toc').innerHTML=keys.map(p=>{
  const opened=p===expanded; const c=BOOK[p],finished=c.lessons.every((_,i)=>state.done[slug(p,i+1)]);
  return (groups[p]?`<div class="navhead">${groups[p]}</div>`:'')+
  `<button class="group ${part===p?'on':''}" data-group="${p}" aria-expanded="${opened}"><span class="num">${finished?'<span class="tick">'+ico('circle-check')+'</span>':pad(p)}</span>${esc(c.title)}${ico(opened?'chevron-up':'chevron-down')}</button>`+
  (opened?'<div class="subs">'+c.lessons.map((l,i)=>{
    const key=slug(p,i+1);
    return `<button class="sub ${id===key?'on':''}" ${key===id?'aria-current="page"':''} data-go="${key}/theory">${esc(l.title)}${state.done[key]?'<span class="tick">'+ico('check')+'</span>':''}</button>`
  }).join('')+'</div>':'')
 }).join('');
}
function relative(n){return all[all.findIndex(o=>o.id===id)+n]}
function labFoot(){
 const done=state.practiceDone[part],last=part===keys.length;
 return `<div class="row lab-foot">
 ${part===1?'<button class="soft" disabled>이전 실습</button>':`<a class="soft" href="#${unitLink(part-1)}">이전 실습</a>`}
 <button class="primary ${done?'good':''}" data-do="completeField" aria-pressed="${!!done}">${ico(done?'circle-check':'check')}${done?'실습 완료 취소':'실습 완료'}</button>
 <a class="soft" href="#${last?'integration':unitLink(part+1)}">${last?'결과 비교':'다음 실습'}</a></div>`
}
function foot(){
 if(mode==='field'){$('#bottom').innerHTML=labFoot();return}
 const prev=relative(-1),next=relative(1),done=state.done[id];
 $('#bottom').innerHTML=`<div class="row"><button class="soft" ${prev?'data-go="'+prev.id+'/theory"':'disabled'}>${ico('arrow-left')}이전</button>
 <button class="primary ${done?'good':''}" data-do="complete" aria-pressed="${!!done}">${ico(done?'circle-check':'check')}${done?'완료 취소':'이 수업 완료'}</button>
 <button class="soft" ${next?'data-go="'+next.id+'/theory"':'data-do="guide"'}>${next?'다음':'수업 목차'}${ico('arrow-right')}</button></div>`
}
function head(){
 return `<section class="heading"><div class="row"><span class="over">LESSON ${pad(idx)} / ${pad(chapter.lessons.length)} <span class="dots" aria-hidden="true">${seq(chapter.lessons.length,i=>'<span class="'+(idx===i+1?'here':state.done[slug(part,i+1)]?'done':'')+'"></span>')}</span></span>
 <div><button class="icon" data-do="note" title="수업 메모">${ico('notebook-pen')}</button><button class="icon" data-do="mark" title="책갈피" aria-pressed="${!!state.marks[id]}">${ico(state.marks[id]?'bookmark-check':'bookmark')}</button></div></div>
 <h1><span class="lesson-subject">${esc(lesson.topic)}</span>${esc(lesson.title)}</h1>${mode==='theory'?'<p>'+rich(lesson.goal)+'</p>':''}</section>`
}
function motion(){
 return `<div class="row end"><button class="primary" data-do="advance">${mode==='theory'?'개념 실험하기':mode==='lab'?'퀴즈 풀기':relative(1)?'다음 수업':'이론 수업 목차'}${ico('arrow-right')}</button></div>`
}
const anchor=([name,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ${ico('arrow-up-right')}</a>`;
const call=(icon,title,body,cls='')=>`<div class="callout ${cls}"><h3>${ico(icon)}${title}</h3><div>${rich(body)}</div></div>`;
function principlePanel(){
 const {core,example}=chapter.principle;
 return `<section class="panel stack principle">
  <div class="over">${pad(part)}단원 · 핵심 원리</div>
  <h2>${esc(chapter.title)}</h2>
  <div class="thread-note"><h3>${esc(chapter.connection[0])}</h3><p class="paragraph">${rich(chapter.connection[1])}</p></div>
  <p class="paragraph">${rich(core)}</p>
  <details><summary>예시로 이해하기</summary><p class="paragraph">${rich(example)}</p></details>
 </section>`
}
function chapterReview(){
 if(idx!==chapter.lessons.length)return '';
 const {check,next}=chapter.principle,following=BOOK[part+1];
 return `<section class="panel stack review">
  <div class="over">${pad(part)}단원 · 마무리</div><h2>${rich(check[0])}</h2>
  <details><summary>모범 답안 보기</summary><p class="paragraph">${rich(check[1])}</p></details>
  <div class="thread-note"><h3>적용해 보기</h3><p class="paragraph">${rich(chapter.connection[2])}</p>
  <details><summary>풀이와 설계 이유</summary><p class="paragraph">${rich(chapter.connection[3])}</p></details></div>
  <h3>${following?'다음 단원 · '+esc(following.title):'임베디드에서 피지컬 AI까지'}</h3><p class="paragraph">${following?rich(next):'센서의 표본 한 개가 펌웨어와 운영체제를 거쳐 모델의 입력이 되고, 그 출력이 제어기를 통해 움직임으로 바뀌는 과정을 그려 보자. 각 경계에서 단위, 시간, 좌표가 어떻게 바뀌는지 설명하면 전체 시스템을 이해할 수 있다.'}</p>
  <div class="optionrow"><a class="soft" href="#${id}/design">${pad(part)}단원 코딩 연습</a></div>
 </section>`
}
function crossLesson(){
 const [dest,body]=lesson.connection, target=all.find(item=>item.id===dest);
 return `<aside class="panel stack cross-topic">
  <div class="over">${target.p>part?'다른 단원에서의 응용':'다시 쓰는 기초'} · ${dest}</div>
  <h3>${esc(target.l.title)}</h3><p class="paragraph">${esc(body)}</p>
  <div class="optionrow"><a class="soft" href="#${dest}/theory">관련 수업 읽기 ${ico('arrow-right')}</a></div>
 </aside>`
}
function theory(){
 const seen=new Set();
 return (idx===1?principlePanel()+picture():'')+`<section class="panel">${lesson.theory.map(([title,body],i)=>`<div class="section"><h2><span class="badge">${pad(i+1)}</span>${esc(title)}</h2><p>${rich(body,seen)}</p></div>`).join('')}</section>`+
 call('lightbulb','계산과 적용',lesson.example)+dive()+crossLesson()+
 `<details class="panel refs"><summary>${ico('book-open')}${pad(part)}단원 학습 목표와 참고 자료</summary><p class="paragraph">${rich(chapter.intro)}</p>${chapter.refs.map(anchor).join('')}</details>`+motion()
}
let snippets=[];
function snippet(title,code){
 const j=snippets.push({title,code})-1;
 return `<section class="console"><div class="bar row"><strong>${ico('terminal')}${esc(title)}</strong><button data-copy="${j}">${ico('copy')}복사</button>${/^[\w.-]+\.\w+$/.test(title)?'<button data-dl="'+j+'">'+ico('download')+'저장</button>':''}</div><pre tabindex="0">${esc(code)}</pre></section>`
}
function studyPanel(){
 const s=PLATFORM.study[part];
 return `<details class="panel stack lab lab-reading" id="study">
 <summary>${ico('book-open')}결과 해설 · ${esc(s.title)}</summary>
 <div class="study-body">${s.html}</div>
 <div class="optionrow"><a class="soft" href="#${id}/field">실습 처음으로</a>${part===18?'<a class="soft" href="#integration/inspect">검사 경로 설계하기</a>':`<a class="soft" href="#${unitLink(part+1)}">다음 실습 · ${esc(BOOK[part+1].practical.name)}</a>`}</div>
 </details>`
}
function implementation(i){
 const [title,exercise,hint]=workshopTasks[i],task=PLATFORM.tasks[stages[i][0]];
 return `<section class="lab-step stack" data-todo="${i+1}">
 <div class="over">시작 코드 · TODO ${pad(i+1)}</div><h3>${esc(title)}</h3>
 <p><code>${esc(task.file)}</code>에서 이 부분을 작성하세요. 완성 코드를 사용한다면 구현된 부분을 읽고 실행 단계로 넘어가세요.</p>
 <p>${esc(exercise)}</p>
 <details><summary>작성할 부분과 힌트</summary>${snippet('TODO '+pad(i+1),task.blank)}<p>${esc(hint)}</p></details>
 <details><summary>참고 구현 보기</summary>${snippet('참고 구현',task.answer)}</details>
 ${task.checked!==part?`<p class="fine">이번에는 오버레이를 작성하고 두 DTB를 만듭니다. 이 단계의 <code>check.py ${i+1}</code> 검사는 ${pad(task.checked)}단원에서 진행합니다.</p>`:''}
 </section>`
}
function field(){
 const p=chapter.practical,[key,title]=routeFor(part),i=stageIndex(key),explained=new Set();
 return `<section class="heading field-hero" id="field">
 <div class="over">프로젝트 실습 ${pad(part)} / ${keys.length}</div>
 <h1>${esc(p.name)}</h1><p class="project-goal">${rich(p.summary,explained)}</p><p class="lab-env">${ico('cpu')} ${esc(p.environment)}</p>
 </section>
 <section class="panel stack lab course-practice">
 <h2>이번에 할 일</h2><p>${rich(p.plan,explained)}</p>
 <div class="thread-note"><h3>시작하기 전에</h3><p class="paragraph">${rich(p.previous,explained)}</p>
 <a class="lab-guide" href="#${key}">${ico('book-open')}${i+1}단계 작업 안내 · ${esc(title)}</a></div>
 <details class="archive-info" ${part===1?'open':''}><summary>${part===1?'시작 코드 받기':'프로젝트 파일과 작업 폴더'}</summary>
 <p>직접 작성하려면 <b>시작 코드 ZIP</b>을 한 번만 풀고 <code>student/platform</code>에서 작업합니다. 마지막 실습까지 같은 폴더를 사용하세요. 구현된 코드를 먼저 실행하려면 <b>완성 코드 ZIP</b>의 <code>platform</code> 폴더를 사용하세요.</p>
 <div class="optionrow"><button class="soft" data-do="starter">${ico('download')}시작 코드 ZIP</button><button class="soft" data-do="platform">${ico('download')}완성 코드 ZIP</button></div>
 </details>
 ${implementationUnits[i]===part?implementation(i):''}
 <h2>개발 PC에서 실행</h2><p class="fine">단계 안내에 따라 환경을 준비한 뒤 <code>platform</code> 폴더에서 실행하세요.</p>
 ${snippet('터미널',p.commands)}
 ${call('layers','결과 확인과 다음 단계',p.result,'info')}
 </section>
 ${studyPanel()}
 ${evidencePanel()}
 ${additionalField()}
 ${extensionMaterials()}`
}
function extensionMaterials(){
 const s=chapter.seminar,deep=DEEP[part];
 return `<details class="panel stack lab more-lab"><summary>${ico('layers')}심화 과제 · ${esc(s.title)}</summary>
 <p>${rich(s.setup)}</p>${snippet('분석 자료',s.trace)}
 <p>${rich(s.read)}</p>${call('wrench','조건을 바꿔 확인하기',s.lab,'info')}
 ${[7,10].includes(part)?`<h3>${esc(deep.title)}</h3><p>${rich(deep.intro.replace('07단원 심화 사례','프로젝트 07번의 심화 과제'))}</p>
 ${deep.body.map(([h,p])=>`<h3>${esc(h)}</h3><p>${rich(p)}</p>`).join('')}${snippet('터미널',deep.sample)}<p>${rich(deep.read)}</p>${anchor(deep.link)}`:''}
 ${part===18?pipelineFiles():''}
 </details>`
}
function additionalField(){
 const f=FIELD[part];
 if(!f)return '';
 return `<details class="panel stack lab more-lab" id="optional"><summary>${ico('cpu')}응용 예제 (선택) · ${esc(f.title)}</summary>
 <p class="fine">다른 조건에서 같은 원리를 적용하는 독립 예제입니다. 다음 단원으로 넘어갈 때는 위의 단원 실습 결과를 사용합니다.</p><h3>실행 환경</h3><p>${rich(f.env)}</p><p>${rich(f.aim)}</p>${f.steps.map(([title,body,c],i)=>`<h3>${i+1}. ${esc(title)}</h3><p>${rich(body)}</p>${c?snippet(title,c):''}`).join('')}
 ${part===18?`<h3>브라우저에서 회전대 시험 실행</h3><p>위 tracker.py 원본을 내장 Python으로 실행한다. 장애 주입 결과가 회귀 기준과 일치하는지 마지막 줄을 확인한다.</p><div class="console"><div class="bar row"><strong>tracker.py</strong><button class="primary" id="run-project" data-do="project">${ico('play')}실행</button></div><pre class="response" id="project-output" aria-live="polite">실행 대기 중</pre></div>`:''}
 ${call('circle-check','검증 기준',f.verify,'info')}${call('wrench','문제 해결',f.fix)}
 <div>${anchor(f.link)}</div></details>`
}
function designPanel(){
 const d=DESIGN[part],draft=state.solutions[part]??d.starter;
 const cart=d.cart?`<h3>카트 시험 · 두 바퀴로 원 그리기</h3>
 <p>2초간 10 ms 간격으로 움직인다. 한쪽 속도만 제한했을 때와 같은 비율로 제한했을 때를 비교한다. 반경 오차는 목표 원의 중심 (0, 300) mm에서 최종 위치까지의 거리와 300 mm의 차이다. 세 번째 시험에서는 500 ms부터 700 ms 직전까지 관측을 끊는다.</p>
 <details><summary>카트 적분 코드 읽기</summary><div class="console"><pre>${esc(d.cart)}</pre></div></details>
 <div class="console"><div class="bar row"><strong>cart.py · 위에서 작성한 함수 사용</strong><button data-do="cart" class="primary" id="run-cart">${ico('play')}카트 시험</button></div><pre class="response" id="cart-output" aria-live="polite">먼저 코딩 연습의 검사 6개를 통과하세요.</pre></div>
 <details><summary>궤적과 정지 구간 해석</summary><p>같은 비율로 제한하면 목표 원 위에 남고, 한쪽만 자르면 2초 후 반경 오차가 약 32.64 mm다. 마지막 정상 표본은 450 ms다. 530 ms까지 유효하고 540~690 ms에 정지 명령이 16번 나간다. 궤적은 같아도 회전각은 1.600 rad에서 1.472 rad로 줄어든다. 이 모형은 미끄러짐과 가감속 시간을 생략한다.</p></details>`:'';
 return `<details class="panel stack lab" id="design"><summary>${ico('file-code')}${pad(part)}단원 코딩 연습 · ${esc(d.title)}</summary>
 <div class="over">선수 수업</div><div class="optionrow">${d.pre.map(k=>`<button class="soft" data-go="${k}/theory">${k} ${esc(all.find(o=>o.id===k)?.l.title||'')}</button>`).join('')}</div>
 <p>${rich(d.why)}</p><h3>구현 조건</h3><p>${rich(d.task)}</p>
 <p class="fine">TODO를 완성한 뒤 Ctrl + Enter로 검사한다. 시작 코드에는 일부 기능이 빠져 있다. 검사 결과에서 실패한 입력과 기대값을 대조해 보자.</p>
 <div class="console"><div class="bar row"><strong>design_${pad(part)}.py</strong>
 <button data-do="resetDesign">${ico('rotate-ccw')}초기 코드</button>
 <button id="run-design" class="primary" data-do="testDesign">${ico('play')}검사</button></div>
 <textarea id="design-editor" aria-label="코딩 연습 코드 편집기" maxlength="40000" rows="10" wrap="off" spellcheck="false" autocapitalize="off">${esc(draft)}</textarea>
 <pre class="response" id="design-output" aria-live="polite">${state.passed[part]?'✓ 6/6 통과 · 이전 검사 기록':'기본·경계 조건 6개 검사 대기 중'}</pre></div>
 <details><summary>시험 입력과 기대 결과</summary><div class="console"><pre>${esc(d.checks.trim())}</pre></div></details>
 <details><summary>구현 힌트</summary><p>${rich(d.hint)}</p></details>
 <details><summary>참조 풀이와 비교하기</summary>${snippet('참조 풀이',d.answer)}<p>${rich(d.reason)}</p></details>
 <h3>조건을 바꿔 생각하기</h3><p>${rich(d.transfer[0])}</p><details><summary>풀이 근거 확인</summary><p>${rich(d.transfer[1])}</p></details>
 ${cart}<div class="fine">함께 읽기　${anchor(d.ref||chapter.refs[0])}</div></details>`
}
function lab(){
 const l=lesson.lab,code=state.drafts[id]??l.code;
 return experimentPanel()+`<details class="panel stack lab" id="code-example"><summary>${ico('file-code')}Python으로 더 실험하기</summary>
 <p class="fine">선택 활동입니다. 이 페이지에서 코드를 고치고 실행할 수 있습니다. 수정한 코드는 이 브라우저에 저장됩니다.</p>
 <h2>${esc(l.title)}</h2><p>${rich(l.task)}</p>
 <div class="console"><div class="bar row"><strong>${ico('file-code')}lesson_${id}.py</strong>
 <button data-do="restore" title="예제 복원">${ico('rotate-ccw')}복원</button><button data-do="copy">${ico('copy')}복사</button>
 <button class="primary" data-do="execute" id="run">${ico('play')}실행</button></div>
 <textarea id="editor" aria-label="Python 코드 편집기" maxlength="40000" rows="${Math.min(20,code.split('\n').length+1)}" wrap="off" spellcheck="false" autocomplete="off" autocapitalize="off">${esc(code)}</textarea>
 <pre class="response" id="output" aria-live="polite">실행 버튼이나 Ctrl + Enter로 결과를 확인하세요.</pre></div>
 <details><summary>원본 예제의 예상 출력</summary><div class="console"><pre>${esc(l.output)}</pre></div></details>
 ${call('sliders-horizontal','조건 바꿔 보기',l.change,'info')}
 ${call('wrench','오류 재현과 진단',l.debug)}
 <section class="stack"><h3>예제 확인</h3><div class="list">${['원본을 실행하고 예상 출력과 대조했다.','조건을 바꾸고 결과가 달라진 이유를 설명할 수 있다.','오류의 원인을 찾고 원래 동작을 복구했다.'].map((t,j)=>`<label class="check"><input type="checkbox" data-task="${id+j}" ${state.tasks[id+j]?'checked':''}>${t}</label>`).join('')}</div></section>
 </details>
 ${motion()}
 ${idx===chapter.lessons.length||['design','pipeline'].includes(state.last.split('/')[1])?designPanel()+pipelinePanel():''}`
}
function quiz(){
 const [q,opts,key,why]=lesson.quiz,pick=state.quiz[id],ok=pick===key,answered=pick!==undefined;
 return `<section class="panel stack"><div class="row"><span class="over">01 · 개념 확인</span>${answered?'<button class="soft" data-do="retry">다시 풀기</button>':''}</div><h2>${rich(q)}</h2>
 <div class="choices">${opts.map((o,i)=>`<button class="choice ${answered&&i===key?'right':pick===i?'wrong':''}" data-answer="${i}" aria-pressed="${pick===i}"><span class="badge">${String.fromCharCode(65+i)}</span><span>${rich(o,new Set(Object.keys(terms)))}</span>${answered&&i===key?ico('circle-check'):pick===i?ico('x'):''}</button>`).join('')}</div>
 ${answered?call(ok?'circle-check':'lightbulb',ok?'정답입니다':'정답은 '+String.fromCharCode(65+key)+'입니다',why,ok?'info':''):''}</section>
 <section class="panel stack"><span class="over">02 · 응용 문제</span><h2>${rich(lesson.challenge[0])}</h2>
 <textarea id="answer" maxlength="6000" placeholder="계산 과정이나 판단 근거를 기록하세요." aria-label="내 풀이">${esc(state.answers[id]||'')}</textarea>
 <details><summary>해설과 비교하기</summary><div class="paragraph">${rich(lesson.challenge[1])}</div></details></section>${chapterReview()}${motion()}`;
}
function show(){
 stopRun();snippets=[];
 $('#page').innerHTML='<article>'+(mode==='field'?field():mode==='seminar'?seminar():head()+({theory,lab,quiz}[mode])())+'</article>';redraw();
 $$('button[title]',$('#page')).forEach(b=>{if(!b.textContent.trim())b.setAttribute('aria-label',b.title)});
}
function readingTitle(p,l,tab){
 const c=BOOK[p];
 const label={lab:'개념 실험 · '+l.title,quiz:'퀴즈 · '+l.title,seminar:'심화 · '+c.seminar.title,field:'설계 프로젝트 · '+c.practical.name,study:'결과 해설 · '+PLATFORM.study[p].title,optional:'응용 예제 · '+FIELD[p].title,design:'코딩 연습 · '+DESIGN[p].title,portfolio:'포트폴리오 · '+c.evidence.artifact,pipeline:'카트 주행 시험'};
 return label[tab]??l.topic+' · '+l.title
}
function navigate(path,fromHash=false){
 toggleCourse(false);state.visited=true;
 const [requested,tab]=path.split('/'),item=all.find(s=>s.id===requested)||all[0];
 part=item.p;idx=item.i;lesson=item.l;chapter=BOOK[part];id=item.id;const panel=(['portfolio','design','field','optional','study'].includes(tab)||(part===18&&tab==='pipeline'))?tab:null;mode=modeFor(panel||(modes.includes(tab)?tab:'theory'));expanded=part;
 if(modal.open)modal.close();menu(false);
 state.last=id+'/'+(panel||mode);state[mode==='field'?'lastPractice':'lastLesson']=state.last;persist();
 if(!fromHash&&location.hash!=='#'+state.last){try{history.pushState(null,'','#'+state.last)}catch{location.hash=state.last}}
 document.title=readingTitle(part,lesson,panel||mode)+' · 피지컬 AI 임베디드';
 const project=mode==='field';
 $('.tabs').hidden=project;$('#project-nav').hidden=!project;
 $('#eyebrow').textContent=project?'설계 프로젝트　/　'+(stageIndex(routeFor(part)[0])+1)+'단계':'이론 수업　/　'+pad(part)+'단원';
 $('#chapter').textContent=project?routeFor(part)[1]:chapter.title;
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-selected',b.dataset.mode===mode));
 toc();show();foot();revealNav();window.scrollTo(0,0);if(panel&&panel!=='field')openExercisePanel(panel)
}
function pop(title,html){
 modal.innerHTML=`<div class="row"><h2 id="modal-title">${esc(title)}</h2><button data-do="dismiss" class="icon" aria-label="닫기">${ico('x')}</button></div>${html}`;modal.className='stack';
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
// The displayed names drive search. Bookmarks from older releases keep their original targets.
function searchBook(query){
 const canonical=query.trim().toLowerCase()
   .replace(/(?:(?<!기)본 ?실습|실습편|단원별 ?실습)/g,'단원 실습').replace(/(?:브라우저|기본) ?(?:실험|실습)/g,'코드 예제')
   .replace(/설계 ?(?:과제|문제)/g,'연습문제').replace(/(?:확장|선택) ?실습/g,'응용 예제')
   .replace(/실습 ?해설/g,'결과 해설').replace(/종합 ?(?:프로젝트|설계)/g,'설계 프로젝트')
   .replace(/실습 ?설계표/g,'실습 순서표').replace(/(?:시스템 ?)?통합 ?실습/g,'최종 결과 비교')
   .replace(/제퍼/g,'zephyr').replace(/누클레오/g,'nucleo');
 if(!canonical&&mode!=='field')return all.map(result).join('');
 const compact=x=>x.toLowerCase().replace(/\s+/g,'');
 const tokens=canonical.split(/\s+/);
 const matches=t=>{const q=compact(t);return tokens.every(k=>q.includes(k))};
 const entry=(target,label,title,extra='')=>`<button class="result" data-go="${target}"${extra}><small>${esc(label)}</small>${esc(title)}</button>`;
 const index=[...stages.map(([key,title],i)=>[key,'설계 프로젝트 '+(i+1)+'단계',title]),['syllabus','이론 수업','144개 개념 실험과 퀴즈'],['practice','설계 프로젝트','단원 실습 목차'],['projects','프로젝트 결과물','6단계 안내'],['materials','준비물','개발 환경과 장비'],['plan','실습 순서표','단원별 결과물'],['integration','최종 결과 비교','두 제어 방식과 로봇 팔의 경로']];
 if(!canonical)return keys.map(n=>entry(unitLink(n),'프로젝트 실습 '+pad(n),BOOK[n].practical.name)).join('');
 const direct=index.filter(([,name,about])=>matches(name+' '+about)).map(([hash,name,about])=>entry(hash,name,about));
 const byType=[['실습','field'],['코드예제','lab'],['개념실험','lab'],['연습문제','design'],['코딩연습','design'],['결과해설','study'],['응용예제','optional'],['포트폴리오','portfolio']].find(([name])=>compact(canonical).includes(name))?.[1];
 const hits=[],more=[];
 for(const p of keys){
  const c=BOOK[p],a=c.principle,deep=lessonDeep(p),note=PLATFORM.study[p];
  const prefix=pad(p)+'단원', context=prefix+' '+c.title;
  const item=(tab,label,title,body,idx=1,extra='')=>{
   if(byType&&tab!==byType)return;
   const where=prefix+' · '+label;
   const heading=context+' '+label+' '+title+' '+prefix+' '+label+' '+(tab==='field'?prefix+' 실습':'');
   const priority=matches(heading)||matches(where+' '+title);
   if(priority||matches(heading+' '+(typeof body==='string'?body:JSON.stringify(body))))
      (priority?hits:more).push(entry(slug(p,idx)+'/'+tab,where,title,extra))
  };
  item('field','프로젝트 실습',c.practical.name,[c.practical,'단원 실습',routeFor(p)[1]]);
  item('study','결과 해설',note.title,note.html.replace(/<[^>]+>/g,' '));
  item('design','코딩 연습 · 연습문제',DESIGN[p].title,DESIGN[p],8);
  item('portfolio','포트폴리오',c.evidence.artifact,c.evidence,8);
  item('optional','응용 예제 (선택)',FIELD[p].title,FIELD[p]);
  item('seminar','심화',c.seminar.title,[c.seminar.setup,c.seminar.sections,c.seminar.dialog]);
  item('theory','핵심 원리',c.title,[...c.connection,a.intro,a.core,a.example]);
  item('quiz','마무리',a.check[0],[...a.check,a.next],8);
  if(deep)item('theory','심화',deep.title,deep,deep.at,' data-deep="1"');
  if(byType&&byType!=='lab')continue;
  c.lessons.forEach((l,j)=>{
   const lid=slug(p,j+1),text=context+' '+lid+' '+l.title+' '+l.topic;
   const {lab,...theory}=l;
   if(!byType&&matches(text+' '+JSON.stringify(theory))){
    (matches(text)?hits:more).push(result({id:lid,l,title:c.title}));
   }else if(matches(text+' 개념 실험 코드 예제 '+JSON.stringify([lessonsInteractive[lid]?.prompt,alternateInteractive[lid]?.prompt,lab]))){
    (matches(text+' 개념 실험 코드 예제 '+lab.title)?hits:more).push(entry(lid+'/lab',lid+' · 개념 실험',l.title))
   }
  });
 }
 return direct.concat(hits,more).join('')
}
function listing(type){
 const dict=type==='library';
 pop(dict?'용어 사전':'교과서 검색',`<input class="input" type="search" id="query" aria-label="검색" placeholder="${dict?'용어 또는 설명 검색':'수업, 개념 실험, 프로젝트 검색'}"><div id="results" class="results"></div>`);
 const update=()=>{
  const query=$('#query').value,key=query.trim().toLowerCase().split(/\s+/);
  const matches=x=>key.every(k=>x.toLowerCase().includes(k));
  $('#results').innerHTML=(dict?Object.entries(terms).filter(([k,v])=>matches(k+' '+v)).sort().map(([k,v])=>`<div class="result"><strong>${k}</strong><p>${esc(v)}</p></div>`).join(''):searchBook(query))||'<p>일치하는 항목이 없습니다.</p>'
 };$('#query').oninput=update;$('#query').focus();update()
}
const result=o=>`<button class="result" data-go="${o.id}/theory"><small>${o.id} · ${esc(o.title)} · ${esc(o.l.topic)}</small>${esc(o.l.title)}${state.marks[o.id]?'　'+ico('bookmark-check'):''}</button>`;
function settings(){
 const saved=all.filter(o=>state.notes[o.id]||state.marks[o.id]);
 pop('학습 기록 및 설정',`<div class="callout info">수업 ${all.filter(o=>state.done[o.id]).length}/${total} 완료 · 퀴즈 ${all.filter(o=>state.quiz[o.id]===o.l.quiz[2]).length}/${total} 정답 · 코드 연습 ${Object.values(state.tasks).filter(Boolean).length}/${total*3} · 설계 프로젝트 ${completedLabs()}/${keys.length} 완료 · 코딩 연습 ${keys.filter(k=>state.passed[k]).length}/${keys.length} 통과</div>
 <p>${storageError?'현재 브라우저에서 자동 저장을 사용할 수 없습니다.':'기록은 이 브라우저에 자동 저장됩니다.'} 파일 위치나 브라우저를 바꾸기 전에 기록을 내보내세요. 코드 수정본과 메모도 포함됩니다.</p>
 <div class="row"><button class="soft" data-do="export">${ico('download')}기록 내보내기</button><button class="soft" data-do="import">${ico('upload')}불러오기</button><button class="soft" data-do="reset">초기화</button></div>
 <h3>포트폴리오 · ${recordedChapters().length}개 단원 작성</h3>
 <div class="optionrow">${recordedChapters().length?'<button class="primary" data-do="reports">작성한 기록 저장 (.md)</button>':''}<button class="soft" data-go="${slug(part,8)}/portfolio">${pad(part)}단원 기록 열기</button></div>
 <p class="fine">단원별 포트폴리오에 작성한 내용만 모아 저장합니다. 전체 학습 기록 파일에는 코드와 메모도 포함됩니다.</p>
 <h3>책갈피와 메모</h3><div class="results">${saved.map(result).join('')||'각 수업 제목 위의 메모와 책갈피 아이콘을 사용하세요.'}</div>
 <details><summary>교과서 안내</summary><p class="paragraph">이론 수업은 개념 설명과 화면에서 조작하는 실험, 퀴즈로 진행합니다. 코딩 연습도 브라우저 안에서 할 수 있습니다. 설계 프로젝트는 별도 과정입니다. 수업과 프로젝트의 진도는 각 화면 아래의 완료 버튼으로 따로 기록합니다.</p></details>
 <button class="soft" data-do="credits">오픈소스 및 글꼴 고지</button>`)
}
function saveFile(name,data,mime='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
async function copyText(text){
 try{await navigator.clipboard.writeText(text)}catch{
  const tmp=document.createElement('textarea');tmp.value=text;document.body.append(tmp);tmp.select();const ok=document.execCommand('copy');tmp.remove();if(!ok){toast('텍스트를 직접 선택해 복사하세요.');return}
 }toast('코드를 복사했습니다.')
}
let worker=null,timer=null,warm=null,pending=null;
function bootstrap(){
 const url=URL.createObjectURL(new Blob([$('#workerJS').textContent],{type:'text/javascript'}));
 try{return new Worker(url)}finally{setTimeout(()=>URL.revokeObjectURL(url),1500)}
}
function preparePython(){
 if(worker||warm||pending||document.hidden)return;
 let w;
 try{w=bootstrap()}catch{return}
 pending=w;
 const failed=()=>{if(pending===w){pending=null;w.terminate()}};
 w.onerror=failed;
 w.onmessage=({data})=>{
  if(!data.ready){failed();return}
  if(pending===w){pending=null;warm=w;w.onerror=w.onmessage=null}
 };
 w.postMessage({bundle:$('#runtime').textContent});setTimeout(failed,45000)
}
function stopRun(){
 clearTimeout(timer);if(worker)worker.terminate();worker=null;runToken++;
 for(const [selector,out,label] of [['#run-arm','#arm-output','경로 계산'],['#run','#output','실행'],['#run-project','#project-output','실행'],['#run-design','#design-output','검사'],['#run-cart','#cart-output','카트 시험'],['#run-pipeline','#pipeline-output','카트 주행 시험 실행']]){
  const b=$(selector);
  if(b?.textContent==='중지'){b.innerHTML=ico('play')+label;$(out).textContent='실행을 중지했습니다.'}
 }
}
function designChanged(){
 stopRun();delete state.passed[part];
 $('[data-do="design"]').innerHTML=ico('file-code')+'연습문제';
 $('#design-output').classList.remove('error');
 $('#design-output').textContent='코드를 수정했습니다. 다시 검사하세요.';
 if($('#pipeline-output'))$('#pipeline-output').textContent='코딩 연습의 함수를 변경했습니다. 검사를 통과한 뒤 카트 주행 시험을 다시 실행하세요.';
 if($('#cart-output'))$('#cart-output').textContent='수정한 함수를 다시 검사하세요.'
}
function execute(target,request){
 const designRun=target==='arm';
 const cap=target==='project', test=target==='design', cart=target==='cart', pipe=target==='pipeline', d=DESIGN[part];
 const prefix=designRun?'arm':pipe?'pipeline':cap?'project':cart?'cart':test?'design':'';
 const out=$(prefix?'#'+prefix+'-output':'#output'),run=$(prefix?'#run-'+prefix:'#run');
 if(cart&&!state.passed[part]){out.textContent='먼저 위의 코딩 연습을 풀고 6개 조건을 통과하세요.';return}
 const label=designRun?'경로 계산':pipe?'카트 주행 시험 실행':cart?'카트 시험':test?'검사':'실행';
 const useStudent=pipe&&state.passed[part];
 const source=designRun?request.source:pipe?(useStudent?$('#design-editor').value:d.answer)+'\n\n'+d.pipeline:cap?FIELD[18].steps.find(x=>x[0]==='tracker.py')[2]:test||cart?$('#design-editor').value+(test?d.checks:'\n\n'+d.cart):$('#editor').value;
 if(worker&&run.textContent!=='중지'){toast('실행 중인 실험을 먼저 중지하세요.');return}
 const finish=(msg,err=false)=>{stopRun();out.textContent=msg;out.classList.toggle('error',err);run.innerHTML=ico('play')+label};
 if(worker){finish('실행을 중지했습니다.');return}
 const token=++runToken;
 out.classList.remove('error');out.textContent='Python 환경을 준비하고 있습니다. 처음에는 수 초에서 수십 초가 걸릴 수 있습니다.';run.innerHTML=ico('square')+'중지';
 const cached=!!warm;
 const preparing=!!pending;
 if(cached){worker=warm;warm=null}else if(preparing){worker=pending;pending=null}
 else try{worker=bootstrap()}catch(e){finish('브라우저가 코드 실행을 차단했습니다. 개념 실험과 퀴즈는 그대로 이용할 수 있습니다.',true);return}
 worker.onmessage=({data:d})=>{
   if(token!==runToken)return;
   if(d.ready){
     clearTimeout(timer);timer=setTimeout(()=>finish('10초를 초과했습니다. 반복 조건을 확인하세요.',true),10000);
     out.textContent='실행 중…';worker.postMessage({code:source,designRun});return
   }
   if(d.error){finish(d.error,true);return}
   if(designRun){
    // Only the bundled, fixed exercise is sent on this path.
    warm=worker;worker=null;warm.onmessage=null;warm.onerror=null;
    try{
     const result=JSON.parse(d.out);
     if(result.error){finish(result.error,true);return}
     request.display(result);
     finish('새 경로를 계산했습니다. 위 그래프에서 두 제어 방식을 비교하세요.')
    }catch{finish('경로를 계산할 수 없습니다. 입력 좌표를 확인해 주세요.',true)}
    return
   }
   let actual=d.out??'',normal=source===lesson.lab.code||cap,ok=cap?actual.trim().endsWith('regression OK'):actual.trim()===lesson.lab.output.trim();
   if(pipe){
     const pass=actual.trim().endsWith('pipeline OK');
     finish((useStudent?'내가 작성한 함수':'참조 함수')+' · 브라우저 기준 입력\n'+actual+(d.err?'\n'+d.err:''),!pass);
     preparePython();return
   }
   if(test||cart){
     const pass=actual.trim().endsWith(cart?'cart OK':'6/6 통과');
     if(test){
      if(pass){state.solutions[part]=$('#design-editor').value;state.passed[part]=true}
      else delete state.passed[part];
      persist();
      $('[data-do="design"]').innerHTML=ico('file-code')+'연습문제'+(pass?' ✓':'');
      if($('#pipeline-output'))$('#pipeline-output').textContent=pass?'내가 작성한 함수로 카트 주행 시험을 실행할 수 있습니다.':'참조 함수로 카트 주행 시험을 실행할 수 있습니다.';
      if($('#cart-output'))$('#cart-output').textContent=pass?'아래 카트 시험을 실행하세요.':'먼저 코딩 연습의 여섯 가지 조건을 모두 통과하세요.'
     }
     finish(actual+(d.err?'\n'+d.err:'')+(pass?'\n\n✓ '+(cart?'카트 시험을 통과했습니다.':'코딩 연습의 여섯 가지 조건을 모두 통과했습니다.'):'\n\n입력과 기대 결과를 대조해 보세요.'),!pass);
     preparePython();return
   }
   if(normal){warm=worker;worker=null;warm.onmessage=null;warm.onerror=null}
   finish((actual||'(출력 없음)')+(d.err?'\n'+d.err:'')+(normal?(ok?'\n\n✓ 예상 출력과 일치합니다.':'\n\n예상 출력과 차이가 있습니다.'):'\n\n수정한 예제 실행 완료'),normal&&!ok)
 };
 worker.onerror=e=>finish(e.message||'Python 실행 환경을 시작할 수 없습니다.',true);
 timer=setTimeout(()=>finish('Python 초기화 시간이 초과되었습니다.',true),60000);
 if(cached)worker.onmessage({data:{ready:true}});else if(!preparing)worker.postMessage({bundle:$('#runtime').textContent})
}
async function projectArchive(key){
 const name=key==='starter'?'design-starter.zip':'platform-lab.zip',payload=PLATFORM[key];
 try{
  let bytes;
  if(typeof payload==='string')bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
  else{
   const res=await fetch(payload.path,{integrity:payload.integrity});
   if(!res.ok)throw Error('project archive');
   bytes=new Uint8Array(await res.arrayBuffer())
  }
  saveFile(name,bytes,'application/zip')
 }catch{toast('프로젝트 파일을 받지 못했습니다. 연결을 확인하고 페이지를 새로 고쳐 주세요.')}
}
const actions={
 starter:()=>projectArchive('starter'),platform:()=>projectArchive('zip'),
 supplyFile:saveSupplies,
 portfolio:()=>mode==='field'?openExercisePanel('portfolio'):navigate(id+'/portfolio'),pipelinePanel:()=>openExercisePanel('pipeline'),pipeline:()=>execute('pipeline'),
 report:()=>downloadReport([part]),reports:()=>downloadReport(recordedChapters()),
 overview:()=>showCourse('course',true),guide,project:()=>execute('project'),
 design:()=>mode==='field'?navigate(id+'/design'):openExercisePanel('design'),
 testDesign:()=>execute('design'),cart:()=>execute('cart'),
 saveDesign:()=>saveFile('design_'+pad(part)+'.py',$('#design-editor').value+DESIGN[part].checks),
 resetDesign:()=>{pop('시작 코드로 돌아갈까요?',`<p>작성 중인 이 단원의 코딩 연습 코드를 초기화합니다.</p><div class="row"><button class="soft" data-do="dismiss">취소</button><button class="primary" data-do="confirmDesign">초기화</button></div>`)},
 confirmDesign:()=>{modal.close();designChanged();delete state.solutions[part];persist();$('#design-editor').value=DESIGN[part].starter;$('#design-output').textContent='시작 코드를 복원했습니다.'},
 zoom:()=>{const p=$('.drawing'),b=$('[data-do="zoom"]');p.classList.toggle('zoomed');b.setAttribute('aria-pressed',p.classList.contains('zoomed'));b.innerHTML=p.classList.contains('zoomed')?ico('minimize-2')+'축소':ico('maximize-2')+'확대'},
 open:()=>menu(true),close:()=>menu(false),dismiss:()=>modal.close(),theme:()=>{state.dark=!state.dark;theme();persist()},
 library:()=>listing('library'),search:()=>listing('search'),settings,credits:()=>pop('라이선스',`<p>Pyodide · CPython · Emscripten · Lucide · Pretendard</p><div class="console"><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(LICENSES)}</pre></div>`),
 export:()=>saveFile('physical-ai-progress.json',JSON.stringify(state,null,2),'application/json'),import:()=>$('#jsonfile').click(),
 reset:()=>pop('학습 기록을 초기화할까요?','<p>이론 수업과 설계 프로젝트 진도, 수정한 코드, 퀴즈, 포트폴리오, 메모와 책갈피가 지워집니다.</p><div class="row"><button class="soft" data-do="settings">취소</button><button class="primary" data-do="clear">모두 초기화</button></div>'),
 clear:()=>{state=newState();theme();navigate(state.last);toast('기록을 초기화했습니다.')},
 complete:()=>{state.done[id]=!state.done[id];persist();toc();foot();toast(state.done[id]?'수업 완료를 기록했습니다.':'완료 표시를 취소했습니다.')},
 advance:()=>mode==='quiz'?(relative(1)?navigate(relative(1).id+'/theory'):guide()):navigate(id+'/'+(mode==='lab'?'quiz':'lab')),
 completeField:()=>{
  state.practiceDone[part]=!state.practiceDone[part];persist();toc();foot();
  $('[data-do="completeField"]').focus({preventScroll:true});
  toast('프로젝트 '+pad(part)+'번 실습 '+(state.practiceDone[part]?'완료':'완료 취소')+' · '+completedLabs()+'/'+keys.length)
 },
 note:()=>{pop('수업 메모 · '+id,`<p>${esc(lesson.title)}</p><textarea id="notes" rows="8" maxlength="12000" placeholder="배운 내용과 질문을 기록하세요.">${esc(state.notes[id]||'')}</textarea><small>입력한 메모는 브라우저에 자동 저장됩니다.</small>`);$('#notes').focus()},
 mark:()=>{state.marks[id]=!state.marks[id];persist();const btn=$('[data-do="mark"]');btn.innerHTML=ico(state.marks[id]?'bookmark-check':'bookmark');btn.setAttribute('aria-pressed',!!state.marks[id]);toast(state.marks[id]?'책갈피에 추가했습니다.':'책갈피에서 제외했습니다.')},
 restore:()=>{stopRun();delete state.drafts[id];persist();$('#editor').value=lesson.lab.code;$('#output').textContent='원본 코드를 복원했습니다.';$('#run').innerHTML=ico('play')+'실행'},
 copy:()=>copyText($('#editor').value),dl:()=>saveFile('lesson_'+id+'.py',$('#editor').value),execute,
 field:()=>navigate(id+'/field'),
 retry:()=>{delete state.quiz[id];persist();show()}
};
document.addEventListener('click',e=>{
 const resetExperiment=e.target.closest('[data-ix-reset]');
 if(resetExperiment){changeExperiment(resetExperiment,true);persist();return}
 const link=e.target.closest('a[data-co-task]');
 const inPage=e.target.closest('a[href^="#"]');
 if(inPage&&!modal.open&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&inPage.hash===location.hash&&inPage.hash==='#'+id+'/study'){
  e.preventDefault();openExercisePanel('study');return
 }
 if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(link.hash.slice(1));actions[link.dataset.coTask]();return}
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('track' in d||'handCopy' in d||'block' in d||'jumpWorkshop' in d||'openTrajectory' in d)handControl(b);
 else if(d.do)actions[d.do]();
 else if(d.go){
  if(Object.hasOwn(sections,d.go)){modal.close();location.hash=d.go;return}
  navigate(d.go);if(d.deep)$('#deep')?.scrollIntoView()
 }
 else if('config' in d){
   const k=Number(d.config);
   if(part===9||part===11)$('#ctrl').value=k+1;else configs[part]=k;
   redraw();$('[data-config="'+k+'"]')?.focus({preventScroll:true})
 }
 else if(d.mode)navigate(id+'/'+d.mode);
 else if(d.group){const p=Number(d.group);if(p!==part){navigate(slug(p,1)+'/theory');if(innerWidth<=960)menu(true)}else{expanded=expanded===p?0:p;toc()}}
 else if(d.term)pop(d.term,`<p class="paragraph">${esc(terms[d.term])}</p><button class="soft" data-do="library">용어 사전 열기</button>`);
 else if('answer' in d){state.quiz[id]=+d.answer;persist();show();$('[data-answer="'+d.answer+'"]').focus({preventScroll:true})}
 else if('copy' in d)copyText(snippets[d.copy].code);
 else if('dl' in d){const x=snippets[d.dl];saveFile(x.title,x.code)}
});
document.addEventListener('change',e=>{if(e.target.matches('[data-ix-value]'))persist()});
document.addEventListener('input',({target:t})=>{
 if('ixValue' in t.dataset){changeExperiment(t);return}
 if(t.id==='ctrl'){redraw();return}
 if(t.id==='with-ros'){state.withRos=t.checked;persist();$('#supply-box').innerHTML=supplyList();$('#with-ros').focus({preventScroll:true});return}
 if('supply' in t.dataset){state.supplies[t.dataset.supply]=t.checked;persist();$('#supply-count').textContent=$$('[data-supply]:checked').length+' / '+$$('[data-supply]').length+' 준비';return}
 if(t.id==='notes')state.notes[id]=t.value;
 else if(t.id==='answer')state.answers[id]=t.value;
 else if(t.id==='design-editor'){designChanged();state.solutions[part]=t.value}
 else if(t.id==='editor'){state.drafts[id]=t.value;if(worker)stopRun();$('#run').innerHTML=ico('play')+'실행';$('#output').textContent='코드를 수정했습니다. 다시 실행하세요.'}
 else if(t.dataset.record&&recordFields.some(([k])=>k===t.dataset.record))(state.records[part]??={})[t.dataset.record]=t.value;
 else if(t.dataset.task)state.tasks[t.dataset.task]=t.checked;
 else return;persist()
});
$('#jsonfile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(file.size>12000000)throw Error();const next=clean(JSON.parse(await file.text()));
  pop('저장한 기록으로 바꿀까요?',`<p>${esc(file.name)}의 학습 기록으로 현재 기록을 교체합니다. 수정한 코드는 실행 전에 확인하세요.</p><div class="row"><button class="soft" data-do="settings">취소</button><button class="primary" id="accept">불러오기</button></div>`);
  $('#accept').onclick=()=>{state=next;theme();navigate(state.last);toast('기록을 불러왔습니다.')}
 }catch{pop('불러올 수 없습니다.','<p>이 교과서에서 내보낸 JSON 파일을 선택하세요.</p>')}
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.open)menu(false);
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();listing('search');return}
 if(e.target.id==='editor'||e.target.id==='design-editor'){
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();execute(e.target.id==='design-editor'?'design':null)}
  if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();e.target.setRangeText('    ',e.target.selectionStart,e.target.selectionEnd,'end');e.target.dispatchEvent(new Event('input',{bubbles:true}))}
 }
 if(e.target.dataset?.mode&&['ArrowRight','ArrowLeft'].includes(e.key)){const m=modes[(modes.indexOf(mode)+(e.key==='ArrowRight'?1:modes.length-1))%modes.length];navigate(id+'/'+m);$('[data-mode="'+m+'"]').focus()}
});
addEventListener('hashchange',openBookURL);
addEventListener('resize',()=>{if(innerWidth>960)menu(false)});
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)modal.close()}});
$$('[data-icon]').forEach(x=>{x.innerHTML=ico(x.dataset.icon);if(x.title)x.setAttribute('aria-label',x.title)});
// The reader positions each deep link after building its content.
if('scrollRestoration' in history)history.scrollRestoration='manual';
theme();if(['#co-main','#page'].includes(location.hash))showCourse();else openBookURL();
const initialAnchor=location.hash;
if(/\/(?:study|optional|design|portfolio|inspect|pipeline)$/.test(initialAnchor)){
 let moved=false;
 for(const ev of ['wheel','touchstart','pointerdown','keydown'])addEventListener(ev,()=>{moved=true},{once:true,passive:true});
 const target=initialAnchor.split('/')[1];
 const realign=()=>{if(!moved&&location.hash===initialAnchor)$(target==='inspect'?'.ds-custom':'#'+target)?.scrollIntoView({block:'start'})};
 addEventListener('pageshow',()=>requestAnimationFrame(realign),{once:true});
 if(document.fonts)document.fonts.ready.then(()=>requestAnimationFrame(realign))
}
if(storageError)toast('자동 저장이 꺼져 있습니다. 설정에서 기록을 내보내세요.');
