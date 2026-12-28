// An introduction with real links into the same reader. Lesson IDs stay stable across releases.
const pathways=[
 [1,3,'컴퓨터 구조와 펌웨어','컴퓨터가 데이터를 표현하는 방식부터 프로세서가 펌웨어를 실행하는 과정까지 배웁니다.','03-02','프로그램의 메모리 배치'],
 [4,5,'주변장치와 실시간 운영체제','센서와 구동기를 연결하고, 여러 작업이 정해진 시간 안에 끝나도록 실행 순서를 설계합니다.','05-02','작업 주기와 마감 시각'],
 [6,9,'SoC 부팅과 임베디드 리눅스','SoC의 초기화 과정부터 리눅스 부팅, 디바이스 트리와 드라이버를 통한 장치 제어까지 추적합니다.','09-03','장치 초기화와 의존 관계'],
 [10,12,'실시간 통신과 피드백 제어','여러 장치가 데이터를 주고받는 시간을 측정하고, 목표와 실제 상태의 차이를 줄이는 제어기를 설계합니다.','12-04','피드백과 비례 제어'],
 [13,15,'로봇공학과 시뮬레이션','좌표와 운동을 수식으로 표현하고, ROS 2로 연결한 로봇 구성 요소의 동작을 가상 환경에서 검증합니다.','13-03','관절 각도와 로봇의 위치'],
 [16,18,'로봇 AI와 시스템 통합','데이터로 행동을 학습하고, 기기의 연산 능력과 메모리 한도 안에서 AI와 제어기를 함께 평가합니다.','17-08','모델 변환 전후의 출력 검증']
];
const courseHashes=['course','intro','audience','outcomes','syllabus','start'];
function courseIndex(){
 return pathways.map(([start,end,name,lead,lab,sample],i)=>{
  const links=keys.filter(k=>k>=start&&k<=end).map(k=>`<div class="co-chapter">
    <div><a href="#${slug(k,1)}/theory"><b>${pad(k)}</b> ${esc(BOOK[k].title)}</a><span>${BOOK[k].lessons.length}개 수업</span></div>
    <div class="co-lessons">${BOOK[k].lessons.map((l,j)=>`<a href="#${slug(k,j+1)}/theory"><small>${pad(j+1)}</small>${esc(l.title)}${state.done[slug(k,j+1)]?ico('check'):''}</a>`).join('')}</div>
    <a class="co-artifact" href="#${slug(k,1)}/seminar">${ico('book-open')}<span>심화 이론 · ${esc(BOOK[k].seminar.title)}</span>${ico('arrow-right')}</a><br>
    <a class="co-artifact" href="#${slug(k,BOOK[k].lessons.length)}/portfolio">${ico('file-code')}<span>응용 과제 · ${esc(BOOK[k].evidence.artifact)}</span>${ico('arrow-right')}</a></div>`).join('');
  return `<details class="co-unit"><summary><span class="co-range">${pad(start)}–${pad(end)}단원</span><span class="co-subject"><b>${i+1}단계 · ${name}</b><span>${lead}</span></span>${ico('chevron-down')}</summary>
   <div class="co-contents"><a class="co-example" href="#${lab}/lab">${ico('terminal')}<span>실습 미리보기</span>${sample}</a>${syllabusRoute(i)}${links}</div></details>`
 }).join('')
}
function courseIntro(){
 const recent=all.find(o=>state.last.split('/')[0]===o.id);
 const returning=!!recent&&(state.visited||state.last!=='01-01/theory'||Object.keys(state.done).length>0);
 const jump=returning?'#'+recent.id+'/'+(modes.includes(state.last.split('/')[1])?state.last.split('/')[1]:'theory'):'#01-01/theory';
 const label=returning?'이어서 학습하기':'첫 수업 시작하기';
 return `${courseBar()}
  <main id="co-main" tabindex="-1">
  <div class="co-hero"><div class="co-wrap co-stage">
   <img class="co-cover" src="__COURSE_IMAGE__" width="1536" height="1024" alt="카메라, 회로 기판, 구동 바퀴가 연결된 교육용 로봇의 구성 예시" fetchpriority="high">
   <div class="co-text">
   <div class="co-label">${ico('book-open')} 인터랙티브 교과서 <span></span> 임베디드 풀스택</div>
   <h1>피지컬 AI 임베디드<br><em>0 to 100</em></h1>
   <p>컴퓨터 구조와 운영체제부터 로봇 제어와 AI까지.<br class="co-wide"> 기초 원리를 배우고 직접 만들어 보며, 원하는 장치와 서비스에 응용합니다.</p>
   <div class="co-facts"><span>${ico('layers')}${keys.length}개 단원 · ${total}개 수업</span><span>${ico('terminal')}브라우저 실습</span><span>${ico('box')}6단계 종합설계</span></div>
   <div class="co-actions"><a class="co-start" href="${jump}">${ico('play')}${label}</a><a class="co-outline" href="#syllabus">교과과정 보기</a><a class="co-outline" href="#practice">실습편 열기</a></div>
   ${returning?`<div class="co-last">최근 수업　${recent.id}　${esc(recent.l.title)}　<a href="#01-01/theory">처음부터 보기</a></div>`:''}
   </div></div></div>
  <section class="co-wrap co-split co-block" id="intro">
    <div><div class="co-kicker">과정 소개</div>
    <h2>피지컬 AI의 작동 원리</h2>
    <p>피지컬 AI는 학습한 모델을 활용해 주변 환경을 인식하고 목표에 맞는 행동을 선택합니다. 제어기는 그 결정을 실제 움직임으로 바꾸고, 센서는 결과를 다시 측정합니다.</p>
    <p>기기에 내장된 컴퓨터와 이를 구동하는 소프트웨어를 임베디드 시스템이라고 합니다. 센서를 읽는 코드에서 시작해 로봇의 움직임을 제어하고, 시연을 보고 행동을 배우는 시스템까지 직접 구현합니다.</p>
    <div class="hb-links">${handLink('audience','수강 대상')}${handLink('outcomes','학습 목표')}</div></div>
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
   <div class="co-kicker">수강 대상</div><h2>전자·컴퓨터공학 학부생과 개발자를 위한 과정</h2>
   <div class="co-columns">
   <div>${ico('cpu')}<h3>전자공학 전공자</h3><p>회로와 신호에 대한 지식을 바탕으로 프로세서가 명령을 실행하고 주변장치를 제어하는 과정을 익힙니다.</p><a href="#01-01/theory">01단원 · 컴퓨터와 하드웨어</a></div>
   <div>${ico('terminal')}<h3>컴퓨터공학 전공자</h3><p>자료구조와 운영체제에서 배운 원리를 펌웨어에 적용하고, 메모리와 실행 시간의 제약을 분석합니다.</p><a href="#03-01/theory">03단원 · 펌웨어 개발</a></div>
   <div>${ico('scan-line')}<h3>실무 경험이 있는 개발자</h3><p>기존 개발 경험을 SoC 초기 구동과 리눅스 드라이버, 실시간 제어와 엣지 AI로 확장합니다.</p><a href="#06-01/theory">06단원 · SoC 부트 체인</a></div>
   </div>
   <div class="co-before"><b>선수 지식</b><span>C와 Python의 변수, 반복문, 함수를 알면 수월합니다. 제어와 로봇공학에서는 삼각함수, 벡터, 미분의 기초를 사용합니다.</span></div>
   ${prepLessons()}
  </section></div>
  <section class="co-wrap co-block" id="outcomes">
   <div class="co-kicker">학습 목표</div><h2>원리를 이해하고 내 아이디어를 구현하기</h2>
   <p>센서와 프로세서가 작동하는 원리부터 기기에 운영체제를 올리고 AI를 연결하는 과정까지 차례로 경험합니다. 배운 기술을 조합해 자신이 만들고 싶은 제품이나 업무에 필요한 기능을 구현하는 것이 목표입니다.</p>
   <div class="co-goals">
   <div><b>하드웨어를 코드로 다룹니다.</b><p>센서 신호를 읽고 데이터를 저장하거나, 타이머를 이용해 원하는 주기로 장치를 움직입니다.</p></div>
   <div><b>기기에 운영체제를 올립니다.</b><p>MCU에 Zephyr를 적용하고 ARM64 리눅스 커널을 빌드합니다. 보드에 맞춰 주변장치와 드라이버를 설정합니다.</p></div>
   <div><b>로봇의 움직임을 설계합니다.</b><p>목표 위치를 관절의 움직임으로 바꾸고, ROS 2로 여러 프로그램을 연결해 가상 장치를 제어합니다.</p></div>
   <div><b>AI로 동작을 학습시킵니다.</b><p>시연을 수집하고 모델을 학습합니다. 학습한 동작을 장치에 적용하고 새로운 환경에 맞게 조정합니다.</p></div>
   </div></section>
  <section class="co-wrap co-block" id="syllabus">
   <div class="co-kicker">교과과정</div><div class="co-line"><h2>6단계로 배우는 18개 단원</h2><button id="co-expand" aria-expanded="false">모두 펼치기</button></div>
   <p>단원마다 수업 8개와 설계 과제 1개가 있습니다. 각 단계를 펼쳐 수업과 응용 과제를 확인하세요.</p>
   <div class="co-list">${courseIndex()}</div>
  </section>
  <div class="co-band"><section class="co-wrap co-block" id="co-final">
   <div class="co-kicker">종합 프로젝트</div><h2>임베디드 로봇 시스템 종합설계</h2>
   <p>제어기 하나에서 출발해 두 관절이 함께 움직이는 로봇 팔을 설계합니다. 앞에서 만든 펌웨어와 리눅스 이미지를 이어 쓰며, 직접 설계한 동작을 AI에 학습시킵니다.</p>
   <div class="hb-links">${handLink('projects','종합설계 전체 과정과 로봇 팔 보기')}${handLink('materials','실습 준비물')}</div>
   ${designList()}
  </section></div>
  <section class="co-wrap co-block" id="start">
   <div class="co-kicker">학습 안내</div><h2>시작하기 전에</h2>
   <div class="co-faq">
    <details><summary>실제 로봇이나 개발 보드가 필요한가요?</summary><p>기본 수업의 Python 실습과 설계 과제는 브라우저에서 실행됩니다. 운영체제를 빌드하고 통합할 때는 리눅스 환경과 QEMU를 사용합니다. 실물 MCU는 선택 사항입니다. <a href="#materials">준비물과 설치 안내</a>에서 실습별 환경을 확인하세요.</p></details>
    <details><summary>포트폴리오에는 어떤 내용을 남기나요?</summary><p>각 단원의 실습 탭에서 설계 과제를 풀고 포트폴리오를 엽니다. 담당한 구현, 실행 환경, 비교 조건과 측정값, 실패 원인과 개선 근거를 기록하세요. 단원별로 저장하거나 학습 기록에서 작성한 내용을 한 파일로 받을 수 있습니다. 예제에서 가져온 코드와 직접 바꾼 코드를 구분하고, 실제 보드에서 확인한 범위를 명시하세요.</p></details>
    <details><summary>SoC 개발은 어디까지 다루나요?</summary><p>프로세서 구조와 메모리, 초기 구동 펌웨어, 부트로더, 리눅스 이식과 드라이버를 중심으로 SoC의 시스템 소프트웨어를 배웁니다. RTL 설계와 반도체 물리 설계는 범위에 포함하지 않습니다.</p></details>
    <details><summary>어떤 순서로 공부하면 되나요?</summary><p>이론 탭에서 결과를 예상하고 실습 탭에서 코드를 실행하세요. 조건을 하나씩 바꿔 결과를 비교한 뒤 퀴즈에서 근거를 설명합니다. 단원을 마치면 설계 과제의 미완성 함수를 구현해 여섯 가지 시험을 통과해 보세요.</p></details>
    <details><summary>다른 컴퓨터에서 이어서 볼 수 있나요?</summary><p>계정 없이 사용할 수 있으며 진도와 메모, 수정한 코드는 해당 주소를 연 브라우저에 저장됩니다. 컴퓨터나 사이트 주소를 바꾸기 전 학습 기록에서 JSON 파일을 내보낸 뒤, 새 브라우저에서 불러오세요.</p></details>
   </div>
   <div class="co-end"><a class="co-start" href="${jump}">${ico('play')}${label}</a><a href="#course">맨 위로</a></div>
  </section></main>`
}
function toggleCourse(on){
 $('#reader').hidden=on;$('#side').hidden=on;$('#course').hidden=!on;
 $('.skip').href=on?'#co-main':'#page';
}
function showCourse(anchor='course',push=false){
 if(modal.open)modal.close();stopRun();menu(false);
 if(push&&location.hash!=='#course')history.pushState(null,'','#course');
 if($('#course').hidden||!$('#co-main')||$('#course').dataset.view!=='course'){
  $('#course').dataset.view='course';
  $('#course').innerHTML=courseIntro();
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
 if(Object.hasOwn(sections,dest))showWorkbook(dest);
 else if(!dest||courseHashes.includes(dest))showCourse(dest||'course');
 else navigate(dest,true);
}
