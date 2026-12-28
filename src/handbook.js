// Shared navigation for the overview, independent workbooks and the source archive.
const sections={
 practice:['단원 실습','18개 단원으로 완성하는 로봇 제어 시스템','수업 여덟 개를 마칠 때마다 개발 PC에서 단원 실습을 한 번 진행합니다. 같은 폴더에서 펌웨어부터 리눅스, 로봇 제어와 AI까지 이어 가면 하나의 종합설계가 완성됩니다.'],
 plan:['실습 순서표','단원별 준비 사항과 결과물','각 단원에서 무엇을 가져와 어떤 기능을 만들고, 그 결과를 어디서 다시 사용하는지 정리했습니다.'],
 virtual:['장비가 없을 때','실물 MCU를 대신하는 가상 환경','PC에서 LM3S6965를 실행해 공통 제어 코드와 통신을 실습합니다. 상위 컴퓨터는 본 과정과 같은 QEMU ARM64를 사용합니다.'],
 materials:['실습 준비','준비물과 장비 목록','기본 구성은 NUCLEO-F103RB 한 장과 개발 PC입니다. 상위 컴퓨터는 PC에서 QEMU로 구동합니다. 별도의 리눅스 보드와 모터는 필요하지 않습니다.'],
 projects:['종합설계','임베디드 로봇 시스템 종합설계','펌웨어에서 로봇 모방 학습까지 이어지는 6단계 설계 과정입니다.'],
 integration:['종합설계 · 최종 결과 비교','2축 로봇 팔의 좌표 제어와 모방 학습','실물 MCU 한 장과 QEMU ARM64 리눅스를 연결합니다. 직접 작성한 제어 규칙과 시연으로 학습한 모델로 같은 작업을 수행합니다.'],
 ...Object.fromEntries(stages.map(([key,title,lead],i)=>[key,['종합설계　/　'+(i+1)+'단계',title,lead]])),
 'mcu-lab':['종합설계 2단계 · 설치와 실행','Zephyr 개발 환경과 보드 이식','NUCLEO-F103RB의 핀과 클록을 정의하고, 베어메탈로 실행했던 관절 제어 코드를 같은 보드에서 Zephyr로 옮깁니다.'],
 'linux-lab':['종합설계 3단계 · 설치와 실행','ARM64 리눅스 커널과 장치 드라이버','커널에 드라이버를 포함하고, 장치 트리와 초기 파일시스템을 구성해 U-Boot에서 부팅합니다.'],
 'policy-lab':['06단계 · 응용 예제 (선택)','단일 관절의 모방 학습과 ROS 2','한 축에서 시연 데이터와 목표 위치 사이의 관계를 익힙니다. ROS 2 토픽으로 상태와 명령을 기록합니다.'],
 capstone:['04단계 · 응용 예제 (선택)','단일 관절의 제어 시스템 통합','리눅스와 MCU 사이에서 관절 명령이 전달되는 과정을 한 축으로 관찰합니다. 비교용으로 제공한 단일 관절 모델을 사용합니다.'],
 advanced:['06단계 · 심화 이론','다관절 로봇과 ACT·VLA','로봇 학습 문제를 여러 관절, 영상, 언어 지시가 있는 환경으로 확장할 때 필요한 데이터와 구조를 살펴봅니다.'],
 bringup:['03단계 · 응용 예제 (선택)','보드 구성과 디바이스 트리','리눅스와 MCU의 설정이 기기마다 다른 동작 범위에 어떻게 반영되는지 비교합니다.'],
 realtime:['04단계 · 응용 예제 (선택)','통신 지연과 제어기의 상태 전이','주기적인 명령이 지연되거나 중복될 때 제어기의 위치 갱신과 명령 유효 시간을 분석합니다.'],
 robot:['05단계 · 응용 예제 (선택)','회전 관절의 좌표 변환','한 관절의 회전각으로 센서의 위치를 계산하고 링크 길이와 위치 오차의 관계를 살펴봅니다.'],
 learning:['06단계 · 응용 예제 (선택)','학습 계수의 정수 표현','한 개의 계수를 쓰는 모델에서 비트 수가 명령 오차에 미치는 영향을 비교합니다.']
};
function courseBar(){
 return `<div class="co-bar"><div class="co-wrap co-nav">
   <a href="#course" class="co-logo"><span class="logo">${ico('cpu')}</span>피지컬 AI 임베디드</a>
   <nav aria-label="과정 둘러보기"><a href="#intro">과정 소개</a><a href="#syllabus">교과과정</a><a href="#practice">단원 실습</a><a href="#materials">준비물</a><a href="#projects">종합설계</a></nav>
   <button data-do="settings" class="co-settings">${ico('notebook-pen')}학습 기록</button></div></div>`
}
const zipButton=()=>`<button class="hb-zip" data-do="platform">${ico('download')}완성 코드 ZIP</button>`;
const handLink=(dest,name)=>`<a class="hand-link" href="#${dest}">${esc(name)} ${ico('arrow-right')}</a>`;
function platformMap(){
 return `<section class="hb-rig" aria-label="실습 환경과 역할">
 <div><small>03–05단원 · 실물 MCU</small><h3>NUCLEO-F103RB</h3><p>제어 코드를 C로 작성하고 같은 기판에 Zephyr를 올립니다. 1 ms마다 두 관절의 위치를 갱신합니다.</p></div>
 <div><small>06–09단원 · 가상 AP</small><h3>QEMU ARM64</h3><p>개발 PC에서 TF-A와 U-Boot로 리눅스를 부팅합니다. 드라이버에서 동작 범위를 읽습니다.</p></div>
 <div><small>10–18단원 · 연결과 응용</small><h3>제어와 로봇 학습</h3><p>두 장치를 USB 직렬 통신으로 연결합니다. 시연을 기록하고 학습한 모델을 AP에 탑재합니다.</p></div>
 </section>`
}
function practiceIndex(){
 const todo=keys.find(k=>!state.practiceDone[k]),n=completedLabs();
 return `<section class="hb-banner ds-practice unit-start"><div>
 <div class="co-kicker">단원 실습 · ${n} / ${keys.length} 완료</div>
 <h2>${todo?pad(todo)+'단원 · '+esc(BOOK[todo].practical.name):'18개 단원 실습을 모두 마쳤습니다'}</h2>
 <p>${todo?esc(BOOK[todo].practical.environment):'같은 경로에서 두 제어 방식의 결과를 비교하세요.'}</p>
 </div><a class="co-start" href="#${todo?unitLink(todo):'integration'}">${todo?(n?'실습 이어가기':'01단원 실습 시작'):'최종 결과 비교'}</a></section>
 <details class="unit-download"><summary>${ico('download')}프로젝트 파일 받기</summary>
 <p>직접 작성할 때는 <b>시작 코드 ZIP</b>을 풀고 <code>student/platform</code>에서 작업합니다. 이 폴더를 18단원까지 계속 사용하세요. 완성된 프로그램을 먼저 실행하려면 <b>완성 코드 ZIP</b>의 <code>platform</code>을 이용하세요.</p>
 <div class="hb-links">${starterButton()} ${zipButton()}</div></details>
 <div class="hb-units-head"><h2>단원 실습 목차</h2>${handLink('projects','종합설계 단계별 안내')}</div>
 <p>단원 제목을 누르면 준비할 것과 실행할 명령이 열립니다. 실행을 마치면 <b>결과 해설</b>에서 코드와 출력값을 대조하세요. 단계별 안내는 아래 실습을 여섯 묶음으로 나누어 설치부터 실행까지 설명합니다.</p>
 ${pathways.map(([a,b,name],i)=>`<section class="hb-unit">
 <div class="hb-stage"><h3>${i+1}단계 · ${name}</h3>${handLink(stages[i][0],(i+1)+'단계 안내')}</div>
 <p>${stages[i][2]}</p>
 <div class="hb-chapters">${keys.filter(k=>k>=a&&k<=b).map(k=>`<article class="unit-card">
 <small>${pad(k)}단원 · ${esc(BOOK[k].title)}${state.practiceDone[k]?'<b class="unit-finished">'+ico('circle-check')+'완료</b>':''}</small>
 <h4><a href="#${unitLink(k)}">${esc(BOOK[k].practical.name)} ${ico('arrow-right')}</a></h4>
 <span>${esc(BOOK[k].practical.environment)}</span>
 <div><a href="#${unitLink(k,'study')}">결과 해설</a><a href="#${slug(k,1)}/theory">관련 수업</a></div></article>`).join('')}</div>
 <div class="hb-finish unit-out"><b>${i+1}단계 결과물 · ${stages[i][3]}</b><span>${stages[i][4]}</span></div>
 </section>`).join('')}
 <div class="hb-banner ds-practice"><div><h2>최종 결과 비교</h2><p>완성한 시스템에서 로봇 팔의 경로를 바꾸고 기준 제어기와 학습 모델의 움직임을 비교합니다.</p></div>${handLink('integration','로봇 팔 경로 비교')}</div>
 <details class="unit-extras"><summary>응용 예제와 참고 자료 (선택)</summary>
 <p>다른 주제도 연습하고 싶을 때 고르세요. 아래 예제는 로봇 팔 프로젝트와 별도로 진행합니다.</p>
 <div class="hb-links">${handLink('18-01/optional','회전대 추종')} ${handLink('18-08/design','두 바퀴 카트 연습문제')}${handLink('18-08/pipeline','카트 주행 시험')}</div>
 <div class="hb-links">${['capstone','policy-lab','advanced','bringup','realtime','robot','learning'].map(k=>handLink(k,sections[k][1])).join('')}</div></details>`
}
const supplyRows=[
 ['PC와 웹 브라우저','1대','이론·코드 예제·퀴즈와 연습문제. 웹에서 첫 실행은 인터넷 연결 필요','web'],
 ['Ubuntu 24.04 또는 WSL2','1환경','커널 소스와 빌드 산출물은 리눅스 홈에 보관','vm'],
 ['QEMU ARM64와 크로스 컴파일러','1세트','상위 컴퓨터의 부팅과 커널 빌드, 장치 트리 도구','vm'],
 ['Zephyr 4.2.0과 Linux 6.12 소스','각 1벌','보드 설정과 PREEMPT_RT 커널을 빌드할 전용 폴더','vm'],
 ['NUCLEO-F103RB (MB1136)','1개','ST-LINK/V2-1이 붙은 개발 보드','board'],
 ['USB Mini-B 데이터 케이블','1개','PC 쪽 포트와 맞는 데이터 전송 케이블','board'],
 ['OpenOCD와 pySerial','각 1개','보드 기록과 ST-LINK 가상 직렬 포트 연결','board'],
 ['ROS 2 Jazzy와 rosbag2','1환경','호스트에서 토픽 연동과 MCAP 기록·재생','ros'],
 ['Python 3.10 이상','1환경','4~6단계 가상 로봇과 학습 예제는 표준 라이브러리 사용','python'],
 ['C 컴파일러 · Arm GNU Toolchain','각 1개','Cortex-M3 베어메탈 펌웨어와 제어 코드 실습','vm'],
 ['TF-A 2.12.0과 U-Boot','각 1벌','BL1, FIP와 ARM64 virt용 BL33 준비','vm'],
 ['QEMU LM3S6965EVB','1대','보드가 없을 때만 사용하는 가상 MCU','alt']
];
function supplyList(){
 const track=state.materialTrack||'board',needs=['web',...(track==='web'?[]:['python']),...(track==='board'?['vm']:track==='vm'?['alt']:[]),track,...(state.withRos?['ros']:[])];
 const rows=supplyRows.map((r,i)=>[...r,i]).filter(r=>needs.includes(r[3]));
 return `<div class="hb-bom"><div class="hb-switch">${[['board','단원 실습 · 실물 MCU + 가상 AP'],['vm','보드 없이 · 가상 MCU + AP'],['python','로봇 팔 PC 모형'],['web','코드 예제 · 브라우저']].map(([k,n])=>`<button data-track="${k}" aria-pressed="${track===k}">${n}</button>`).join('')}</div>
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
 if(name==='projects')return projectHome();
 const [eyebrow,title,lead]=sections[name],page=PLATFORM.pages[name],stage=stageIndex(name);
 const parent=stages.find(s=>s[5].includes(name))||(name==='advanced'?stages[5]:null);
 const menu=page?`<details class="hand-toc"><summary>이 페이지의 목차</summary>${page.toc.map((t,i)=>`<button data-block="${i+1}">${esc(t)}</button>`).join('')}</details>`:'';
 return courseBar()+`<main tabindex="-1" id="co-main" class="hand-main">
 <div class="hand-top"><div class="co-wrap"><div class="co-kicker">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(lead)}</p>
 <div class="hb-links">${name==='practice'?handLink('plan','실습 순서표')+handLink('virtual','보드가 없을 때'):((stage>=0||name==='materials'?starterButton():'')+' '+zipButton())} ${stage>=0?`<button class="ds-jump" data-jump-workshop>${pad(implementationUnits[stage])}단원 구현 안내</button>`:name==='integration'?`<button class="ds-jump" data-open-trajectory>내 경로 설계 ${ico('arrow-right')}</button>`:''} ${name==='materials'?handLink('practice','단원 실습 목차'):handLink('materials','실습 준비물')}</div></div></div>
 <div class="co-wrap hand-body ${page?'hand-narrow':''}">
 ${name==='practice'?practiceIndex():''}
 ${['materials','plan'].includes(name)?platformMap():''}
 ${['plan','virtual','materials'].includes(name)?`<div class="hb-links hb-rel">${handLink('practice','단원 실습 목차')}${handLink(name==='plan'?'01-01/field':'plan',name==='plan'?'01단원 실습 시작':'실습 순서표')}${name==='virtual'?'':handLink('virtual','보드가 없을 때')}</div>`:''}
 ${stage>=0?stagePrelude(stage):''}
 ${parent?`<div class="hb-links hb-rel">${handLink(parent[0],'종합설계 · '+parent[1])}</div>`:''}
 ${Object.hasOwn(benches,name)?renderBench(name):''}
 ${name==='integration'?armPlayer():''}
 ${name==='materials'?'<section id="supply-box">'+supplyList()+'</section>':''}
 ${name==='capstone'?traceExplorer():''}
 ${menu}${page?'<article class="hand-doc">'+page.html+'</article>':''}
 ${stage>=0?workshop(stage)+stageAfter(stage):''}
 <div class="hb-links hb-end">${parent?handLink(parent[0],'종합설계로 돌아가기'):''}${name!=='projects'?handLink('projects','종합설계 전체 과정'):''}${name!=='practice'?handLink('practice','단원 실습 목차'):''}${handLink('syllabus','교과과정')}</div>
 </div></main>`
}
function showWorkbook(name){
 if(modal.open)modal.close();stopRun();menu(false);toggleCourse(true);
 const root=$('#course');root.innerHTML=workbook(name);root.dataset.view=name;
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
 const s=chapter.seminar,base=routeFor(part);
 return `<section class="panel stack seminar"><div class="over">${pad(part)}단원 · 심화 이론</div><h1>${esc(s.title)}</h1><p class="paragraph">${rich(s.setup)}</p>
 ${s.sections.map(([t,b],i)=>`<div class="section"><h2><span class="badge">${pad(i+1)}</span>${esc(t)}</h2><p>${rich(b)}</p></div>`).join('')}</section>
 <section class="panel stack seminar"><h2>근거 읽기</h2>${snippet('분석 자료',s.trace)}<p class="paragraph">${rich(s.read)}</p>${call('wrench','검증 실험',s.lab,'info')}</section>
 <section class="panel stack seminar"><h2>더 생각해 보기</h2><p>질문을 읽고 가정과 근거를 먼저 설명해 본 뒤 답을 펼치세요.</p>${s.dialog.map(([q,a])=>`<details><summary>${esc(q)}</summary><p class="paragraph">${rich(a)}</p></details>`).join('')}
 <h3>참고 강의와 원문</h3>${s.sources.map(([title,url,why])=>`<div class="reading">${anchor([title,url])}<p>${esc(why)}</p></div>`).join('')}
 <div class="optionrow"><a href="#${base[0]}" class="soft">${base[1]} · 종합설계</a><button class="soft" data-go="${slug(part,8)}/portfolio">포트폴리오 쓰기</button><button class="primary" data-go="${id}/theory">수업으로 돌아가기</button></div></section>`
}
