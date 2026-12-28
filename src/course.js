// An introduction with real links into the same reader. Lesson IDs stay stable across releases.
const pathways=[
 ['컴퓨터와 펌웨어','센서의 숫자가 어디에 저장되고 전원이 켜지면 어떤 코드가 먼저 실행되는지 추적합니다.','03-08','저장 중에 전원을 끄면 어떤 설정이 남을까요?'],
 ['주변장치와 실시간 운영체제','핀에서 신호를 읽고, 여러 작업에 실행 시간을 나누고, 운영체제에 제어권을 넘기는 과정을 배웁니다.','05-04','센서가 큐보다 빠르면 어느 값이 사라질까요?'],
 ['임베디드 리눅스','부팅 이미지와 장치 트리를 읽고, 드라이버가 장치를 찾아 앱에 값을 넘기는 경로를 확인합니다.','09-03','드라이버 초기화가 늦어지는 이유는 뭘까요?'],
 ['실시간 처리와 제어','통신 지연과 제어 주기를 함께 측정하고, 모터가 목표를 지나치거나 진동하는 원인을 찾습니다.','12-06','관측이 늦어지면 추종 오차는 어떻게 바뀔까요?'],
 ['로봇공학과 시뮬레이션','카메라 좌표를 로봇 좌표로 변환하고 ROS 2로 데이터를 연결해 가상 환경의 운동을 검증합니다.','13-04','로봇 팔이 같은 점에 닿는 자세는 왜 두 개일까요?'],
 ['로봇 AI와 시스템 통합','시연으로 정책을 학습하고 작은 보드에서의 추론 비용을 계산한 뒤, 통신이 끊겨도 작동 규칙을 지키는지 시험합니다.','18-05','시연으로 배운 제어기는 표적을 더 잘 따라갈까요?']
];
const courseHashes=['course','intro','audience','outcomes','syllabus','projects','start'];
function courseIndex(){
 return pathways.map(([name,lead,lab,sample],i)=>{
  const start=3*i+1;
  const links=[start,start+1,start+2].map(k=>`<div class="co-chapter">
    <div><a href="#${slug(k,1)}/theory"><b>${pad(k)}</b> ${esc(BOOK[k].title)}</a><span>${BOOK[k].lessons.length}개 수업</span></div>
    <div class="co-lessons">${BOOK[k].lessons.map((l,j)=>`<a href="#${slug(k,j+1)}/theory"><small>${pad(j+1)}</small>${esc(l.title)}${state.done[slug(k,j+1)]?ico('check'):''}</a>`).join('')}</div></div>`).join('');
  return `<details class="co-unit"><summary><span class="co-range">${pad(start)}–${pad(start+2)}단원</span><span class="co-subject"><b>${name}</b><span>${lead}</span></span>${ico('chevron-down')}</summary>
   <div class="co-contents"><a class="co-example" href="#${lab}/lab">${ico('terminal')}<span>실습 미리보기</span>${sample}</a>${links}</div></details>`
 }).join('')
}
function courseIntro(){
 const recent=all.find(o=>state.last.split('/')[0]===o.id);
 const returning=!!recent&&(state.visited||state.last!=='01-01/theory'||Object.keys(state.done).length>0);
 const jump=returning?'#'+recent.id+'/'+(modes.includes(state.last.split('/')[1])?state.last.split('/')[1]:'theory'):'#01-01/theory';
 const label=returning?'이어서 학습하기':'첫 수업 시작하기';
 return `<div class="co-bar"><div class="co-wrap co-nav">
   <a href="#course" class="co-logo"><span class="logo">${ico('cpu')}</span>피지컬 AI 임베디드 <span class="co-mark">0 → 100</span></a>
   <nav aria-label="과정 둘러보기"><a href="#intro">과정 소개</a><a href="#audience">수강 대상</a><a href="#outcomes">학습 목표</a><a href="#syllabus">커리큘럼</a><a href="#projects">프로젝트</a></nav>
   <button data-do="settings" class="co-settings">${ico('notebook-pen')}학습 기록</button>
  </div></div>
  <main id="co-main" tabindex="-1">
  <div class="co-hero"><div class="co-wrap co-stage">
   <img class="co-cover" src="__COURSE_IMAGE__" width="1536" height="1024" alt="카메라, 회로 기판, 구동 바퀴가 연결된 교육용 로봇의 구성 예시" fetchpriority="high">
   <div class="co-text">
   <div class="co-label">${ico('book-open')} 인터랙티브 교과서 <span></span> 입문 · 중급</div>
   <h1>피지컬 AI 임베디드<br><em>센서에서 로봇 제어까지</em></h1>
   <p>카메라가 표적을 발견한 순간부터 바퀴가 움직이기까지.<br class="co-wide"> 펌웨어와 리눅스, 로봇 제어와 AI를 하나의 시스템으로 배웁니다.</p>
   <div class="co-facts"><span>${ico('layers')}${keys.length}개 단원 · ${total}개 수업</span><span>${ico('terminal')}브라우저 실습</span><span>${ico('box')}프로젝트 2개</span></div>
   <div class="co-actions"><a class="co-start" href="${jump}">${ico('play')}${label}</a><a class="co-outline" href="#syllabus">커리큘럼 보기</a></div>
   ${returning?`<div class="co-last">최근 수업　${recent.id}　${esc(recent.l.title)}　<a href="#01-01/theory">처음부터 보기</a></div>`:''}
   </div></div></div>
  <section class="co-wrap co-split co-block" id="intro">
    <div><div class="co-kicker">과정 소개</div>
    <h2>카메라는 표적을 찾았는데,<br>왜 로봇은 한발 늦을까요?</h2>
    <p>카메라가 읽은 위치는 모터가 움직일 때쯤 이미 과거의 값일 수 있습니다. 센서가 값을 읽고, 운영체제가 작업을 배정하고, AI가 추론을 마치는 동안에도 표적은 움직이니까요.</p>
    <p>이 과정에서는 센서가 읽은 시각과 명령이 적용된 시각을 대조합니다. 어느 단계에서 시간이 걸렸는지 찾고, 오래된 관측을 언제 버릴지 직접 결정합니다.</p></div>
    <div class="co-demo">
     <div class="co-demohead"><b>${ico('sliders-horizontal')} 미리 해보는 실습</b><span>18단원 · 통신 장애</span></div>
     <h3>지금 이 관측값을 써도 될까요?</h3>
     <p>슬라이더로 카메라가 표적을 관측한 뒤 지난 시간을 바꿔 보세요. 이 가상 카트는 80ms까지 명령을 유지합니다.</p>
     <div class="co-meter"><label for="co-time">관측 후 경과 시간</label><output for="co-time" id="co-ms">60 ms</output></div>
     <div class="co-slider"><input id="co-time" type="range" min="0" max="160" step="10" value="60"><div><span>0</span><b>80 ms 기한</b><span>160 ms</span></div></div>
     <div id="co-verdict" aria-live="polite"></div>
    </div>
  </section>
  <div class="co-band"><section class="co-wrap co-block" id="audience">
   <div class="co-kicker">수강 대상</div><h2>어디서 시작하면 될까요?</h2>
   <div class="co-columns">
   <div>${ico('cpu')}<h3>회로와 코드를 연결하고 싶은 분</h3><p>C로 함수를 짤 수 있지만 레지스터에 넣은 값이 핀의 신호로 바뀌는 과정이 낯설다면, 센서 값 하나부터 따라가세요.</p><a href="#01-01/theory">01단원 · 임베디드 기초</a></div>
   <div>${ico('terminal')}<h3>리눅스 장치를 다루는 개발자</h3><p>보드가 부팅되지 않거나 앱에서 센서가 보이지 않을 때, 부팅 로그와 장치 트리로 원인을 좁히는 법을 익혀 보세요.</p><a href="#06-01/theory">06단원 · SoC 부트 체인</a></div>
   <div>${ico('scan-line')}<h3>로봇에 AI를 적용하는 분</h3><p>시뮬레이션에서는 잘 맞던 모델이 실시간 제어에서 흔들린다면, 지연과 좌표계, 구동 한계를 차례로 점검하세요.</p><a href="#12-01/theory">12단원 · 로봇 제어공학</a></div>
   </div>
   <div class="co-before"><b>선수 지식</b><span>C와 Python에서 변수, 반복문, 함수를 쓸 수 있으면 시작할 수 있습니다. 제어와 로봇공학에서는 삼각함수, 벡터, 미분의 기초를 사용합니다.</span></div>
  </section></div>
  <section class="co-wrap co-block" id="outcomes">
   <div class="co-kicker">학습 목표</div><h2>수료할 때 풀 수 있는 문제</h2>
   <div class="co-goals">
   <div><b>센서의 숫자를 실제 단위로 복원합니다.</b><p>온도 기록기의 두 바이트에서 부호와 오류 비트를 분리하고 경계값을 포함한 검사 코드를 작성합니다.</p></div>
   <div><b>장치가 응답하지 않는 구간을 찾습니다.</b><p>부트로더와 커널 로그를 비교하고 장치 트리, 드라이버, 앱 중 어디서 동작이 끊겼는지 설명합니다.</p></div>
   <div><b>모터가 흔들리는 원인을 구분합니다.</b><p>관측 지연과 제어 이득을 하나씩 바꿔 목표를 얼마나 지나쳤는지, 오차가 언제 줄었는지 측정합니다.</p></div>
   <div><b>학습한 정책을 같은 조건에서 평가합니다.</b><p>기준 제어기와 AI 정책에 똑같은 입력을 주고, 추론 시간과 추종 오차, 관측 누락을 함께 비교합니다.</p></div>
   </div></section>
  <section class="co-wrap co-block" id="syllabus">
   <div class="co-kicker">커리큘럼</div><div class="co-line"><h2>여섯 분야로 이어지는 18개 단원</h2><button id="co-expand" aria-expanded="false">모두 펼치기</button></div>
   <p>분야를 펼쳐 144개 수업 중 원하는 주제로 바로 이동하세요. 단원마다 이론과 실습, 퀴즈로 구성된 수업 8개와 직접 코드를 완성하는 설계 과제가 있습니다.</p>
   <div class="co-list">${courseIndex()}</div>
  </section>
  <div class="co-band"><section class="co-wrap co-block" id="projects">
   <div class="co-kicker">종합 프로젝트</div><h2>두 가상 장치로 설계를 검증합니다</h2>
   <div class="co-projects">
    <div><div class="co-project-art">${courseArt('tracker')}</div><h3>표적을 따라가는 카메라 회전대</h3><p>화면 속 픽셀 위치를 회전 명령으로 바꿔 보세요. 표적의 속도를 높이고 일부 관측을 누락시켜 기준 제어기와 시연으로 배운 제어기의 오차를 비교합니다.</p>
      <a href="#18-01/lab" data-co-task="field">${ico('terminal')} 회전대 통합 실습 열기</a></div>
    <div><div class="co-project-art">${courseArt('cart')}</div><h3>회전 반경을 유지하는 두 바퀴 카트</h3><p>전진과 회전 명령을 좌우 바퀴 속도로 바꿔 보세요. 바퀴의 속도 제한과 통신 중단이 이동 경로에 주는 영향을 직접 작성한 함수로 시험합니다.</p>
      <a href="#18-08/lab" data-co-task="design">${ico('file-code')} 카트 설계 과제 열기</a></div>
   </div></section></div>
  <section class="co-wrap co-block" id="start">
   <div class="co-kicker">학습 안내</div><h2>시작하기 전에</h2>
   <div class="co-faq">
    <details><summary>실제 로봇이나 개발 보드가 필요한가요?</summary><p>기본 수업 144개와 설계 과제 18개, 가상 프로젝트 2개는 브라우저에서 실행할 수 있습니다. 실습을 처음 열 때 Python 실행 파일을 불러옵니다. 단원별 확장 실습에는 QEMU, ROS 2, 리눅스 환경이나 개발 보드가 필요할 수 있습니다.</p></details>
    <details><summary>어떤 순서로 공부하면 되나요?</summary><p>이론 탭에서 결과를 예상하고 실습 탭에서 코드를 실행하세요. 조건을 하나씩 바꿔 결과를 비교한 뒤 퀴즈에서 근거를 설명합니다. 단원을 마치면 설계 과제의 미완성 함수를 구현해 여섯 가지 시험을 통과해 보세요.</p></details>
    <details><summary>다른 컴퓨터에서 이어서 볼 수 있나요?</summary><p>계정 없이 사용할 수 있으며 진도와 메모, 수정한 코드는 해당 주소를 연 브라우저에 저장됩니다. 컴퓨터나 사이트 주소를 바꾸기 전 학습 기록에서 JSON 파일을 내보낸 뒤, 새 브라우저에서 불러오세요.</p></details>
   </div>
   <div class="co-end"><a class="co-start" href="${jump}">${ico('play')}${label}</a><a href="#course">맨 위로</a></div>
  </section></main>`
}
function courseArt(kind){
 const content=kind==='tracker'?`<path d="M45 106 Q130 -8 250 49 T467 60" stroke="#8b9fc6" stroke-width="2" stroke-dasharray="6 6"/>
 <path d="M45 125 Q141 15 254 67 T468 76" stroke="#7364ef" stroke-width="4"/>
 <path d="M308 46h-14v14M342 46h14v14M308 107h-14V93M342 107h14V93" stroke="#1f3988" stroke-width="3"/>
 <circle cx="325" cy="76" r="8" fill="#0f9587"/><path d="M325 76v18" stroke="#0f9587" stroke-dasharray="3 3"/><circle cx="325" cy="94" r="5" fill="#7364ef"/>`:
 `<path d="M111 143 A149 125 0 0 1 408 143" stroke="#9aaad2" stroke-width="2" stroke-dasharray="6 6"/>
 <path d="M111 143 A149 125 0 0 1 344 40" stroke="#0f9587" stroke-width="5"/><path d="M111 143 Q160 2 416 84" stroke="#7364ef" stroke-width="3" stroke-dasharray="7 6"/>
 <g transform="translate(344 40) rotate(32)"><rect x="-23" y="-18" width="46" height="36" rx="7" fill="#fff" stroke="#344174" stroke-width="2"/><rect x="-11" y="-24" width="22" height="10" rx="3" fill="#344174"/><rect x="-11" y="14" width="22" height="10" rx="3" fill="#344174"/><circle r="7" fill="#7364ef"/></g>`;
 return `<svg viewBox="0 0 510 152" fill="none" aria-hidden="true">${content}</svg>`
}
function courseDelay(){
 const t=+$('#co-time').value,ready=t<=80;
 $('#co-ms').textContent=t+' ms';
 const el=$('#co-verdict');el.classList.toggle('expired',!ready);
 el.innerHTML=`<b>${ready?'명령 유지':'정지 명령'}</b><span>${t===80?'기한과 같아 아직 유효합니다.':ready?'기한까지 '+(80-t)+'ms 남았습니다.':'기한을 '+(t-80)+'ms 넘겼습니다.'}</span>`
}
function toggleCourse(on){
 $('#reader').hidden=on;$('#side').hidden=on;$('#course').hidden=!on;
 $('.skip').href=on?'#co-main':'#page';
}
function showCourse(anchor='course',push=false){
 if(modal.open)modal.close();stopRun();menu(false);
 if(push&&location.hash!=='#course')history.pushState(null,'','#course');
 if($('#course').hidden||!$('#co-main')){
  $('#course').innerHTML=courseIntro();
  $('#co-time').oninput=courseDelay;courseDelay();
  const parts=$$('.co-unit'),button=$('#co-expand');
  const reflect=()=>{const open=parts.every(el=>el.open);button.textContent=open?'모두 접기':'모두 펼치기';button.setAttribute('aria-expanded',String(open))};
  parts.forEach(el=>el.ontoggle=reflect);
  button.onclick=()=>{const open=!parts.every(el=>el.open);parts.forEach(el=>el.open=open);reflect()};
 }
 toggleCourse(true);
 document.title='피지컬 AI 임베디드 0 → 100 · 과정 소개';
 if(anchor==='course')window.scrollTo(0,0);else document.getElementById(anchor)?.scrollIntoView({block:'start'});
}
function openBookURL(){
 const dest=location.hash.slice(1);
 if(dest==='page'||dest==='co-main')return;
 if(!dest||courseHashes.includes(dest))showCourse(dest||'course');
 else navigate(dest,true);
}
