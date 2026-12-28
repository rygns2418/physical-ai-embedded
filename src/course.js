// An introduction with real links into the same reader. Lesson IDs stay stable across releases.
const pathways=[
 [1,3,'컴퓨터 구조와 펌웨어','센서에서 읽은 두 바이트를 온도 하나로 바꾸는 데도 숫자를 표현하고 저장하는 규칙이 필요합니다. C 코드가 어떤 명령어로 바뀌는지, 전원을 켜면 프로세서가 그 코드를 어디서 찾는지 살펴봅니다.','03-02','프로그램의 메모리 배치'],
 [4,5,'주변장치와 실시간 운영체제','버튼 입력을 기다리는 동안에도 모터에는 일정한 간격으로 신호를 보내야 합니다. 타이머와 인터럽트가 프로그램에 일을 알리는 방법부터 여러 작업이 겹쳤을 때 실행 순서를 정하는 원리까지 배웁니다.','05-02','작업 주기와 마감 시각'],
 [6,9,'임베디드 리눅스의 부팅과 장치 제어','같은 리눅스 커널을 여러 기기에서 쓰려면 기기마다 다른 회로 구성을 알려 줘야 합니다. 전원을 켠 순간부터 커널이 장치 정보를 읽고 알맞은 드라이버를 연결해 프로그램에 기능을 제공하기까지 따라갑니다.','09-03','장치 초기화와 의존 관계'],
 [10,12,'실시간 통신과 피드백 제어','센서가 각도를 읽은 뒤 명령이 전달될 때까지도 관절은 움직입니다. 작업 대기 시간과 통신 시간을 나눠 계산하고, 오래된 각도로 명령을 정하면 왜 목표를 지나치거나 진동할 수 있는지 실험합니다.','12-04','피드백과 비례 제어'],
 [13,15,'로봇의 움직임과 시뮬레이션','카메라가 본 위치와 로봇이 움직일 위치는 기준점이 다릅니다. 같은 점을 여러 좌표계로 표현하고, ROS 2로 위치와 시각을 전달한 뒤 모의실험에서 움직임과 접촉을 재현합니다.','13-03','관절 각도와 로봇의 위치'],
 [16,18,'로봇 AI의 학습과 기기 탑재','시연을 보고 배운 모델은 자신의 지난 명령으로 달라진 상태에서 다시 판단해야 합니다. 학습에 쓰지 않은 경로에서 성능을 살펴보고, 모델을 작게 바꿨을 때 계산 시간과 동작이 얼마나 달라지는지 비교합니다.','17-03','임베디드 장치용 모델의 양자화']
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
   <p>센서 신호를 읽는 C 코드에서 시작해, 로봇의 움직임을 제어하고 그 동작을 학습한 AI를 기기에서 실행하기까지 배웁니다.</p>
   <div class="co-facts"><span>18개 단원</span><span>144개 수업과 개념 실험</span><span>로봇 시스템 설계 프로젝트</span></div>
   <div class="co-actions"><a class="co-start" href="#syllabus">${ico('book-open')}이론 수업</a><a class="co-outline" href="#practice">${ico('cpu')}설계 프로젝트</a></div>
   </div></div></div>
  <section class="co-wrap co-split co-block" id="intro">
    <div><div class="co-kicker">과정 소개</div>
    <h2>임베디드 기초부터<br>피지컬 AI까지</h2>
    <p>센서가 보내는 숫자만으로는 로봇을 움직일 수 없습니다. 펌웨어는 그 숫자를 각도나 거리로 바꾸고, 운영체제는 여러 작업이 겹쳐도 필요한 때에 값을 읽도록 실행 순서를 정합니다. 제어기는 목표와 현재 상태의 차이를 바탕으로 다음 명령을 계산합니다.</p>
    <p>이론 수업에서는 같은 센서 값을 다른 단위로 해석해 보고, 명령을 늦게 보냈을 때 관절이 목표를 지나치는지 살펴봅니다. 모든 개념 실험은 보드나 별도 프로그램 없이 브라우저에서 진행합니다.</p>
    <p>설계 프로젝트에서는 관절의 움직임을 계산하는 STM32 보드와 명령을 처리하는 리눅스 컴퓨터를 연결합니다. 로봇 팔의 두 관절을 직접 설계한 규칙으로 제어한 뒤, 그때의 목표와 관절 각도, 명령을 모아 같은 일을 할 모델을 학습시킵니다.</p>
    <div class="hb-links">${handLink('projects','프로젝트 결과물 미리 보기')}</div></div>
    <nav class="co-thread" aria-label="분야별 첫 수업">
    ${pathways.map(([first,,title],i)=>`<a href="#${slug(first,1)}/theory"><span>${pad(i+1)}</span><div><b>${esc(title)}</b><small>${['센서 값의 표현부터 프로세서의 첫 명령까지','입출력 신호와 작업 주기의 관계','장치가 부팅되고 드라이버가 연결되는 과정','측정값에 맞춰 다음 명령을 계산하는 방법','관절의 움직임과 작업 공간의 좌표','시연을 학습한 모델을 기기에서 실행하는 방법'][i]}</small></div>${ico('arrow-right')}</a>`).join('')}
    </nav>
  </section>
  <div class="co-band"><section class="co-wrap co-block" id="audience">
   <div class="co-kicker">수강 대상</div><h2>전자·컴퓨터공학 학부생과 개발자를 위한 과정</h2>
   <div class="co-columns">
   <div>${ico('cpu')}<h3>전자공학 전공자</h3><p>회로와 신호에 대한 지식을 바탕으로 프로세서가 명령을 실행하고 주변장치를 제어하는 과정을 익힙니다.</p><a href="#01-01/theory">01단원 · 센서 값이 제어 명령이 되기까지</a></div>
   <div>${ico('terminal')}<h3>컴퓨터공학 전공자</h3><p>자료구조와 운영체제에서 배운 원리를 펌웨어에 적용하고, 메모리와 실행 시간의 제약을 분석합니다.</p><a href="#03-01/theory">03단원 · C 코드가 펌웨어가 되기까지</a></div>
   <div>${ico('scan-line')}<h3>실무 경험이 있는 개발자</h3><p>기기를 켠 뒤 리눅스가 장치를 인식하는 과정을 따라갑니다. 응용 프로그램에서 명령을 보낸 뒤 장치가 반응하기까지 어디서 시간이 걸리는지 추적합니다.</p><a href="#06-01/theory">06단원 · 전원을 켜고 운영체제가 시작되기까지</a></div>
   </div>
   <div class="co-before"><b>선수 지식</b><span>C와 Python의 변수, 반복문, 함수를 알면 수월합니다. 제어와 로봇공학에서는 삼각함수, 벡터, 미분의 기초를 사용합니다.</span></div>
   ${prepLessons()}
  </section></div>
  <section class="co-wrap co-block" id="outcomes">
   <div class="co-kicker">학습 목표</div><h2>배운 기술로 원하는 장치 설계하기</h2>
   <p>제품의 목적에 맞게 소프트웨어가 맡을 일을 나누고, 각 부분을 연결하는 방법을 익힙니다. 센서 모듈과 자동화 장비, 이동 로봇, 로봇 팔에 같은 원리를 응용할 수 있습니다.</p>
   <div class="co-goals">
   <div><b>센서의 숫자를 온도나 각도로 바꿉니다.</b><p>같은 온도에서도 센서마다 출력이 다를 수 있습니다. 온도를 아는 두 지점에서 값을 읽고, 그 사이의 숫자를 몇 도로 해석할지 계산하는 코드를 작성합니다.</p><a href="#04-07/lab">센서 값으로 온도 구하기 ${ico('arrow-right')}</a></div>
   <div><b>운영체제가 보드의 장치를 쓰도록 설정합니다.</b><p>STM32에서 통신 핀을 직접 설정한 뒤 실시간 운영체제 Zephyr에 같은 핀의 위치와 용도를 알려 줍니다. 리눅스에서는 드라이버가 장치 설정을 읽어 프로그램에 전달하는 과정을 구현합니다.</p><a href="#05-05/lab">Zephyr가 센서를 인식하는 조건 찾기 ${ico('arrow-right')}</a></div>
   <div><b>움직이는 관절을 원하는 위치에 멈춥니다.</b><p>로봇 팔의 길이와 목적지로 두 관절의 목표 각도를 구합니다. 관절이 이미 움직인 뒤에 이전 각도를 보고 명령을 내리면 목표를 지나칠 수 있습니다. 측정이 늦어져도 진동이 줄도록 제어 방식을 조정합니다.</p><a href="#12-06/lab">측정이 30&nbsp;ms 늦을 때의 움직임 보기 ${ico('arrow-right')}</a></div>
   <div><b>제어 동작을 배운 AI를 기기에서 실행합니다.</b><p>목표와 현재 위치를 입력으로, 제어기가 보낸 명령을 정답으로 삼아 모델을 학습시킵니다. 움직이는 표적을 두 방식으로 따라가며 속도에 따라 추적 오차가 얼마나 달라지는지 비교합니다.</p><a href="#18-05/lab">두 제어기로 움직이는 표적 따라가기 ${ico('arrow-right')}</a></div>
   </div></section>
  <div class="co-band"><section class="co-wrap co-block" id="start">
   <div class="co-kicker">학습 안내</div><h2>시작하기 전에</h2>
   <div class="co-faq">
    <details><summary>이론 수업은 어떻게 진행되나요?</summary><p>개념을 읽고, 바로 옆의 개념 실험에서 조건을 바꿔 결과를 확인한 뒤 퀴즈를 풉니다. 예를 들어 <a href="#05-02/lab">실시간 운영체제 수업</a>에서는 작업 시간이 늘어날 때 마감 시각을 지킬 수 있는지 살펴봅니다. 코드를 직접 바꾸고 싶다면 같은 화면에서 Python 예제를 열 수 있습니다.</p></details>
    <details><summary>설계 프로젝트는 언제 시작하면 되나요?</summary><p>이론과 프로젝트는 각각 원하는 때에 시작할 수 있습니다. 두 과정을 병행하면 같은 번호의 단원과 프로젝트 실습이 이어집니다. 예를 들어 05단원에서는 운영체제가 작업을 언제 실행할지 배웁니다. 실습 05에서는 실습 04에서 쓴 STM32 보드의 통신 핀과 타이머를 Zephyr에 맞게 설정하고, 같은 명령에 같은 응답이 오는지 비교합니다. <a href="#materials">프로젝트 준비물 보기</a></p></details>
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
