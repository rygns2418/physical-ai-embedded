// An introduction with real links into the same reader. Lesson IDs stay stable across releases.
const pathways=[
 [1,3,'컴퓨터 구조와 펌웨어','컴퓨터가 데이터를 표현하는 방식부터 프로세서가 펌웨어를 실행하는 과정까지 배웁니다.','03-02','프로그램의 메모리 배치'],
 [4,5,'주변장치와 실시간 운영체제','센서와 구동기를 연결하고, 여러 작업이 정해진 시간 안에 끝나도록 실행 순서를 설계합니다.','05-02','작업 주기와 마감 시각'],
 [6,9,'SoC 부팅과 임베디드 리눅스','SoC의 초기화 과정부터 리눅스 부팅, 디바이스 트리와 드라이버를 통한 장치 제어까지 추적합니다.','09-03','장치 초기화와 의존 관계'],
 [10,12,'실시간 통신과 피드백 제어','여러 장치가 데이터를 주고받는 시간을 측정하고, 목표와 실제 상태의 차이를 줄이는 제어기를 설계합니다.','12-04','피드백과 비례 제어'],
 [13,15,'로봇공학과 시뮬레이션','좌표와 운동을 수식으로 표현하고, ROS 2로 연결한 로봇 구성 요소의 동작을 가상 환경에서 검증합니다.','13-03','관절 각도와 로봇의 위치'],
 [16,18,'로봇 AI와 시스템 통합','데이터로 행동을 학습하고, 기기의 연산 능력과 메모리 한도 안에서 AI와 제어기를 함께 평가합니다.','17-08','모델 변환 전후의 출력 검증']
];
const courseHashes=['course','intro','audience','outcomes','syllabus','projects','start'];
function courseIndex(){
 return pathways.map(([start,end,name,lead,lab,sample],i)=>{
  const links=keys.filter(k=>k>=start&&k<=end).map(k=>`<div class="co-chapter">
    <div><a href="#${slug(k,1)}/theory"><b>${pad(k)}</b> ${esc(BOOK[k].title)}</a><span>${BOOK[k].lessons.length}개 수업</span></div>
    <div class="co-lessons">${BOOK[k].lessons.map((l,j)=>`<a href="#${slug(k,j+1)}/theory"><small>${pad(j+1)}</small>${esc(l.title)}${state.done[slug(k,j+1)]?ico('check'):''}</a>`).join('')}</div>
    <a class="co-artifact" href="#${slug(k,BOOK[k].lessons.length)}/portfolio">${ico('file-code')}<span>포트폴리오 · ${esc(BOOK[k].evidence.artifact)}</span>${ico('arrow-right')}</a></div>`).join('');
  return `<details class="co-unit"><summary><span class="co-range">${pad(start)}–${pad(end)}단원</span><span class="co-subject"><b>${i+1}단계 · ${name}</b><span>${lead}</span></span>${ico('chevron-down')}</summary>
   <div class="co-contents"><a class="co-example" href="#${lab}/lab">${ico('terminal')}<span>실습 미리보기</span>${sample}</a>${links}</div></details>`
 }).join('')
}
function courseIntro(){
 const recent=all.find(o=>state.last.split('/')[0]===o.id);
 const returning=!!recent&&(state.visited||state.last!=='01-01/theory'||Object.keys(state.done).length>0);
 const jump=returning?'#'+recent.id+'/'+(modes.includes(state.last.split('/')[1])?state.last.split('/')[1]:'theory'):'#01-01/theory';
 const label=returning?'이어서 학습하기':'첫 수업 시작하기';
 return `<div class="co-bar"><div class="co-wrap co-nav">
   <a href="#course" class="co-logo"><span class="logo">${ico('cpu')}</span>피지컬 AI 임베디드</a>
   <nav aria-label="과정 둘러보기"><a href="#intro">과정 소개</a><a href="#audience">수강 대상</a><a href="#outcomes">학습 목표</a><a href="#syllabus">교과과정</a><a href="#projects">프로젝트</a></nav>
   <button data-do="settings" class="co-settings">${ico('notebook-pen')}학습 기록</button>
  </div></div>
  <main id="co-main" tabindex="-1">
  <div class="co-hero"><div class="co-wrap co-stage">
   <img class="co-cover" src="__COURSE_IMAGE__" width="1536" height="1024" alt="카메라, 회로 기판, 구동 바퀴가 연결된 교육용 로봇의 구성 예시" fetchpriority="high">
   <div class="co-text">
   <div class="co-label">${ico('book-open')} 인터랙티브 교과서 <span></span> 임베디드 풀스택</div>
   <h1>피지컬 AI 임베디드<br><em>0 to 100</em></h1>
   <p>컴퓨터 구조와 펌웨어부터 로봇 제어와 AI까지.<br class="co-wide"> 기기 안에서 하드웨어와 소프트웨어가 함께 작동하는 원리를 배우고,<br class="co-wide"> 직접 구현한 코드와 측정 결과로 설계를 검증합니다.</p>
   <div class="co-facts"><span>${ico('layers')}${keys.length}개 단원 · ${total}개 수업</span><span>${ico('terminal')}브라우저 실습</span><span>${ico('box')}프로젝트 2개</span></div>
   <div class="co-actions"><a class="co-start" href="${jump}">${ico('play')}${label}</a><a class="co-outline" href="#syllabus">교과과정 보기</a></div>
   ${returning?`<div class="co-last">최근 수업　${recent.id}　${esc(recent.l.title)}　<a href="#01-01/theory">처음부터 보기</a></div>`:''}
   </div></div></div>
  <section class="co-wrap co-split co-block" id="intro">
    <div><div class="co-kicker">과정 소개</div>
    <h2>피지컬 AI의 작동 원리</h2>
    <p>피지컬 AI는 학습한 모델을 활용해 주변 환경을 인식하고 목표에 맞는 행동을 선택합니다. 제어기는 그 결정을 실제 움직임으로 바꾸고, 센서는 결과를 다시 측정합니다.</p>
    <p>기기에 내장된 컴퓨터와 이를 구동하는 소프트웨어를 임베디드 시스템이라고 합니다. 한정된 시간과 메모리 안에서 인식과 판단, 제어를 어떻게 구현하는지 배웁니다.</p></div>
    <div class="co-loop" role="group" aria-label="인식, 판단, 제어와 피드백">
     <div class="co-flow">
      <div>${ico('radar')}<b>인식</b><span>환경과 상태 파악</span></div>${ico('arrow-right')}
      <div>${ico('brain-circuit')}<b>판단</b><span>목표에 맞는 행동 선택</span></div>${ico('arrow-right')}
      <div>${ico('cog')}<b>제어</b><span>장치의 동작 조절</span></div>
     </div>
     <div class="co-return"><span>피드백</span></div>
     <p>동작 결과를 측정해 다음 행동에 반영합니다.</p>
    </div>
  </section>
  <div class="co-band"><section class="co-wrap co-block" id="audience">
   <div class="co-kicker">수강 대상</div><h2>전공과 실무 경험에 따른 학습 방향</h2>
   <div class="co-columns">
   <div>${ico('cpu')}<h3>전자공학 전공자</h3><p>회로와 신호에 대한 지식을 바탕으로 프로세서가 명령을 실행하고 주변장치를 제어하는 과정을 익힙니다.</p><a href="#01-01/theory">01단원 · 컴퓨터와 하드웨어</a></div>
   <div>${ico('terminal')}<h3>컴퓨터공학 전공자</h3><p>자료구조와 운영체제에서 배운 원리를 펌웨어에 적용하고, 메모리와 실행 시간의 제약을 분석합니다.</p><a href="#03-01/theory">03단원 · 펌웨어 개발</a></div>
   <div>${ico('scan-line')}<h3>직무 전환을 준비하는 개발자</h3><p>기존 개발 경험을 SoC 초기 구동과 리눅스 드라이버, 실시간 제어와 엣지 AI로 확장합니다.</p><a href="#06-01/theory">06단원 · SoC 부트 체인</a></div>
   </div>
   <div class="co-before"><b>선수 지식</b><span>C와 Python의 변수, 반복문, 함수를 알면 수월합니다. 제어와 로봇공학에서는 삼각함수, 벡터, 미분의 기초를 사용합니다.</span></div>
   ${prepLessons()}
  </section></div>
  <section class="co-wrap co-block" id="outcomes">
   <div class="co-kicker">학습 목표</div><h2>직무별 핵심 역량과 포트폴리오</h2>
   <p>전자·컴퓨터공학 학부생과 개발자가 펌웨어와 피지컬 AI 분야에 지원할 때, 직접 구현한 부분과 설계 근거를 코드와 실험 기록으로 설명하는 것이 목표입니다.</p>
   <div class="co-goals">
   <div><b>펌웨어와 실시간 운영체제</b><p>메모리 배치와 주변장치 제어를 설계하고, 입력이 몰릴 때 작업 주기와 데이터 손실이 어떻게 달라지는지 측정합니다.</p><a href="#05-08/portfolio">05단원 · 실시간 처리 실험 기록 ${ico('arrow-right')}</a></div>
   <div><b>SoC 초기 구동과 리눅스 드라이버</b><p>부트로더부터 커널과 드라이버까지 초기화 순서를 추적하고, 실패를 재현한 로그와 복구 절차를 남깁니다.</p><a href="#09-08/portfolio">09단원 · 드라이버 복구 시험 ${ico('arrow-right')}</a></div>
   <div><b>로봇 제어와 시뮬레이션</b><p>기구학과 동역학을 바탕으로 제어기를 설계하고, 통신 지연과 구동 한계에 따라 오차가 달라지는 이유를 설명합니다.</p><a href="#12-08/portfolio">12단원 · 제어기 비교 실험 ${ico('arrow-right')}</a></div>
   <div><b>엣지 AI와 시스템 통합</b><p>학습한 모델을 기기의 자원에 맞게 구성하고, 추론 시간과 메모리 사용량이 전체 시스템 성능에 미치는 영향을 검증합니다.</p><a href="#17-08/portfolio">17단원 · 추론 자원 분석 ${ico('arrow-right')}</a></div>
   </div></section>
  <section class="co-wrap co-block" id="syllabus">
   <div class="co-kicker">교과과정</div><div class="co-line"><h2>6단계로 배우는 18개 단원</h2><button id="co-expand" aria-expanded="false">모두 펼치기</button></div>
   <p>단원마다 수업 8개와 설계 과제 1개가 있습니다. 각 단계를 펼쳐 수업과 포트폴리오 과제를 확인하세요.</p>
   <div class="co-list">${courseIndex()}</div>
  </section>
  <div class="co-band"><section class="co-wrap co-block" id="projects">
   <div class="co-kicker">종합 프로젝트</div><h2>두 가지 장치에 적용하는 공통 원리</h2>
   <div class="co-projects">
    <div><div class="co-project-art">${courseArt('tracker')}</div><h3>시각 정보를 이용한 추종 제어</h3><p>카메라 회전대가 표적을 따라가도록 화면 속 위치를 회전 명령으로 바꿉니다. 표적의 속도를 높이고 일부 관측을 누락시켜 기준 제어기와 시연으로 배운 제어기의 오차를 비교합니다.</p>
      <a href="#18-01/lab" data-co-task="field">${ico('terminal')} 회전대 통합 실습 열기</a></div>
    <div><div class="co-project-art">${courseArt('cart')}</div><h3>두 바퀴 이동 로봇의 주행 제어</h3><p>전진과 회전 명령을 좌우 바퀴 속도로 바꿔 보세요. 바퀴의 속도 제한과 통신 중단이 이동 경로에 주는 영향을 직접 작성한 함수로 시험합니다.</p>
      <a href="#18-08/lab" data-co-task="design">${ico('file-code')} 카트 설계 과제 열기</a></div>
   </div>
   <div class="co-bridge"><div><h3>펌웨어에서 AI와 제어까지 연결하기</h3><p>카트의 센서 데이터를 C로 인코딩하고 Python에서 검증합니다. 시연 데이터로 학습한 모델의 출력을 바퀴 속도로 변환한 뒤 통신 오류와 지연에 따른 동작을 비교합니다.</p></div><a href="#18-08/pipeline">통합 시험 열기 ${ico('arrow-right')}</a></div>
   <details class="co-trial"><summary>카트 실습 미리보기 · 통신 지연과 명령의 유효 시간</summary>
    <div class="co-demo">
     <p>마지막 명령을 받은 뒤 경과한 시간을 바꿔 보세요. 이 가상 카트는 경과 시간이 80 ms를 넘으면 정지 명령을 내립니다.</p>
     <div class="co-meter"><label for="co-time">명령 수신 후 경과 시간</label><output for="co-time" id="co-ms">60 ms</output></div>
     <div class="co-slider"><input id="co-time" type="range" min="0" max="160" step="10" value="60"><div><span>0</span><b>80 ms 기한</b><span>160 ms</span></div></div>
     <div id="co-verdict" aria-live="polite"></div>
    </div>
   </details></section></div>
  <section class="co-wrap co-block" id="start">
   <div class="co-kicker">학습 안내</div><h2>시작하기 전에</h2>
   <div class="co-faq">
    <details><summary>실제 로봇이나 개발 보드가 필요한가요?</summary><p>기본 수업 144개와 설계 과제 18개, 가상 프로젝트 2개는 브라우저에서 실행할 수 있습니다. 실습을 처음 열 때 Python 실행 파일을 불러옵니다. 단원별 확장 실습에는 QEMU, ROS 2, 리눅스 환경이나 개발 보드가 필요할 수 있습니다.</p></details>
    <details><summary>포트폴리오에는 어떤 내용을 남기나요?</summary><p>각 단원의 실습 탭에서 설계 과제를 풀고 포트폴리오를 엽니다. 담당한 구현, 실행 환경, 비교 조건과 측정값, 실패 원인과 개선 근거를 기록하세요. 단원별로 저장하거나 학습 기록에서 작성한 내용을 한 파일로 받을 수 있습니다. 예제에서 가져온 코드와 직접 바꾼 코드를 구분하고, 실제 보드에서 확인한 범위를 명시하세요.</p></details>
    <details><summary>SoC 개발은 어디까지 다루나요?</summary><p>프로세서 구조와 메모리, 초기 구동 펌웨어, 부트로더, 리눅스 이식과 드라이버를 중심으로 SoC의 시스템 소프트웨어를 배웁니다. RTL 설계와 반도체 물리 설계는 범위에 포함하지 않습니다.</p></details>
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
 document.title='피지컬 AI 임베디드 0 to 100 · 과정 소개';
 if(anchor==='course')window.scrollTo(0,0);else document.getElementById(anchor)?.scrollIntoView({block:'start'});
}
function openBookURL(){
 const dest=location.hash.slice(1);
 if(dest==='page'||dest==='co-main')return;
 if(!dest||courseHashes.includes(dest))showCourse(dest||'course');
 else navigate(dest,true);
}
