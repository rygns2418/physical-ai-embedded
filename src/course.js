// An introduction with real links into the same reader. Lesson IDs stay stable across releases.
const pathways=[
 [1,3,'컴퓨터 구조와 펌웨어','센서가 보내는 숫자를 메모리에 담고, 전원을 켜면 프로세서가 직접 실행할 C 프로그램을 만듭니다.','03-02','프로그램의 메모리 배치'],
 [4,5,'주변장치와 실시간 운영체제','같은 NUCLEO에서 USART2와 타이머를 직접 다룹니다. Zephyr 보드 정의를 작성하고 앞서 만든 위치 제어 코드를 이식합니다.','05-02','작업 주기와 마감 시각'],
 [6,9,'SoC 부팅과 임베디드 리눅스','제어 명령을 계산할 상위 컴퓨터를 준비합니다. PC의 QEMU ARM64에서 TF-A와 U-Boot를 거쳐 직접 빌드한 리눅스 커널과 드라이버를 실행합니다.','09-03','장치 초기화와 의존 관계'],
 [10,12,'실시간 통신과 피드백 제어','리눅스와 MCU 사이에 명령과 측정값을 주고받는 통로를 만듭니다. 방금 측정한 위치를 이용해 다음 명령을 계산합니다.','12-04','피드백과 비례 제어'],
 [13,15,'로봇공학과 시뮬레이션','한 관절의 제어기를 여러 축에 적용합니다. 로봇의 이동 경로를 설계하고 ROS 2와 시뮬레이션으로 관측과 동작을 기록합니다.','13-03','관절 각도와 로봇의 위치'],
 [16,18,'로봇 AI와 시스템 통합','앞서 기록한 관측과 명령으로 동작을 학습시킵니다. 모델을 임베디드 리눅스에서 실행하고 기존 제어기에 명령을 보냅니다.','17-03','임베디드 장치용 모델의 양자화']
];
const courseHashes=['course','intro','audience','outcomes','syllabus','start'];
function courseIndex(){
 return pathways.map(([start,end,name,lead,lab,sample],i)=>{
  const links=keys.filter(k=>k>=start&&k<=end).map(k=>`<div class="co-chapter">
    <div><a href="#${slug(k,1)}/theory"><b>${pad(k)}</b> ${esc(BOOK[k].title)}</a><span>${BOOK[k].lessons.length}개 수업</span></div>
    <p class="co-handoff">${esc(BOOK[k].connection[1])}</p>
    <div class="co-lessons">${BOOK[k].lessons.map((l,j)=>`<a href="#${slug(k,j+1)}/theory"><small>${pad(j+1)}</small>${esc(l.title)}${state.done[slug(k,j+1)]?ico('check'):''}</a>`).join('')}</div>
    <a class="co-artifact" href="#${slug(k,1)}/field">${ico('cpu')}<span>단원 실습 · ${esc(BOOK[k].practical.name)}</span>${ico('arrow-right')}</a><br>
    <a class="co-artifact" href="#${slug(k,8)}/design">${ico('file-code')}<span>연습문제 · ${esc(DESIGN[k].title)}</span></a><br>
    <a class="co-artifact" href="#${slug(k,1)}/seminar">${ico('book-open')}<span>심화 이론 · ${esc(BOOK[k].seminar.title)}</span>${ico('arrow-right')}</a><br>
    <a class="co-artifact" href="#${slug(k,BOOK[k].lessons.length)}/portfolio">${ico('file-code')}<span>포트폴리오 · ${esc(BOOK[k].evidence.artifact)}</span>${ico('arrow-right')}</a></div>`).join('');
  return `<details class="co-unit"><summary><span class="co-range">${pad(start)}–${pad(end)}단원</span><span class="co-subject"><b>${i+1}단계 · ${name}</b><span>${lead}</span></span>${ico('chevron-down')}</summary>
   <div class="co-contents"><a class="co-example" href="#${lab}/lab">${ico('terminal')}<span>코드 예제</span>${sample}</a>${syllabusRoute(i)}${links}</div></details>`
 }).join('')
}
function courseIntro(){
 const recent=all.find(o=>state.last.split('/')[0]===o.id);
 const returning=!!recent&&(state.visited||state.last!=='01-01/theory'||Object.keys(state.done).length>0);
 const jump=returning?'#'+recent.id+'/'+([...modes,'field','optional','study','portfolio','design','pipeline'].includes(state.last.split('/')[1])?state.last.split('/')[1]:'theory'):'#01-01/theory';
 const recentMode=state.last.split('/')[1];
 const recentTitle=returning?readingTitle(recent.p,recent.l,recentMode):'';
 const label=returning?(fieldPages.includes(recentMode)?'실습 이어가기':'이어서 학습하기'):'첫 수업 시작하기';
 return `${courseBar()}
  <main id="co-main" tabindex="-1">
  <div class="co-hero"><div class="co-wrap co-stage">
   <img class="co-cover" src="__COURSE_IMAGE__" width="1536" height="1024" alt="카메라, 회로 기판, 구동 바퀴가 연결된 교육용 로봇의 구성 예시" fetchpriority="high">
   <div class="co-text">
   <div class="co-label">${ico('book-open')} 인터랙티브 교과서 <span></span> 임베디드 풀스택</div>
   <h1>피지컬 AI 임베디드<br><em>0 to 100</em></h1>
   <p>C로 하드웨어를 제어하는 기초부터 시작합니다.<br class="co-wide"> 직접 만든 제어기의 동작을 기록해 모델을 학습시키고, 그 모델을 기기에서 실행합니다.</p>
   <div class="co-facts"><span>${ico('layers')}${keys.length}개 단원 · ${total}개 수업</span><span>${ico('terminal')}코드 예제 144개</span><span>${ico('box')}6단계 종합설계</span></div>
   <div class="co-actions"><a class="co-start" href="${jump}">${ico('play')}${label}</a><a class="co-outline" href="#syllabus">교과과정 보기</a><a class="co-outline" href="#practice">단원 실습 보기</a></div>
   ${returning?`<div class="co-last">최근 학습　${fieldPages.includes(recentMode)?pad(recent.p)+'단원':recent.id}　${esc(recentTitle)}　<a href="#01-01/theory">처음부터 보기</a></div>`:''}
   </div></div></div>
  <section class="co-wrap co-split co-block" id="intro">
    <div><div class="co-kicker">과정 소개</div>
    <h2>임베디드 기초부터<br>피지컬 AI까지</h2>
    <p>컴퓨터 구조와 C부터 운영체제, 제어공학과 AI까지 배웁니다. 각 단계에서 만든 소프트웨어를 다음 단계에 이어 쓰면서 하나의 장치를 완성합니다.</p>
    <p>단원 실습에서는 관절이 두 개인 로봇 팔을 모형으로 다룹니다. MCU가 관절 위치를 갱신하면 리눅스에서 실행되는 제어기가 목표와 현재 위치를 비교해 다음 명령을 계산합니다. 목표, 명령을 내리기 직전의 위치, 실제 명령을 함께 기록하면 모델을 학습시킬 시연 데이터가 됩니다.</p>
    <p>마지막에는 학습한 모델을 리눅스에 올려 처음 만든 제어기에 명령을 보냅니다. 같은 구조를 활용해 원하는 장치와 자동화 기능을 설계하는 것이 이 과정의 목표입니다.</p>
    <div class="hb-links">${handLink('plan','실습 순서표')}${handLink('integration','완성한 시스템 살펴보기')}</div></div>
    <nav class="co-thread" aria-label="실습 단계별 학습 내용">
    ${stages.map(([key,title],i)=>`<a href="#${key}"><span>${pad(i+1)}</span><div><b>${['컴퓨터 구조와 C','MCU와 Zephyr RTOS','임베디드 리눅스','통신과 피드백 제어','로봇공학과 ROS 2','모방 학습과 엣지 AI'][i]}</b><small>${['관절 위치를 계산하는 펌웨어 작성','같은 NUCLEO에 제어 펌웨어 이식','QEMU ARM64에서 커널과 드라이버 구동','두 컴퓨터를 연결해 관절 위치 조절','여러 관절을 제어하고 동작 기록','기록한 동작을 학습하고 기기에서 실행'][i]}</small></div>${ico('arrow-right')}</a>`).join('')}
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
  <section class="co-wrap co-block" id="syllabus">
   <div class="co-kicker">교과과정</div><div class="co-line"><h2>6단계로 배우는 18개 단원</h2><button id="co-expand" aria-expanded="false">모두 펼치기</button></div>
   <p>수업은 한 단원에 여덟 개입니다. 각 단계를 펼치면 수업 목록과 그 단원에서 만들 결과물을 볼 수 있습니다.</p>
   <ol class="co-learning">
    <li><a href="#01-01/lab">${ico('terminal')}코드 예제</a><b>수업마다 · 브라우저</b><p>이론을 읽고 Python 코드를 실행합니다. 조건을 바꿔 보고 퀴즈로 확인합니다.</p></li>
    <li><a href="#practice">${ico('cpu')}단원 실습</a><b>8개 수업을 마친 뒤 · 개발 PC</b><p>앞 단원에서 만든 파일을 이어 씁니다. 03단원부터는 같은 NUCLEO 보드를 사용합니다.</p></li>
    <li><a href="#projects">${ico('layers')}종합설계</a><b>18개 단원 실습을 묶은 6단계</b><p>단원별 결과를 연결해 하나의 로봇 시스템을 완성합니다. 단계별 설치와 실행 방법도 여기에서 봅니다.</p></li>
   </ol>
   <p class="co-elective">연습문제는 한 단원에 하나씩 있습니다. 브라우저에서 함수를 직접 구현하고 여섯 가지 조건으로 검사할 수 있습니다.</p>
   <div class="co-list">${courseIndex()}</div>
  </section>
  <div class="co-band"><section class="co-wrap co-block" id="co-final">
   <div class="co-kicker">종합설계</div><h2>임베디드 로봇 시스템 종합설계</h2>
   <p>18개 단원 실습이 모여 하나의 로봇 팔 제어 시스템이 됩니다. 앞에서 만든 펌웨어와 리눅스 이미지를 이어 쓰며, 직접 설계한 동작을 AI에 학습시킵니다.</p>
   <div class="hb-links">${handLink('projects','종합설계 단계별 안내')}${handLink('plan','실습 순서표')}${handLink('materials','실습 준비물')}</div>
   ${designList()}
  </section></div>
  <section class="co-wrap co-block" id="start">
   <div class="co-kicker">학습 안내</div><h2>시작하기 전에</h2>
   <div class="co-faq">
    <details><summary>코드 예제와 단원 실습은 어떻게 다른가요?</summary><p>예를 들어 05단원의 <a href="#05-02/lab">코드 예제</a>에서는 Python으로 작업이 끝났을 때 마감 시각까지 얼마나 남았는지 계산합니다. 여덟 수업을 마치고 <a href="#05-01/field">05단원 실습</a>에서는 04단원에서 쓴 NUCLEO에 Zephyr를 이식합니다. <a href="#05-01/study">결과 해설</a>에서 빌드한 파일의 핀 설정과 실행 결과를 대조할 수 있습니다.</p></details>
    <details><summary>단원 실습을 끝내고 종합설계를 따로 해야 하나요?</summary><p>단원 실습 전체가 하나의 종합설계입니다. <a href="#practice">단원 실습</a>에서는 이번 단원에서 할 일을, <a href="#projects">종합설계</a>에서는 그 작업을 포함한 단계 전체의 설치와 실행 순서를 확인하세요. 같은 파일을 한 번만 작성하면 됩니다.</p></details>
    <details><summary>실제 로봇이나 개발 보드가 필요한가요?</summary><p>코드 예제와 연습문제는 브라우저에서 실행합니다. 단원 실습은 03단원부터 NUCLEO-F103RB 한 장과 USB 데이터 케이블을 씁니다. 06단원부터는 PC의 QEMU ARM64가 상위 컴퓨터 역할을 합니다. 관절 움직임은 코드로 계산하므로 모터는 필요 없습니다. 보드가 없으면 <a href="#virtual">가상 MCU 안내</a>으로 시작할 수 있습니다. <a href="#materials">준비물과 설치 안내</a>에서 단원별 환경을 확인하세요.</p></details>
    <details><summary>포트폴리오에는 어떤 내용을 남기나요?</summary><p>코드 예제 또는 단원 실습 화면에서 포트폴리오를 엽니다. 담당한 구현, 실행 환경, 비교 조건과 측정값, 실패 원인과 개선 근거를 기록하세요. 단원별로 저장하거나 학습 기록에서 작성한 내용을 한 파일로 받을 수 있습니다. 예제에서 가져온 코드와 직접 바꾼 코드를 구분하고, 실제 보드에서 확인한 범위를 명시하세요.</p></details>
    <details><summary>SoC 개발은 어디까지 다루나요?</summary><p>프로세서 구조와 메모리, 초기 구동 펌웨어, 부트로더, 리눅스 이식과 드라이버를 중심으로 SoC의 시스템 소프트웨어를 배웁니다. RTL 설계와 반도체 물리 설계는 범위에 포함하지 않습니다.</p></details>
    <details><summary>어떤 순서로 공부하면 되나요?</summary><p>이론을 읽고 코드 예제를 실행한 뒤 퀴즈를 풉니다. 한 단원의 여덟 수업을 마치면 단원 실습에 들어가세요. 사용한 파일은 다음 단원에서 그대로 이어 씁니다. 수업과 단원 실습의 완료 여부는 각각 기록할 수 있습니다.</p></details>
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
