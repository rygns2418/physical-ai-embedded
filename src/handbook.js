// Shared navigation for the overview, independent workbooks and the source archive.
const sections={
 syllabus:['교과과정','이론 수업','프로세서가 센서 값을 읽는 순간부터 AI가 다음 동작을 정하기까지, 한 시스템을 이루는 기술을 여섯 단계로 나누어 배웁니다. 각 수업의 개념 실험과 퀴즈는 장비나 별도 설치 없이 브라우저에서 진행합니다.'],
 practice:['프로젝트','설계 프로젝트','Cortex-M 펌웨어 설계부터 Zephyr RTOS 포팅, ARM64 리눅스 구축, 로봇 제어와 AI 모델 배포까지 한 시스템에서 경험합니다. 공통 설계 대상은 2축 로봇 팔입니다. PC와 STM32 개발 보드 한 장을 사용하며, 모터와 관절의 움직임은 보드에서 C 코드로 계산합니다.'],
 plan:['실습 순서표','단원별 준비 사항과 결과물','각 단원에서 무엇을 가져와 어떤 기능을 만들고, 그 결과를 어디서 다시 사용하는지 정리했습니다.'],
 virtual:['장비가 없을 때','STM32 보드 없이 실습하는 방법','PC에서 QEMU라는 프로그램으로 제어용 칩과 리눅스 컴퓨터를 각각 재현합니다. 가상 제어 보드(LM3S6965)는 STM32와 핀 배치가 달라서 보드 설정과 펌웨어를 따로 준비합니다. 각도를 계산하는 C 코드와 통신 규칙은 공통으로 씁니다.'],
 materials:['실습 준비','준비물과 장비 목록','실물로 준비할 장비는 개발 PC와 STM32 칩이 달린 NUCLEO-F103RB 보드 한 장, 두 장치를 연결할 USB 데이터 케이블입니다. 관절의 움직임은 코드로 계산하고 리눅스를 실행할 두 번째 컴퓨터는 PC 안에 가상으로 만듭니다.'],
 projects:['설계 프로젝트','임베디드 로봇 시스템 설계 프로젝트','펌웨어에서 로봇 모방 학습까지 이어지는 6단계 설계 과정입니다.'],
 integration:['설계 프로젝트 · 최종 결과 비교','로봇 팔의 이동 경로와 도착 오차 비교','같은 목표를 주고 두 번 움직입니다. 한 번은 두 마디의 길이와 각도로 명령을 계산하고, 한 번은 학습한 모델이 명령을 예측합니다. 팔 끝이 경로를 얼마나 잘 따라갔는지와 목적지에 얼마나 가깝게 멈췄는지를 나눠 봅니다.'],
 ...Object.fromEntries(stages.map(([key,title,lead],i)=>[key,['설계 프로젝트　/　'+(i+1)+'단계',title,lead]])),
 'mcu-lab':['설계 프로젝트 2단계 · 설치와 실행','Zephyr 개발 환경과 STM32 보드 포팅','NUCLEO-F103RB의 핀과 클록을 정의하고, 베어메탈로 실행했던 관절 제어 코드를 같은 보드에서 Zephyr로 옮깁니다.'],
 'linux-lab':['설계 프로젝트 3단계 · 설치와 실행','ARM64 리눅스 커널과 장치 드라이버','커널에 드라이버를 포함하고, 장치 트리와 초기 파일시스템을 구성해 U-Boot에서 부팅합니다.'],
 'policy-lab':['06단계 · 응용 예제 (선택)','단일 관절의 모방 학습과 ROS 2','한 축에서 시연 데이터와 목표 위치 사이의 관계를 익힙니다. ROS 2 토픽으로 상태와 명령을 기록합니다.'],
 capstone:['04단계 · 응용 예제 (선택)','단일 관절의 제어 시스템 통합','리눅스와 MCU 사이에서 관절 명령이 전달되는 과정을 한 축으로 관찰합니다. 비교용으로 제공한 단일 관절 모델을 사용합니다.'],
 advanced:['06단계 · 심화 이론','다관절 로봇과 ACT·VLA','로봇 학습 문제를 여러 관절, 영상, 언어 지시가 있는 환경으로 확장할 때 필요한 데이터와 구조를 살펴봅니다.'],
 bringup:['03단계 · 응용 예제 (선택)','보드 구성과 디바이스 트리','리눅스와 MCU의 설정이 기기마다 다른 동작 범위에 어떻게 반영되는지 비교합니다.'],
 realtime:['04단계 · 응용 예제 (선택)','통신 지연과 제어기의 상태 전이','주기적인 명령이 지연되거나 중복될 때 제어기의 위치 갱신과 명령 유효 시간을 분석합니다.'],
 robot:['05단계 · 응용 예제 (선택)','회전 관절의 좌표 변환','한 관절의 회전각으로 센서의 위치를 계산하고 링크 길이와 위치 오차의 관계를 살펴봅니다.'],
 learning:['06단계 · 응용 예제 (선택)','학습 계수의 정수 표현','한 개의 계수를 쓰는 모델에서 비트 수가 명령 오차에 미치는 영향을 비교합니다.']
};
function courseBar(page='practice'){
 return `<div class="co-bar"><div class="co-wrap co-nav">
   <a href="#course" class="co-logo"><span class="logo">${ico('cpu')}</span>피지컬 AI 임베디드</a>
   <nav aria-label="과정 둘러보기">${[['course','과정 소개'],['syllabus','이론 수업'],['practice','설계 프로젝트']].map(([key,label])=>`<a href="#${key}"${page===key?' aria-current="page"':''}>${label}</a>`).join('')}</nav>
   <button data-do="settings" class="co-settings">${ico('notebook-pen')}학습 기록</button></div></div>`
}
const zipButton=()=>`<button class="hb-zip" data-do="platform">${ico('download')}완성 코드 ZIP</button>`;
const handLink=(dest,name)=>`<a class="hand-link" href="#${dest}">${esc(name)} ${ico('arrow-right')}</a>`;
function platformMap(){
 return `<section class="hb-rig" aria-label="실습 환경과 역할">
 <div><small>실습 01–05 · 관절 움직임</small><h3>STM32 개발 보드</h3><p>처음에는 PC에서 각도 계산을 시험합니다. 이후 보드가 USB로 목표 각도를 받아 1 ms마다 두 관절의 각도를 계산합니다. 모터를 구입할 필요는 없습니다.</p></div>
 <div><small>실습 06–09 · 명령 처리</small><h3>PC 안의 리눅스 컴퓨터</h3><p>QEMU는 다른 컴퓨터를 소프트웨어로 재현합니다. 가상 ARM64 컴퓨터에서 리눅스를 부팅하고, 허용 범위를 넘는 명령을 조정하는 프로그램을 실행합니다.</p></div>
 <div><small>실습 10–18 · 제어와 학습</small><h3>개발 PC</h3><p>가상 컴퓨터와 실물 보드 사이에서 명령과 응답을 전달합니다. PC에서 제어 기록을 모아 모델을 학습시킨 뒤 가상 컴퓨터로 옮겨 실행합니다.</p></div>
 </section>`
}
const supplyRows=[
 ['개발 PC','1대','프로젝트 코드를 작성하고 실행할 컴퓨터','web'],
 ['Ubuntu 24.04 또는 WSL2','한 가지 환경','리눅스 커널을 빌드할 작업 환경입니다. 소스와 결과 파일은 리눅스 홈 폴더에 둡니다.','vm'],
 ['QEMU ARM64와 크로스 컴파일러','1세트','PC에서 다른 프로세서용 프로그램을 만들고 가상 컴퓨터로 실행합니다.','vm'],
 ['Zephyr 4.2.0과 Linux 6.12 소스','각 1벌','보드 설정과 PREEMPT_RT 커널을 빌드할 전용 폴더','vm'],
 ['NUCLEO-F103RB (MB1136)','1개','ST-LINK/V2-1이 붙은 개발 보드','board'],
 ['USB Mini-B 데이터 케이블','1개','PC 쪽 포트와 맞는 데이터 전송 케이블','board'],
 ['OpenOCD와 pySerial','각 1개','STM32에 프로그램을 올리고 USB 케이블로 명령과 응답을 주고받습니다.','board'],
 ['ROS 2 Jazzy와 rosbag2','한 가지 환경','두 관절의 각도를 다른 프로그램에 전달하고, 메시지를 기록해 다시 재생합니다.','ros'],
 ['Python 3.10 이상','한 가지 환경','4~6단계 가상 로봇과 학습 예제는 표준 라이브러리 사용','python'],
 ['C 컴파일러 · Arm GNU Toolchain','각 1개','PC에서 C 코드를 시험하고 보드에서 실행할 펌웨어로 변환합니다.','vm'],
 ['TF-A 2.12.0과 U-Boot','각 1벌','가상 컴퓨터의 전원을 켰을 때 리눅스 커널이 실행되도록 준비합니다.','vm'],
 ['QEMU LM3S6965EVB','1대','보드가 없을 때만 사용하는 가상 MCU','alt']
];
function supplyList(){
 const track=state.materialTrack||'board',needs=['web',...(track==='web'?[]:['python']),...(track==='board'?['vm']:track==='vm'?['alt']:[]),track,...(state.withRos?['ros']:[])];
 const rows=supplyRows.map((r,i)=>[...r,i]).filter(r=>needs.includes(r[3]));
 return `<div class="hb-bom"><div class="hb-switch">${[['board','실물 MCU'],['vm','가상 MCU'],['python','PC 모형']].map(([k,n])=>`<button data-track="${k}" aria-pressed="${track===k}">${n}</button>`).join('')}</div>
 ${track==='vm'?'<p class="track-desc">가상 MCU에서는 LM3S6965를 사용합니다. <a href="#virtual">가상 MCU 설정 보기</a></p>':track==='python'?'<p class="track-desc">4~6단계에서 로봇과 학습 모형만 실행할 때 필요한 항목입니다.</p>':''}
 <div class="hb-options">${track!=='web'?`<label><input type="checkbox" id="with-ros" ${state.withRos?'checked':''}> ROS 2 연동 포함</label>`:'<b>추가 장비 없이 시작</b>'}<span id="supply-count" aria-live="polite">${rows.filter(r=>state.supplies[r[4]]).length} / ${rows.length} 준비</span></div>
 ${rows.map(([name,qty,note,_,i])=>`<label class="hb-supply"><input type="checkbox" data-supply="${i}" ${state.supplies[i]?'checked':''}><span><b>${name}</b><small>${note}</small></span><strong>${qty}</strong></label>`).join('')}
 <div class="hb-options"><span>체크한 항목은 이 브라우저에 저장됩니다.</span><button data-do="supplyFile">${ico('download')}목록 저장 (CSV)</button></div></div>`
}
function saveSupplies(){
 const rows=$$('[data-supply]').map(inp=>[inp.checked?'준비':'미확인',...supplyRows[inp.dataset.supply].slice(0,3)]);
 saveFile('lab-materials.csv','\ufeff'+[['상태','준비물','수량','용도'],...rows].map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
function traceExplorer(){
 const lines=PLATFORM.trace.map((rows,i)=>`<polyline points="${rows.slice(1).map((r,j)=>[36+j*8.7,100-r[2]*0.12].join(',')).join(' ')}" stroke="${i?'#098978':'#5947db'}" stroke-width="3" stroke-linejoin="round" fill="none"/>`).join('');
 return `<div class="hb-trace"><div class="co-kicker">QEMU 실행 기록 · 64개 응답</div><h2>장치 설정이 바뀌면 어디서 멈출까?</h2>
 <p>같은 정책에 디바이스 트리의 제한값만 다르게 적용했습니다. 슬라이더로 응답 순번을 옮겨 두 실행의 관절 위치를 비교하세요.</p>
 <svg viewBox="0 0 600 212" role="img" aria-label="상한 800과 400에 따른 관절 위치, 단위 밀리라디안"><path d="M36 28H588M36 100H588M36 172H588" stroke="#ccd3e5"/><g fill="#4d5c7a" font-size="13"><text x="2" y="31">600</text><text x="13" y="103">0</text><text x="0" y="175">−600</text></g>${lines}<line id="trace-guide" y1="8" y2="192" x1="305.7" x2="305.7" stroke="#273754" stroke-dasharray="4 3"/></svg>
 <label for="trace-input">응답 순번 <output id="trace-n">33</output></label><input aria-label="응답 순번" type="range" id="trace-input" min="2" max="65" value="33">
 <div class="hb-results" id="trace-results" aria-live="polite"></div><p>두 색은 실제 QEMU 기록입니다. 가로축은 응답 순서이며 각 실행의 시각은 서로 다릅니다. 물리 모터의 응답은 포함하지 않습니다.</p></div>`
}
function updateTrace(){
 const n=+$('#trace-input').value;
 $('#trace-n').value=n;$('#trace-guide').setAttribute('x1',36+(n-2)*8.7);$('#trace-guide').setAttribute('x2',36+(n-2)*8.7);
 $('#trace-results').innerHTML=PLATFORM.trace.map((a,i)=>{const [seq,goal,pos,ms]=a[n-1];return `<div><b>상한 ${i?400:800} mrad</b><strong>${pos} mrad</strong><small>채택 목표 ${goal} · MCU ${ms} ms</small></div>`}).join('')
}
function workbook(name){
 if(name==='syllabus'||name==='practice')return catalogPage(name);
 if(name==='projects')return projectHome();
 const [eyebrow,title,lead]=sections[name],page=PLATFORM.pages[name],stage=stageIndex(name);
 const parent=stages.find(s=>s[5].includes(name))||(name==='advanced'?stages[5]:null);
 const menu=page?`<details class="hand-toc"><summary>이 페이지의 목차</summary>${page.toc.map((t,i)=>`<button data-block="${i+1}">${esc(t)}</button>`).join('')}</details>`:'';
 return courseBar()+`<main tabindex="-1" id="co-main" class="hand-main">
 <div class="co-wrap guide-head"><a href="#practice">${ico('arrow-left')}설계 프로젝트</a>
 <div class="co-kicker">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(keepMeasureTogether(lead))}</p>
 ${stage>=0?`<button class="guide-jump" data-jump-workshop>직접 구현할 부분 보기 ${ico('arrow-right')}</button>`:name==='integration'?`<button class="guide-jump" data-open-trajectory>내 경로 설계 ${ico('arrow-right')}</button>`:''}</div>
 <div class="co-wrap hand-body ${page?'hand-narrow':''}">
 ${stage>=0?stagePrelude(stage):''}
 ${parent?`<div class="hb-links hb-rel">${handLink(parent[0],'설계 프로젝트 · '+parent[1])}</div>`:''}
 ${Object.hasOwn(benches,name)?renderBench(name):''}
 ${name==='integration'?armPlayer():''}
 ${name==='materials'?'<section id="supply-box">'+supplyList()+'</section>'+platformMap():''}
 ${name==='capstone'?traceExplorer():''}
 ${menu}${page?'<article class="hand-doc">'+page.html+'</article>':''}
 ${stage>=0?workshop(stage)+stageAfter(stage):''}
 <div class="hb-links hb-end">${parent?handLink(parent[0],'단계 안내로 돌아가기'):''}${name==='materials'?handLink('plan','실습별 준비 사항과 결과물'):''}${handLink('practice','설계 프로젝트 목차')}</div>
 </div></main>`
}
function showWorkbook(name){
 if(modal.open)modal.close();stopRun();menu(false);toggleCourse(true);
 const root=$('#course');root.innerHTML=workbook(name);root.dataset.view=name;
 if(name==='syllabus')bindCatalog();
 if($('.ds-player',root))bindArm();
 if(Object.hasOwn(benches,name))bindExperiment(name);
 if(name==='capstone'){$('#trace-input').oninput=updateTrace;updateTrace()}
 document.title=sections[name][1]+' · 피지컬 AI 임베디드';window.scrollTo(0,0)
}
function handControl(b){
 const d=b.dataset;
 if(d.track){state.materialTrack=d.track;if(d.track==='web')state.withRos=false;persist();$('#supply-box').innerHTML=supplyList();$('[data-track="'+d.track+'"]').focus({preventScroll:true})}
 if(d.block)$('#lesson-block-'+Number(d.block))?.focus();
 if('jumpWorkshop' in d){const task=$('.ds-task');task.focus({preventScroll:true});task.scrollIntoView({block:'start'})}
 if('openTrajectory' in d){const edit=$('.ds-custom');edit.open=true;$('summary',edit).focus({preventScroll:true});edit.scrollIntoView({block:'start'})}
 if('handCopy' in d)copyText(b.nextElementSibling.textContent)
}
function seminar(){
 const s=chapter.seminar;
 const trace=part===3?'가상 분석 기록 · 16비트 보정값 0x1122, 0x3344, 0x5566\n단계                     .calib의 내용\n목적 파일                22 11 44 33 66 55\n미참조 섹션 제거 후      없음\nKEEP 적용 후             22 11 44 33 66 55':s.trace;
 const read=part===3?'16비트 원소 세 개는 6바이트를 차지합니다. 작은 바이트를 먼저 놓으므로 0x1122가 22 11로 보입니다. 링크 지도에서 .calib라는 이름을 찾았다면 제거된 입력 목록에 있는지 최종 출력 섹션에 있는지도 구별해야 합니다.':s.read;
 return `<section class="panel stack seminar"><div class="over">${pad(part)}단원 · 심화 이론</div><h1>${esc(s.title)}</h1><p class="paragraph">${rich(s.setup)}</p>
 ${s.sections.map(([t,b],i)=>`<div class="section"><h2><span class="badge">${pad(i+1)}</span>${esc(t)}</h2><p>${rich(b)}</p></div>`).join('')}</section>
 <section class="panel stack seminar"><h2>근거 읽기</h2>${snippet('분석 자료',trace)}<p class="paragraph">${rich(read)}</p></section>
 ${experimentPanel(true)}
 <section class="panel stack seminar"><h2>더 생각해 보기</h2><p>질문을 읽고 가정과 근거를 먼저 설명해 본 뒤 답을 펼치세요.</p>${s.dialog.map(([q,a])=>`<details><summary>${esc(q)}</summary><p class="paragraph">${rich(a)}</p></details>`).join('')}
 <h3>참고 강의와 원문</h3>${s.sources.map(([title,url,why])=>`<div class="reading">${anchor([title,url])}<p>${esc(why)}</p></div>`).join('')}
 <div class="optionrow"><button class="primary" data-go="${id}/theory">수업으로 돌아가기</button></div></section>`
}
