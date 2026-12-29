// The design sequence uses the same unit boundaries as pathways in course.js.
const stages=[
 ['firmware','Cortex-M 펌웨어 설계와 STM32 초기 구동','전원을 켜면 Cortex-M3가 플래시에서 첫 명령을 찾아 실행하고, 시작 코드가 C 함수에 필요한 변수를 RAM에 준비합니다. 운영체제 없이 실행하는 베어메탈 펌웨어를 만들면서 컴파일러, 링커, 시작 코드가 이 과정에서 맡는 역할을 구분합니다.','관절 운동 모델을 포함한 STM32 베어메탈 펌웨어','관절의 운동을 계산하는 C 함수와 보드 초기화 코드를 분리했습니다. 다음 단계에서는 코드에 미리 넣었던 시간과 목표 각도를 타이머와 통신 포트에서 얻습니다.',[]],
 ['zephyr','STM32 기반 Zephyr RTOS 포팅과 주변장치 제어','같은 STM32F103 칩을 써도 보드에 따라 통신 핀의 배선과 클록 구성이 달라집니다. Zephyr가 제공하는 칩 지원 코드를 바탕으로 NUCLEO-F103RB의 보드 정의를 구성합니다. 관절 제어 코드를 그대로 두고 주변장치에 접근하는 부분을 운영체제의 드라이버와 타이머로 옮깁니다.','STM32F103 보드 정의와 UART·타이머를 연동한 Zephyr 펌웨어','제어 주기와 통신을 MCU에서 처리할 수 있게 됐습니다. 다음 단계에서는 이 보드에 보낼 명령을 관리하는 상위 컴퓨터의 운영체제를 구성합니다.',['mcu-lab']],
 ['linux-system','ARM64 임베디드 리눅스 구축과 플랫폼 드라이버 개발','MCU에 명령을 보낼 상위 컴퓨터를 QEMU의 ARM64 가상 보드로 구성합니다. 부트로더에서 리눅스 커널과 첫 프로그램이 실행되기까지의 과정을 따라갑니다. 관절의 회전 범위를 바꿀 때마다 커널을 수정할 필요가 없도록 장치 설정과 드라이버를 분리합니다.','부팅 가능한 ARM64 리눅스 이미지와 관절 설정을 읽는 드라이버','보드마다 다른 하드웨어 설정과 명령을 처리하는 프로그램을 분리했습니다. 다음 단계에서는 조정한 명령을 MCU에 전달하고 응답이 오기까지 걸리는 시간을 잽니다.',['linux-lab','bringup']],
 ['feedback','리눅스와 MCU 간 실시간 통신 및 폐루프 위치 제어','통신이 끝났다고 해서 관절이 목표에 도착한 것은 아닙니다. 리눅스와 MCU 사이에서 명령과 응답이 오가는 시간을 측정하고, 현재 위치를 다음 명령에 반영하는 폐루프를 구성합니다. 같은 주기로 명령을 보내면서 제어 이득에 따라 응답 속도가 어떻게 달라지는지 비교합니다.','명령·응답의 시간 기록과 단일 관절 위치 제어기','관절 하나의 목표 각도를 정하고 응답을 관찰할 수 있습니다. 다음에는 평면 위의 좌표를 목표로 받아 두 관절을 함께 제어합니다.',['realtime','capstone']],
 ['motion','로봇 기구학과 궤적 제어, ROS 2 연동','팔 끝이 직선을 따라 움직여도 두 관절은 서로 다른 속도로 회전합니다. 목표 경로를 시간에 따른 관절 각도로 변환하고, ROS 2로 두 관절의 상태를 관찰합니다. 팔 끝이 이동 중에 경로를 잘 따라갔는지와 목적지에 정확히 멈췄는지를 따로 평가합니다.','2축 로봇 팔의 궤적 제어기와 ROS 2 관절 상태 관찰 프로그램','제어기가 각 자세에서 어떤 명령을 보냈는지 기록할 수 있습니다. 다음에는 이 기록에서 학습용 입력과 정답을 짝지어 모델을 훈련합니다.',['robot']],
 ['edge-ai','로봇 모방 학습과 ARM64 기반 엣지 추론','기존 제어기가 내린 명령을 정답으로 삼아 로봇 팔의 동작을 학습시킵니다. 명령을 계산하는 부분만 모델로 교체하고, STM32 펌웨어와 리눅스의 각도 제한은 그대로 유지합니다. 모델이 자신의 지난 명령으로 바뀐 자세를 다시 입력받을 때 오차가 어떻게 달라지는지 비교합니다.','행동 복제 모델과 ARM64용 C 추론 프로그램','두 제어 방식에 같은 작업 경로를 주고, 한 번의 명령 차이가 이후 관절의 위치와 경로 오차에 어떻게 반영되는지 비교합니다.',['policy-lab','learning','advanced']]
];
// The step number matches each TODO, the unit is where the learner edits the file.
const implementationUnits=stages.map(([key])=>PLATFORM.tasks[key].unit);
const workshopTasks=[
 ['C 함수로 구현하는 관절 속도 제한', '현재 각도 pos에서 목표 각도 goal을 향해 움직입니다. 경과 시간 dt 동안 회전할 수 있는 최대 각도는 JOINT_STEP × dt입니다. 목표를 지나치지 않도록 다음 각도를 계산해 반환하세요.', '100 mrad에서 −20 mrad를 향해 10 ms 동안 움직이면 40 mrad만큼 줄어 60 mrad가 됩니다. 목표가 80 mrad라면 20 mrad만 움직입니다.', 'PC에서 C 함수를 시험해 회전 방향과 멈추는 각도를 확인합니다. 실습 03에서 bash bare/build.sh f103으로 STM32용 펌웨어를 빌드합니다.'],
 ['Zephyr 보드 정의의 USART2 핀 설정', 'axis_f103 보드의 usart2를 활성화하세요. PA2에 송신, PA3에 수신 기능을 지정하고 115200 baud, 8N1로 구성합니다. 하드웨어 흐름 제어는 사용하지 않습니다.', 'joint-uart가 참조할 &usart2 노드의 pinctrl-0에 usart2_tx_pa2와 usart2_rx_pa3를 연결합니다. 공식 보드의 오버레이와 대조하세요.', '본문의 west build 명령으로 axis_f103을 빌드합니다. 검사기는 ELF의 주소, 최종 핀 설정과 클록을 읽습니다. 보드 기록 후에는 04단원의 직렬 시험을 반복하세요.'],
 ['디바이스 트리 오버레이의 관절 속성 정의', '오버레이에 book-axis 노드를 작성하세요. linux/book_limit.c의 장치 식별자와 속성 이름을 찾고 상한을 800 mrad로 설정합니다. 장치 상태는 okay입니다.', 'of_device_id의 compatible 값과 device_property_read_u32의 key가 필요합니다. 범위는 문자열 대신 32비트 셀 하나로 표현합니다.', '08단원에서 직접 부팅용과 전체 부팅용 DTB를 만듭니다. 09단원에서 드라이버 연결을 검사하세요. 검사기는 DTB 속성 세 개를 읽고 부팅한 커널에 명령을 보냅니다.'],
 ['비례 이득을 적용하는 위치 제어 함수', '목표 ref와 지난 관측 last의 차이에 gain을 곱하고 지난 위치에 더하세요. 최종 명령은 제공한 limit 함수로 반올림하고 제한합니다.', '입력이 ref=600, last=160이고 gain=0.65라면 명령은 446 mrad입니다. 음수 방향도 같은 식을 적용하세요.', '외부 패키지는 필요 없습니다. 입력과 반환값을 비교한 다음 같은 함수로 관절의 시간 응답을 계산합니다.'],
 ['2축 로봇 팔의 역기구학 함수', '목표 좌표 xy를 두 관절의 위치로 바꾸세요. 팔꿈치가 양의 각도로 접힌 해를 사용하고, 영점 보정 뒤 mrad 정수 두 개를 반환합니다. 도달할 수 없는 좌표에는 ValueError를 발생시키세요.', '실수 계산에서 1을 아주 조금 넘어서는 오차를 허용한 뒤 acos의 범위를 제한하세요. 두 관절 모두 ±800 mrad 안에 있어야 합니다.', '4단계 함수를 먼저 완성하세요. 검사기는 순기구학으로 좌표를 복원하고 세 지점을 지나는 전체 경로를 확인합니다.'],
 ['관절별 가중치의 정수 양자화', '출력마다 양의 스케일과 정수 가중치 배열을 계산합니다. 반환하는 딕셔너리의 키는 bits, scales, codes입니다. 2~8비트를 지원하고 절댓값이 모두 0인 행에는 스케일 1을 사용하세요.', '4비트일 때 대칭 범위는 −7부터 7입니다. 가중치 행이 [3.5, 0, −3.5]라면 스케일은 0.5이고 코드는 [7, 0, −7]입니다.', '4·5단계 함수가 필요합니다. 검사기는 시연 데이터를 만들고 모델을 학습한 뒤 16개 목적지에서 도착 오차를 비교합니다.']
];
const starterButton=()=>`<button class="hb-zip" data-do="starter">${ico('download')}시작 코드 ZIP</button>`;
function workshop(i){
 const [title,exercise,hint,run]=workshopTasks[i], task=PLATFORM.tasks[stages[i][0]];
 const snippet=code=>`<div class="hand-code"><button type="button" data-hand-copy>복사</button><pre tabindex="0"><code>${esc(code)}</code></pre></div>`;
 return `<section class="ds-task" tabindex="-1">
 <div class="ds-subtitle">${pad(implementationUnits[i])}단원 실습 · TODO ${pad(i+1)}</div><h2>${title}</h2>
 <p>${exercise}</p><p class="ds-filename"><b>수정할 파일</b><code>${esc(task.file)}</code></p>
 <p>시작 코드 ZIP을 처음 한 번 풀고 <code>student/platform</code>에서 작업합니다. 이미 시작했다면 같은 프로젝트 폴더를 계속 사용하세요. <code>TODO ${pad(i+1)}</code>가 있는 아래 부분을 교체합니다.</p>
 <details><summary>작성할 부분과 힌트</summary>${snippet(task.blank)}<p>${hint}</p></details>
 <details><summary>참고 구현 보기</summary>${snippet(task.answer)}</details>
 <h3>${pad(task.checked)}단원에서 검사</h3><p>${run}</p>${snippet('python3 check.py '+(i+1))}
 <div class="hb-links">${handLink(unitLink(implementationUnits[i]),pad(implementationUnits[i])+'단원 실습으로 이동')}</div>
 </section>`
}
const unitDesign=[
 null,
 [7,'각도와 시각을 정수로 표현하고, 단위와 값의 범위를 정합니다.'],
 [3,'리셋 벡터에서 스택 주소와 첫 명령의 위치를 읽습니다.'],
 [4,'메모리를 초기화한 뒤 관절 상태를 갱신하는 코드를 실행합니다.'],
 [3,'한 번에 한 바이트씩 도착하는 UART 명령을 한 줄로 조립합니다.'],
 [5,'NUCLEO-F103RB의 보드 정의와 Zephyr UART 드라이버, 1 ms 커널 타이머를 연결합니다.'],
 [5,'부트로더가 커널과 장치 정보를 넘기는 순서를 확인합니다.'],
 [3,'ARM64 커널과 첫 사용자 프로그램이 들어 있는 초기 파일시스템을 만듭니다.'],
 [5,'기본 디바이스 트리에 관절의 동작 범위를 추가합니다.'],
 [2,'플랫폼 드라이버의 속성을 사용자 프로그램에서 읽습니다.'],
 [2,'매 주기의 시작 시각과 실제 응답 시각으로 지연을 구합니다.'],
 [6,'명령의 순번으로 두 관절의 응답을 구분합니다.'],
 [4,'이득을 바꾸며 관절이 목표에 접근하는 속도를 비교합니다.'],
 [4,'팔 끝의 좌표와 두 관절의 각도를 양방향으로 변환합니다.'],
 [1,'같은 시점의 두 관절 각도를 ROS 2 JointState 메시지로 보내 팔 끝의 위치를 계산합니다.'],
 [1,'이산 시간 모형의 궤적과 펌웨어 응답으로 얻은 궤적을 비교합니다.'],
 [3,'시연을 에피소드 단위로 모아 관절 명령을 학습합니다.'],
 [3,'가중치를 8비트로 표현하고 ARM64에서 추론합니다.'],
 [5,'기준 제어기와 학습한 모델을 교체해 같은 작업을 수행합니다.']
];
const stageIndex=key=>stages.findIndex(s=>s[0]===key);
const routeFor=k=>stages[pathways.findIndex(([a,b])=>k>=a&&k<=b)];
function unitRange(i){
 const [a,b]=pathways[i];return pad(a)+'–'+pad(b)+'단원'
}
function designList(){
 return `<ol class="ds-list">${stages.map(([key,title,intro,out],i)=>`<li><a href="#${key}"><div class="ds-num">${pad(i+1)}</div><div class="ds-copy"><span>${unitRange(i)}</span><h3>${title}</h3><p>${intro}</p></div><div class="ds-product"><b>단계별 결과물</b>${out}</div>${ico('chevron-right')}</a></li>`).join('')}</ol>
 <a href="#integration" class="ds-integrate"><div>${ico('layers')}</div><div><b>최종 결과 비교</b><h3>2축 로봇 팔의 좌표 제어와 모방 학습</h3><p>직접 만든 제어기와 학습한 모델로 같은 세 지점을 지납니다. 속도를 높이면 이동 시간과 경로 오차가 얼마나 달라지는지 확인합니다.</p></div>${ico('arrow-right')}</a>`
}
function stagePrelude(i){
 const [a,b]=pathways[i], [,,,out,handoff]=stages[i];
 return `<details class="stage-details"><summary>${unitRange(i)} · 실습과 연계 이론 바로가기</summary>
 ${keys.filter(k=>k>=a&&k<=b).map(k=>`<div><a href="#${unitLink(k)}">${pad(k)}　${esc(BOOK[k].practical.name)}</a><a href="#${slug(k,unitDesign[k][0])}/theory">${esc(BOOK[k].title)} 이론</a></div>`).join('')}
 <p><b>${out}</b>　${handoff}</p></details>`
}
function stageAfter(i){
 const labs=stages[i][5];
 const to=stages[i+1];
 return `${labs.length?`<section class="ds-extras"><h2>더 읽을 자료</h2>${labs.map(k=>`<a href="#${k}"><b>${sections[k][1]} ${ico('arrow-right')}</b><span>${sections[k][2]}</span></a>`).join('')}</section>`:''}
 <nav class="ds-turn" aria-label="설계 과정 이동">${i===0?handLink('projects','전체 과정'):handLink(stages[i-1][0],'이전 · '+stages[i-1][1])}${to?handLink(to[0],'다음 · '+to[1]):handLink('integration','다음 · 최종 결과 비교')}</nav>`
}
function projectHome(){
 return courseBar()+`<main tabindex="-1" id="co-main" class="hand-main">
 <div class="co-wrap ds-hero guide-head"><div><a href="#practice">${ico('arrow-left')}설계 프로젝트</a>
 <h1>2축 로봇 팔 제어 시스템</h1>
 <p>STM32에서 두 관절의 운동을 계산하는 펌웨어를 만들고, ARM64 리눅스에서 관절에 보낼 명령을 처리합니다. 이 시스템에 로봇 기구학으로 설계한 제어기와 그 동작을 학습한 모델을 차례로 연결합니다.</p>
 <p>재생한 뒤 두 제어 방식의 경로를 비교해 보세요. 도착한 위치가 비슷해도 이동 중에는 팔 끝이 목표 경로에서 벗어날 수 있습니다.</p>
 <div class="hb-links">${handLink('practice','프로젝트 실습 시작하기')}</div></div>${armPlayer(true)}</div>
 <div class="co-wrap hand-body ds-home"><h2>단계별 결과물</h2>
 ${designList()}<div class="hb-links hb-end">${handLink('plan','실습별 준비 사항과 결과물')}${handLink('practice','설계 프로젝트 목차')}</div></div></main>`
}
function armWorksheet(){
 return `<details class="ds-custom"><summary>내 작업 경로 설계하기</summary>
 <p>세 작업점의 좌표와 이동에 쓸 표본 수를 정하세요. 브라우저에서 완성 예제의 Python 코드를 실행해 두 경로를 새로 계산합니다. 아래 결과는 PC 모형에서 계산한 값입니다.</p>
 <div class="ds-challenge"><b>18단원 · 연속 검사 경로</b><p>세 곳을 6초 안에 방문하면서 이동 중 최대 오차를 10 mm 이하로 유지해 보세요. 이동 표본 수를 바꾸면 소요 시간과 오차가 함께 달라집니다.</p>
 <button type="button" id="ds-inspect">검사 경로 불러오기</button> <a href="#18-01/study">결과 해설 ${ico('arrow-right')}</a></div>
 <div class="ds-points"><b>작업점</b><b>x (mm)</b><b>y (mm)</b>
 ${[[260,60],[210,180],[190,70]].map(([x,y],i)=>{
   const name='ABC'[i];
   return `<b>${name}</b>${[x,y].map((v,col)=>`<input aria-label="작업점 ${name} ${col?'y':'x'} 좌표" data-xy type="number" min="-320" max="320" step="1" value="${v}" required>`).join('')}`
 }).join('')}</div>
 <label class="ds-time">구간당 이동 표본 수<select id="ds-length">${[12,24,36,48,60].map(n=>`<option value="${n}" ${n===24?'selected':''}>${n}회 · ${(n*.04).toFixed(2)}초</option>`).join('')}</select></label>
 <div class="ds-buttons"><button type="button" id="run-arm">${ico('play')}경로 계산</button><button id="ds-default">QEMU 기록으로 복원</button></div>
 <p id="arm-output" role="status">처음 실행할 때 Python 환경을 준비합니다.</p>
 <div id="ds-custom-result" hidden></div></details>`
}
function armPlayer(compact=false){
 return `<section class="ds-player ${compact?'ds-preview':'ds-detail'}" aria-label="로봇 팔 실행 기록">
 <div class="ds-heading"><b>${compact?'2축 로봇 팔':'로봇 팔의 작업 경로'}</b><span>QEMU 실행 기록</span></div>
 ${compact?'':`<div class="hb-switch"><button data-arm-mode="control" aria-pressed="true">기준 제어기</button><button data-arm-mode="edge" aria-pressed="false">학습 모델 · ARM64</button></div>`}
 <div class="ds-armchart"></div>
 <div class="ds-slider"><button type="button" id="ds-play" aria-label="실행 기록 재생">${ico('play')}</button>
 <input aria-label="실행 기록 순서" type="range" min="1" max="108" value="48" id="ds-sample">
 <output for="ds-sample" id="ds-counter">48 / 108</output></div>
 <div class="ds-info"></div>${compact?'':`<p class="ds-legend">점선은 계획한 경로, 실선은 응답에서 계산한 팔 끝의 이동 경로입니다. A·B·C는 세 작업점입니다. 명령을 보낸 순간과 관절이 목표에 도달한 순간을 비교하세요.</p>${cyclePanel()}${armWorksheet()}`}</section>`
}
function scheduleTable(rows,selected,isLesson){
 const tr=rows.map(([n,t,a,b,c,d])=>{
  if(t===null)return `<tr><th scope="row">${n}회</th><td colspan="3">관절 범위 벗어남</td></tr>`;
  const cell=(peak,end)=>`<td>${peak.toFixed(3)}<small>도착 ${end.toFixed(3)}</small></td>`;
  return `<tr ${n===selected?'class="ds-current"':''}><th scope="row">${n}회${n===selected?'<small>선택</small>':''}</th><td>${t.toFixed(2)}초</td>${cell(a,b)}${cell(c,d)}</tr>`
 }).join('');
 const match=rows.filter(([n,t,a,b,c,d])=>t!==null&&t<=6&&Math.max(a,c)<=10&&Math.max(b,d)<=1).map(v=>v[0]+'회');
 return `<section class="ds-timing"><h3>같은 경로에 시간을 다르게 배정하면</h3>
 <p>각 구간은 이동 뒤 12회 동안 목표를 유지합니다. 계획 시간은 세 구간 전체의 값입니다. 두 제어 방식은 경로 전체의 최대 오차와 세 도착 지점 중 가장 큰 오차를 mm로 표시합니다.</p>
 <table aria-label="이동 표본 수에 따른 계획 시간과 위치 오차"><thead><tr><th scope="col">이동</th><th scope="col">계획 시간</th><th scope="col">기준 제어기</th><th scope="col">학습 모델</th></tr></thead><tbody>${tr}</tbody></table>
 ${isLesson?`<p class="ds-balance">6초 이내, 전체 오차 10 mm 이하, 도착 오차 1 mm 이하를 두 방식 모두 만족하는 선택지는 <b>${match.join(', ')||'없음'}</b>입니다. 다른 조건도 선택해 그래프를 비교해 보세요.</p>`:''}
 </section>`
}
function cyclePanel(){
 return `<section class="ds-cycle">
 <h3>목표 좌표에서 다음 관측까지</h3>
 <div class="ds-signal"></div>
 <p>응답에는 새 명령을 받아들인 순간의 위치가 들어갑니다. 슬라이더를 한 칸 옮겨서 이 위치가 다음 계산의 입력으로 이어지는지 살펴보세요.</p>
 <div class="hb-links">${handLink('04-01/field','UART') + handLink('05-01/field','Zephyr') + handLink('11-01/field','AP 연결') + handLink('12-01/field','피드백') + handLink('17-01/field','모델 이식')}</div>
 </section>`
}
function cycleFrame(mode,i,traces=PLATFORM.arm){
 const rows=traces[mode],n=i+1,[,x,y,c,d,p,q]=rows[i], [a,b]=i?rows[i-1].slice(5,7):[0,0];
 const recorded=traces===PLATFORM.arm, learned=mode==='edge';
 const input=`${x.toFixed(2)}, ${y.toFixed(2)} mm · ${a}, ${b} mrad`;
 const output=`${p}, ${q} mrad`;
 const wire=`C ${n*2-1} ${c}    D ${n*2} ${d}`;
 const line=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
 const model=recorded?'ARM64 추론':'8비트 가중치 모형';
 const action=learned?model:'역기구학과 피드백';
 return `<dl>
 ${line(`${n}번째 목표와 직전 위치`,input)}
 ${line(action,`${c}, ${d} mrad`)}
 ${recorded?line('MCU에 보낸 두 명령',`<code>${wire}</code>`):''}
 ${line(n<rows.length?`${n+1}번째 계산에 쓸 응답`:'마지막 응답',output)}
 </dl>${recorded&&learned?`<p>AP에서 목표 좌표를 µm 단위로 받습니다. 요청과 응답의 번호가 모두 ${n}입니다.</p>
 <pre>G ${n} ${Math.round(x*1000)} ${Math.round(y*1000)} ${a} ${b}
A ${n} ${c} ${d}</pre>`:''}`
}
function armView(mode,idx,compact,traces=PLATFORM.arm){
 const rows=traces[mode],r=rows[idx];
 const [n,tx,ty,c1,c2,q1,q2,px,py,error]=r;
 const per=rows.length/3;
 const heights=traces===PLATFORM.arm?[]:[...traces.control,...traces.edge].flatMap(v=>[v[2],v[8],180*Math.sin(v[5]/1000)]);
 const bottom=Math.min(-70,...heights),top=Math.max(191,...heights);
 const scale=Math.min(.85,219/(top-bottom));
 const y0=14+top*scale, spacing=50*scale;
 const x=u=>53+u*scale,y=v=>y0-v*scale;
 const joint=(cx,cy,rad,color)=>`<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${color}"/>`;
 const segment=(a,b,c,d,w,color)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-linecap="round" stroke-width="${w}"/>`;
 const ex=x(180*Math.cos(q1/1000)),ey=y(180*Math.sin(q1/1000));
 const poly=(end,a,b)=>rows.slice(0,end).map(p=>x(p[a]).toFixed(2)+','+y(p[b]).toFixed(2)).join(' ');
 const title=`${['A','B','C'][n-1]} 방향, 현재 좌표 ${px.toFixed(1)}, ${py.toFixed(1)} mm`;
 const svg=`<svg viewBox="0 0 370 251" role="img" aria-label="${title}">
 <defs><pattern id="arm-grid" width="${spacing}" height="${spacing}" x="${x(-50)}" y="${y(50)}" patternUnits="userSpaceOnUse"><path d="M${spacing} 0H0V${spacing}" stroke="#dce2f4" stroke-width="1.5" fill="none"/></pattern></defs>
 <rect x="11" y="6" width="340" height="239" fill="url(#arm-grid)"/>
 <path d="M53 232V15M20 ${y0}H337" stroke="#b7c1da" fill="none" stroke-width="1.4"/>
 <g font-size="14" font-weight="600" fill="#647292"><text x="65" y="23">y</text><text x="336" y="${y0-6}">x</text><text x="65" y="239">50 mm / 칸</text></g>
 <polyline points="${poly(rows.length,1,2)}" stroke="#857bce" stroke-dasharray="5 4" stroke-width="2" fill="none"/>
 ${[per-1,per*2-1,per*3-1].map((m,i)=>{const a=x(rows[m][1]),b=y(rows[m][2]);return joint(a,b,6,'#d8def2')+joint(a,b,3,'#6673a8')+`<text x="${a+[10,11,-21][i]}" y="${b+[5,4,7][i]}" font-weight="750" font-size="16" fill="#364868">${['A','B','C'][i]}</text>`}).join('')}
 ${segment(53,y0,ex,ey,17,'#5548d7')+segment(ex,ey,x(px),y(py),13,'#178d87')}
 ${joint(53,y0,17,'#283760')+joint(53,y0,8,'#fff')+joint(ex,ey,13,'#283760')+joint(ex,ey,6,'#fff')}
 <polyline points="${poly(idx+1,7,8)}" stroke="#ed8428" stroke-linejoin="round" stroke-width="3.6" fill="none"/>
 ${joint(x(tx),y(ty),6,'#5b50df')+joint(x(px),y(py),8,'#fff')+joint(x(px),y(py),5,'#e9700c')}
 </svg>`;
 const info=compact?`<span>작업점 ${['A','B','C'][n-1]}</span><b>팔 끝　(${px.toFixed(1)}, ${py.toFixed(1)}) mm</b>`:`
 <div><span>기준 좌표 · mm</span><b>${tx.toFixed(1)}, ${ty.toFixed(1)}</b></div>
 <div><span>팔 끝 좌표 · mm</span><b>${px.toFixed(1)}, ${py.toFixed(1)}</b></div>
 <div><span>위치 오차 · mm</span><b>${error.toFixed(3)}</b></div>
 <div><span>두 축 명령 · mrad</span><b>${c1}, ${c2}</b></div>
 <div><span>관절 응답 · mrad</span><b>${q1}, ${q2}</b></div>
 <div><span>다음 작업점</span><b>${['A','B','C'][n-1]}</b></div>`;
 return [svg,info]
}
function bindArm(){
 const box=$('.ds-player'), sample=$('#ds-sample'),play=$('#ds-play');
 let active='control',timer=0,traces=PLATFORM.arm;
 const draw=()=>{
  const [svg,info]=armView(active,+sample.value-1,box.classList.contains('ds-preview'),traces);
  $('.ds-armchart',box).innerHTML=svg;$('.ds-info',box).innerHTML=info;$('#ds-counter').value=sample.value+' / '+sample.max;
  const signal=$('.ds-signal',box);if(signal)signal.innerHTML=cycleFrame(active,+sample.value-1,traces)
 };
 function pause(){
  clearInterval(timer);timer=0;play.innerHTML=ico('play');play.setAttribute('aria-label','실행 기록 재생')
 }
 play.onclick=()=>{
  if(timer){pause();return}
  if(+sample.value===+sample.max){sample.value=1;draw()}
  play.innerHTML='Ⅱ';play.setAttribute('aria-label','재생 일시 정지');
  timer=setInterval(()=>{
   if(!box.isConnected||document.hidden){pause();return}
   sample.value=+sample.value+1;draw();if(+sample.value===+sample.max)pause()
  },70)
 };
 sample.oninput=()=>{pause();draw()};
 for(const b of $$('[data-arm-mode]',box))b.onclick=()=>{
  active=b.dataset.armMode;pause();
  $$('[data-arm-mode]',box).forEach(el=>el.setAttribute('aria-pressed',el===b?'true':'false'));draw()
 };
 if($('#run-arm',box)){
  const output=$('#arm-output'),result=$('#ds-custom-result'),options=$$('[data-xy]',box),len=$('#ds-length');
  $('.ds-custom',box).ontoggle=e=>{if(e.target.open)preparePython()};
  const modeName=$('[data-arm-mode="edge"]',box);
  const change=(data,custom)=>{
   pause();traces=data;sample.max=data.control.length;sample.value=custom?+len.value:48;
   $('.ds-heading span',box).textContent=custom?'Python 모형':'QEMU 실행 기록';
   modeName.textContent=custom?'학습 모델 · 8비트':'학습 모델 · ARM64';
   draw()
  };
  $('#ds-default').onclick=()=>{
   stopRun();options.forEach(el=>el.value=el.defaultValue);len.value=24;
   result.hidden=true;output.classList.remove('error');output.textContent='처음 제공한 기록으로 돌아왔습니다.';change(PLATFORM.arm,false)
  };
  for(const el of [...options,len])el.oninput=()=>{
   stopRun();pause();result.hidden=true;output.textContent='바꾼 내용을 적용하려면 경로를 다시 계산하세요. 그래프는 이전 결과입니다.'
  };
  $('#ds-inspect').onclick=()=>{
   stopRun();pause();
   options.forEach((el,i)=>{el.value=[260,60,215,135,230,105][i]});len.value=24;
   result.hidden=true;output.classList.remove('error');
   output.textContent='검사 경로를 불러왔습니다. 경로 계산을 눌러 다섯 가지 이동 시간을 비교하세요.'
  };
  $('#run-arm').onclick=()=>{
   if($('#run-arm').textContent==='중지'){stopRun();return}
   if(options.some(el=>!el.reportValidity()))return;
   pause();
   const v=options.map(el=>el.valueAsNumber),points=[v.slice(0,2),v.slice(2,4),v.slice(4,6)],steps=Number(len.value);
   if(points.some(pt=>pt.some(v=>!Number.isSafeInteger(v)))||![12,24,36,48,60].includes(steps))return;
   const source=PLATFORM.armCode+'print(json.dumps(experiment('+JSON.stringify(points)+','+steps+',compare=True)))\n';
   execute('arm',{source,display:data=>{
    change(data,true);
    const lessonPath=v.join(',')==='260,60,215,135,230,105';
    const cmd=points.map(pair=>'--point='+pair.join(',')).join(' ')+' --steps '+steps;
    result.innerHTML=`${scheduleTable(data.timing,steps,lessonPath)}
     <p>아래 명령은 PC 모형의 시연으로 다시 학습합니다. 기존 가중치를 보존하려면 별도 폴더에 푼 완성 예제의 platform에서 실행하세요.</p>
     <div class="hand-code"><button data-hand-copy>복사</button><pre tabindex="0"><code>python3 -m arm.demo ${cmd} --name my-arm
python3 -m arm.learn
python3 -m arm.demo --mode int8 ${cmd} --name my-int8</code></pre></div>
     <button id="ds-csv">${ico('download')}두 경로 CSV 저장</button>`;
    $('#ds-csv').onclick=()=>{
     const csv=['model,step,segment,ref_x_mm,ref_y_mm,cmd1,cmd2,pos1,pos2,x_mm,y_mm,error_mm'];
     for(const k of ['control','edge'])data[k].forEach((r,i)=>csv.push([k==='edge'?'int8':k,i,...r].join(',')));
     saveFile('arm-paths.csv',csv.join('\r\n'),'text/csv;charset=utf-8')
    };
    result.hidden=false;
   }})
  }
 }
 draw()
}
