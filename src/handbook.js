// Shared navigation for the overview, independent workbooks and the source archive.
const tracks=[
 ['mcu-lab','01–05','MCU와 Zephyr','보드 설정과 오버레이를 작성하고, 타이머와 UART로 가상 관절을 제어합니다.','Zephyr 실행 파일 · 제어 주기 기록'],
 ['linux-lab','06–10','ARM64 리눅스 이식','소스에서 커널과 드라이버를 빌드하고, 장치 트리와 초기 파일시스템을 바꿔 부팅합니다.','Image · DTB · initramfs · 부팅 로그'],
 ['capstone','11–15','통신과 로봇 제어','리눅스와 MCU 사이의 명령·응답 규약을 확인하고, 같은 목표를 다른 장치 설정에 적용합니다.','왕복 기록 · 명령 만료 및 복구 시험'],
 ['policy-lab','16–18','로봇 학습과 ROS 2','시연을 수집해 모델을 학습하고, 가상 관절을 움직인 뒤 ROS 2 토픽으로 동작을 기록합니다.','시연 데이터 · 정책 파일 · ROS 2 기록']
];
const themes=[
 ['bringup','보드 이식','두 제품의 부팅 환경 만들기','MCU와 리눅스에서 장치 구성을 바꿉니다. 제품마다 다른 관절의 동작 범위를 적용합니다.','두 보드용 설정과 부팅 이미지','01–09','cpu'],
 ['realtime','실시간 제어','통신이 끊긴 제어기 복구하기','중복과 지연을 주입하고, 제어기가 명령의 유효 시간을 지키며 다시 동작하는지 시험합니다.','통신 복구 기능과 제어 코드','04–05, 10–12, 18','radar'],
 ['robot','로봇 연동','검사 장치의 이동 경로 복원하기','관절의 각도를 센서 끝점의 위치로 바꿉니다. 제어기 시험을 통과해도 작업 오차가 생기는 이유를 찾습니다.','좌표 변환 코드 · 궤적과 오차표','13–15, 18','cog'],
 ['learning','로봇 AI','작은 장치용 동작 모델 만들기','시연에서 학습한 정책과 기준 제어의 오차를 비교하고, 수치 표현을 바꿨을 때 유지되는 성능을 확인합니다.','학습 모델과 정수화 코드','15–18','brain-circuit']
];
const sections={
 practice:['실습편','기초 실험부터 시스템 통합까지','보드 없이 시작할 수 있습니다. 각 단원에서 원리를 확인한 뒤 네 단계의 실습에서 직접 만든 파일을 다음 단계로 넘깁니다.'],
 materials:['실습 준비','준비물과 장비 목록','학습 환경을 선택하면 필요한 도구와 수량이 표시됩니다. 보드를 구매하기 전에 PC만으로 가능한 실습부터 확인하세요.'],
 projects:['종합 프로젝트','실습 테마별 종합 프로젝트','수업에서 만든 기능을 조합해 하나의 프로젝트를 완성합니다. 관심 있는 테마에서 먼저 동작을 바꿔 본 뒤 소스 코드로 직접 구현해 보세요.'],
 capstone:['공통 통합 실습','부팅부터 관절 제어까지','직접 만든 두 실행 파일과 학습 모델을 연결합니다. 가상 관절을 원하는 각도로 움직인 뒤 새로운 장치에 맞춰 동작을 바꿉니다.'],
 advanced:['상위 계층 확장','로봇 모형에서 ACT와 VLA까지','한 축에서 확인한 명령과 관측의 관계를 여러 관절, 영상, 언어 지시가 있는 문제로 확장합니다.'],
 ...Object.fromEntries(tracks.filter(t=>t[0]!=='capstone').map(([key,n,title,detail])=>[key,[n+'단원 실습',title,detail]])),
 ...Object.fromEntries(themes.map(([key,n,title,detail])=>[key,['종합 프로젝트 · '+n,title,detail]]))
};
const routeFor=k=>tracks.find(t=>k<=+t[1].split('–')[1]);
function courseBar(){
 return `<div class="co-bar"><div class="co-wrap co-nav">
   <a href="#course" class="co-logo"><span class="logo">${ico('cpu')}</span>피지컬 AI 임베디드</a>
   <nav aria-label="과정 둘러보기"><a href="#intro">과정 소개</a><a href="#syllabus">교과과정</a><a href="#practice">실습편</a><a href="#materials">준비물</a><a href="#projects">종합 프로젝트</a></nav>
   <button data-do="settings" class="co-settings">${ico('notebook-pen')}학습 기록</button></div></div>`
}
const zipButton=()=>`<button class="hb-zip" data-do="platform">${ico('download')}통합 실습 소스 ZIP</button>`;
const handLink=(dest,name)=>`<a class="hand-link" href="#${dest}">${esc(name)} ${ico('arrow-right')}</a>`;
function projectCards(){
 return `<div class="hb-themes">${themes.map(([key,area,title,detail,out,units,icon])=>`<a href="#${key}" class="hb-theme"><span>${ico(icon)}${area} <small>${units}단원</small></span><h3>${title}</h3><p>${detail}</p><strong>${out} ${ico('arrow-right')}</strong></a>`).join('')}</div>`
}
function practiceIndex(){
 return `<div class="hb-path">${tracks.map(([key,n,title,detail,out],i)=>`<a href="#${key}"><div>${pad(i+1)}</div><div><small>${n}단원</small><h2>${title}</h2><p>${detail}</p><b>${out}</b></div>${ico('arrow-right')}</a>`).join('')}</div>
 <div class="hb-banner"><div><h2>상위 계층 확장</h2><p>로봇 모형과 제어 인터페이스, 시연 데이터, 행동 묶음과 시각·언어·행동 모델을 다룹니다.</p></div>${handLink('advanced','확장 실습')}</div>
 <h2>단원별 실습과 심화 이론</h2><p>기본 실습은 브라우저에서 실행합니다. 확장 실습은 해당 단원의 개발 환경이 필요합니다. 심화 이론에서는 실제 개발 중에 마주치는 문제를 더 깊이 다룹니다.</p>
 <div class="hb-chapters">${keys.map(k=>`<article><small>${pad(k)}단원 · ${esc(BOOK[k].title)}</small><h3>${esc(FIELD[k].title)}</h3><div>${[['01/lab','기본 실습'],['08/design','설계 과제'],['01/field','확장 실습'],['01/seminar','심화 이론']].map(([slug,title])=>`<a href="#${pad(k)}-${slug}">${title}</a>`).join('')}</div></article>`).join('')}</div>
 <h2>응용 실습</h2><p>동작을 비교하는 두 가지 모형입니다. 아래 실습은 각각 독립적으로 실행할 수 있습니다.</p><div class="hb-links">${handLink('18-01/field','회전대 추종 실험')}${handLink('18-08/design','두 바퀴 카트 설계')}${handLink('18-08/pipeline','C 프레임과 카트 제어')}</div>`
}
const supplyRows=[
 ['PC와 웹 브라우저','1대','이론·퀴즈와 Python 실험. 첫 실행은 인터넷 연결 필요','web'],
 ['Ubuntu 24.04 또는 WSL2','1환경','커널 소스와 빌드 산출물은 리눅스 홈에 보관','vm'],
 ['QEMU와 Arm 도구 모음','1세트','Cortex-M3와 ARM64 게스트, C 컴파일러, DT 도구','vm'],
 ['Zephyr 4.2.0과 Linux 6.12 소스','각 1벌','보드 설정과 커널을 빌드할 별도 작업 폴더','vm'],
 ['NUCLEO-F103RB (MB1136)','1개','ST-LINK/V2-1이 붙은 개발 보드','board'],
 ['USB Mini-B 데이터 케이블','1개','PC 쪽 포트와 맞는 데이터 전송 케이블','board'],
 ['OpenOCD와 pySerial','각 1개','펌웨어 기록과 가상 직렬 포트 시험','board'],
 ['ROS 2 Jazzy와 rosbag2','1환경','호스트에서 토픽 연동과 MCAP 기록·재생','ros']
];
function supplyList(){
 const track=state.materialTrack||'vm',needs=['web',...(track==='web'?[]:['vm']),track,...(state.withRos?['ros']:[])];
 const rows=supplyRows.map((r,i)=>[...r,i]).filter(r=>needs.includes(r[3]));
 return `<div class="hb-bom"><div class="hb-switch">${[['web','브라우저'],['vm','PC · QEMU'],['board','PC + 실물 MCU']].map(([k,n])=>`<button data-track="${k}" aria-pressed="${track===k}">${n}</button>`).join('')}</div>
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
 const [eyebrow,title,lead]=sections[name],page=PLATFORM.pages[name],project=themes.some(t=>t[0]===name);
 const related=project?({bringup:['mcu-lab','linux-lab'],realtime:['mcu-lab','capstone'],robot:['policy-lab','capstone'],learning:['policy-lab','advanced']}[name]):[];
 const menu=page?`<details class="hand-toc"><summary>이 페이지의 실습 순서</summary>${page.toc.map((t,i)=>`<button data-block="${i+1}">${esc(t)}</button>`).join('')}</details>`:'';
 return courseBar()+`<main tabindex="-1" id="co-main" class="hand-main">
 <div class="hand-top"><div class="co-wrap"><div class="co-kicker">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(lead)}</p>
 <div class="hb-links">${name==='materials'?handLink('practice','실습편 열기'):handLink('materials','실습 준비물')} ${zipButton()}</div></div></div>
 <div class="co-wrap hand-body ${page?'hand-narrow':''}">
 ${name==='practice'?practiceIndex():''}
 ${name==='projects'?projectCards()+`<div class="hb-banner"><div><h2>네 테마를 하나의 시스템으로 연결하기</h2><p>두 QEMU와 ROS 2를 연결하고 결함을 주입합니다. 직접 실행한 결과를 제공된 두 기록과 비교하세요.</p></div>${handLink('capstone','공통 통합 실습')}</div>`:''}
 ${project?renderBench(name):''}
 ${name==='materials'?'<section id="supply-box">'+supplyList()+'</section>':''}
 ${name==='capstone'?traceExplorer():''}
 ${project?`<div class="hb-links hb-rel"><b>함께 볼 실습</b>${related.map(key=>handLink(key,sections[key][1])).join('')}</div>`:''}
 ${menu}${page?'<article class="hand-doc">'+page.html+'</article>':''}
 <div class="hb-links hb-end">${name!=='practice'?handLink('practice','실습편'):''}${name!=='projects'?handLink('projects','테마별 종합 프로젝트'):''}${name!=='capstone'?handLink('capstone','공통 통합 실습'):''}${handLink('syllabus','교과과정')}</div>
 </div></main>`
}
function showWorkbook(name){
 if(modal.open)modal.close();stopRun();menu(false);toggleCourse(true);
 const root=$('#course');root.innerHTML=workbook(name);root.dataset.view=name;
 if(Object.hasOwn(benches,name))bindExperiment(name);
 if(name==='capstone'){$('#trace-input').oninput=updateTrace;updateTrace()}
 document.title=sections[name][1]+' · 피지컬 AI 임베디드';window.scrollTo(0,0)
}
function handControl(b){
 const d=b.dataset;
 if(d.track){state.materialTrack=d.track;if(d.track==='web')state.withRos=false;persist();$('#supply-box').innerHTML=supplyList();$('[data-track="'+d.track+'"]').focus({preventScroll:true})}
 if(d.block)$('#lesson-block-'+Number(d.block))?.focus();
 if('handCopy' in d)copyText(b.nextElementSibling.textContent)
}
function seminar(){
 const s=chapter.seminar,base=routeFor(part);
 return `<section class="panel stack seminar"><div class="over">${pad(part)}단원 · 심화 이론</div><h1>${esc(s.title)}</h1><p class="paragraph">${rich(s.setup)}</p>
 ${s.sections.map(([t,b],i)=>`<div class="section"><h2><span class="badge">${pad(i+1)}</span>${esc(t)}</h2><p>${rich(b)}</p></div>`).join('')}</section>
 <section class="panel stack seminar"><h2>근거 읽기</h2>${snippet('분석 자료',s.trace)}<p class="paragraph">${rich(s.read)}</p>${call('wrench','검증 실험',s.lab,'info')}</section>
 <section class="panel stack seminar"><h2>더 생각해 보기</h2><p>질문을 읽고 가정과 근거를 먼저 설명해 본 뒤 답을 펼치세요.</p>${s.dialog.map(([q,a])=>`<details><summary>${esc(q)}</summary><p class="paragraph">${rich(a)}</p></details>`).join('')}
 <h3>참고 강의와 원문</h3>${s.sources.map(([title,url,why])=>`<div class="reading">${anchor([title,url])}<p>${esc(why)}</p></div>`).join('')}
 <div class="optionrow"><a href="#${base[0]}" class="soft">${base[2]} 실습</a><button class="soft" data-go="${slug(part,8)}/portfolio">설계 기록 쓰기</button><button class="primary" data-go="${id}/theory">수업으로 돌아가기</button></div></section>`
}
