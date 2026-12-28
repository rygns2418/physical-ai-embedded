// An introduction with real links into the same reader. Lesson IDs stay stable across releases.
const pathways=[
 [1,3,'컴퓨터 구조와 펌웨어','센서가 보내는 숫자를 메모리에 담고, 전원을 켜면 프로세서가 직접 실행할 C 프로그램을 만듭니다.','03-02','프로그램의 메모리 배치'],
 [4,5,'주변장치와 실시간 운영체제','같은 NUCLEO에서 USART2와 타이머를 직접 다룹니다. Zephyr 보드 정의를 작성하고 앞서 만든 위치 제어 코드를 이식합니다.','05-02','작업 주기와 마감 시각'],
 [6,9,'SoC 부팅과 임베디드 리눅스','제어 명령을 계산할 상위 컴퓨터를 준비합니다. PC의 QEMU ARM64에서 TF-A와 U-Boot를 거쳐 직접 빌드한 리눅스 커널과 드라이버를 실행합니다.','09-03','장치 초기화와 의존 관계'],
 [10,12,'실시간 통신과 피드백 제어','리눅스와 MCU 사이에 명령과 측정값을 주고받는 통로를 만듭니다. 방금 측정한 위치를 이용해 다음 명령을 계산합니다.','12-04','피드백과 비례 제어'],
 [13,15,'로봇공학과 시뮬레이션','한 관절의 제어기를 여러 축에 적용합니다. 로봇의 이동 경로를 설계하고 ROS 2와 시뮬레이션으로 관측과 동작을 기록합니다.','13-03','관절 각도와 로봇의 위치'],
 [16,18,'로봇 AI와 시스템 통합','앞서 기록한 관측과 명령으로 동작을 학습시킵니다. 모델을 임베디드 리눅스에서 실행하고 기존 제어기에 명령을 보냅니다.','17-03','임베디드 장치용 모델의 양자화']
];
const courseHashes=['course','intro','audience','outcomes','start'];
function courseIntro(){
 return `${courseBar('course')}
  <main id="co-main" tabindex="-1">
  <div class="co-hero"><div class="co-wrap co-stage">
   <img class="co-cover" src="__COURSE_IMAGE__" width="1536" height="1024" alt="카메라, 회로 기판, 구동 바퀴가 연결된 교육용 로봇의 구성 예시" fetchpriority="high">
   <div class="co-text">
   <div class="co-label">${ico('book-open')} 인터랙티브 교과서 <span></span> 임베디드 풀스택</div>
   <h1>피지컬 AI 임베디드<br><em>0 to 100</em></h1>
   <p>C로 센서를 읽고 장치를 제어하는 기초부터, 운영체제를 이식하고 로봇의 동작을 학습시켜 기기에서 실행하는 과정까지 배웁니다.</p>
   <div class="co-facts"><span>18개 단원</span><span>144개 수업과 개념 실험</span><span>로봇 시스템 설계 프로젝트</span></div>
   <div class="co-actions"><a class="co-start" href="#syllabus">${ico('book-open')}이론 수업</a><a class="co-outline" href="#practice">${ico('cpu')}설계 프로젝트</a></div>
   </div></div></div>
  <section class="co-wrap co-split co-block" id="intro">
    <div><div class="co-kicker">과정 소개</div>
    <h2>임베디드 기초부터<br>피지컬 AI까지</h2>
    <p>센서가 보내는 신호는 어떻게 로봇의 동작이 될까요? 프로세서가 값을 읽어 메모리에 저장하면 운영체제는 그 값을 처리할 시간을 배정합니다. 제어기는 목표와 현재 상태를 비교해 다음 동작을 결정합니다. 이 과정을 기록한 데이터로 새로운 동작을 학습시킬 수 있습니다.</p>
    <p>이론 수업에서는 신호의 값과 처리 조건을 직접 바꿔 가며 각 원리를 익힙니다. 모든 수업과 실험은 웹에서 진행합니다. 보드나 프로그램 설치가 필요 없습니다.</p>
    <p>설계 프로젝트에서는 STM32 보드와 임베디드 리눅스를 연결해 2축 로봇 팔 모형을 제어합니다. 직접 만든 제어기가 어떤 상황에서 어떤 명령을 내렸는지 기록한 뒤, 이 데이터로 다음 동작을 예측하는 모델을 학습시킵니다.</p>
    <div class="hb-links">${handLink('projects','프로젝트 결과물 미리 보기')}</div></div>
    <nav class="co-thread" aria-label="분야별 첫 수업">
    ${pathways.map(([first,,title],i)=>`<a href="#${slug(first,1)}/theory"><span>${pad(i+1)}</span><div><b>${esc(title)}</b><small>${['센서 값의 표현부터 프로세서의 첫 명령까지','입출력 신호와 작업 주기의 관계','장치가 부팅되고 드라이버가 연결되는 과정','측정값에 맞춰 다음 명령을 계산하는 방법','관절의 움직임과 작업 공간의 좌표','시연을 학습한 모델을 기기에서 실행하는 방법'][i]}</small></div>${ico('arrow-right')}</a>`).join('')}
    </nav>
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
   <div class="co-kicker">학습 목표</div><h2>배운 기술로 원하는 장치 설계하기</h2>
   <p>제품의 목적에 맞게 소프트웨어가 맡을 일을 나누고, 각 부분을 연결하는 방법을 익힙니다. 센서 모듈과 자동화 장비, 이동 로봇, 로봇 팔에 같은 원리를 응용할 수 있습니다.</p>
   <div class="co-goals">
   <div><b>하드웨어를 코드로 다룹니다.</b><p>센서 신호를 읽고 데이터를 저장하거나, 타이머를 이용해 원하는 주기로 장치를 움직입니다.</p></div>
   <div><b>기기에 운영체제를 올립니다.</b><p>실물 NUCLEO에 Zephyr를 올리고 가상 ARM64에서 리눅스를 부팅합니다. 보드에 맞춰 주변장치와 드라이버를 설정합니다.</p></div>
   <div><b>로봇의 움직임을 설계합니다.</b><p>목표 위치를 관절의 움직임으로 바꾸고, ROS 2로 여러 프로그램을 연결해 가상 장치를 제어합니다.</p></div>
   <div><b>AI로 동작을 학습시킵니다.</b><p>시연을 수집하고 모델을 학습합니다. 학습한 동작을 장치에 적용하고 새로운 환경에 맞게 조정합니다.</p></div>
   </div></section>
  <div class="co-band"><section class="co-wrap co-block" id="start">
   <div class="co-kicker">학습 안내</div><h2>시작하기 전에</h2>
   <div class="co-faq">
    <details><summary>이론 수업은 어떻게 진행되나요?</summary><p>개념을 읽고, 바로 옆의 개념 실험에서 조건을 바꿔 결과를 확인한 뒤 퀴즈를 풉니다. 예를 들어 <a href="#05-02/lab">실시간 운영체제 수업</a>에서는 작업 시간이 늘어날 때 마감 시각을 지킬 수 있는지 살펴봅니다. 코드를 직접 바꾸고 싶다면 같은 화면에서 Python 예제를 열 수 있습니다.</p></details>
    <details><summary>설계 프로젝트는 언제 시작하면 되나요?</summary><p>이론과 프로젝트는 각각 원하는 때에 시작할 수 있습니다. 두 과정을 병행하면 같은 번호의 단원과 프로젝트 실습이 이어집니다. 05단원에서 작업의 실행 순서를 배운 뒤, 프로젝트의 05번 실습에서는 04번 실습에 사용한 STM32 보드에 Zephyr를 이식합니다. <a href="#materials">프로젝트 준비물 보기</a></p></details>
    <details><summary>어떤 결과물이 남나요?</summary><p>직접 작성한 MCU 펌웨어, ARM64 리눅스 부팅 이미지, 로봇 제어기와 학습 모델을 하나로 연결합니다. 각 프로젝트 실습에서 구현한 내용과 측정 결과를 적으면 학습 기록에서 포트폴리오로 받을 수 있습니다.</p></details>
    <details><summary>다른 컴퓨터에서 이어 볼 수 있나요?</summary><p>이론 수업과 설계 프로젝트는 진도와 읽던 위치를 따로 저장합니다. 컴퓨터나 사이트 주소가 바뀌면 기존 브라우저의 학습 기록에서 파일을 내보낸 뒤 새 브라우저에서 불러오세요.</p></details>
   </div>
   <div class="co-end"><a class="co-start" href="#syllabus">이론 수업 보기 ${ico('arrow-right')}</a><a href="#course">맨 위로</a></div>
  </section></div></main>`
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
 }
 toggleCourse(true);
 document.title='피지컬 AI 임베디드 0 to 100 · 과정 소개';
 if(anchor==='course')window.scrollTo(0,0);else document.getElementById(anchor)?.scrollIntoView({block:'start'});
}
function openBookURL(){
 const dest=location.hash.slice(1);
 if(dest==='page'||dest==='co-main')return;
 if(dest==='integration/inspect'){
  showWorkbook('integration');
  const editor=$('.ds-custom');
  editor.open=true;$('#ds-inspect').click();
  editor.scrollIntoView({block:'start'});
 }
 else if(Object.hasOwn(sections,dest))showWorkbook(dest);
 else if(!dest||courseHashes.includes(dest))showCourse(dest||'course');
 else navigate(dest,true);
}
