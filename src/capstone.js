// The design sequence uses the same unit boundaries as pathways in course.js.
const stages=[
 ['firmware','Cortex-M 펌웨어 설계','관절의 목표와 현재 위치를 표현하고, C로 작성한 제어 코드를 운영체제 없이 실행합니다.','축 제어 모듈과 부팅 코드','제어 규칙을 하드웨어와 분리하면 다음 단계에서 UART와 타이머만 교체할 수 있습니다.',[]],
 ['zephyr','Zephyr RTOS 포팅과 주변장치 제어','가상 보드의 구성을 직접 정의합니다. 타이머로 제어 주기를 만들고 UART로 목표 위치를 받습니다.','보드 정의와 Zephyr 펌웨어','같은 실행 파일을 두 번 부팅하면 어깨와 팔꿈치에 각각 쓸 수 있는 제어기가 됩니다.',['mcu-lab']],
 ['linux-system','ARM64 임베디드 리눅스 구축','부트로더, 커널, 디바이스 트리와 드라이버를 구성해 상위 컴퓨터에서 관절 명령을 처리합니다.','리눅스 부팅 이미지와 장치 드라이버','다음 단계에서는 사용자 프로그램이 읽은 동작 범위 안에서 각 축에 명령을 보냅니다.',['linux-lab','bringup']],
 ['feedback','실시간 통신과 위치 제어','리눅스와 MCU를 연결하고, 직전에 측정한 위치를 이용해 다음 명령을 계산하는 피드백 제어기를 설계합니다.','단일 관절의 폐루프 제어기','다음 단계에서는 같은 제어기를 두 축에 적용하고 관절 위치를 작업 좌표로 바꿉니다.',['realtime','capstone']],
 ['motion','로봇 기구학과 궤적 제어','작업 좌표를 두 관절의 각도로 변환합니다. 로봇 팔의 경로를 계획하고 ROS 2에서 움직임을 관찰합니다.','2축 로봇 팔 모델과 궤적 생성기','이 제어기가 보낸 명령과 응답이 다음 단계의 모방 학습 데이터가 됩니다.',['robot']],
 ['edge-ai','로봇 모방 학습과 엣지 추론','이전 단계의 제어 동작을 시연 데이터로 수집합니다. 두 관절의 명령을 예측하는 모델을 학습하고 ARM64에 탑재합니다.','학습 모델과 ARM64 추론 프로그램','마지막에는 기존 제어기와 학습 모델로 같은 경로를 실행해 로봇 팔의 움직임을 비교합니다.',['policy-lab','learning','advanced']]
];
const unitDesign=[
 null,
 [7,'각도와 시각을 정수로 표현하고, 단위와 값의 범위를 정합니다.'],
 [3,'리셋 벡터에서 스택 주소와 첫 명령의 위치를 읽습니다.'],
 [4,'메모리를 초기화한 뒤 관절 상태를 갱신하는 코드를 실행합니다.'],
 [3,'한 번에 한 바이트씩 도착하는 UART 명령을 한 줄로 조립합니다.'],
 [5,'보드 지원 파일을 작성하고 주기 작업을 Zephyr 타이머에 연결합니다.'],
 [5,'부트로더가 커널과 장치 정보를 넘기는 순서를 확인합니다.'],
 [3,'ARM64 커널과 첫 사용자 프로그램이 들어 있는 초기 파일시스템을 만듭니다.'],
 [5,'기본 디바이스 트리에 관절의 동작 범위를 추가합니다.'],
 [2,'플랫폼 드라이버의 속성을 사용자 프로그램에서 읽습니다.'],
 [2,'매 주기의 시작 시각과 실제 응답 시각으로 지연을 구합니다.'],
 [6,'명령의 순번으로 두 관절의 응답을 구분합니다.'],
 [4,'이득을 바꾸며 관절이 목표에 접근하는 속도를 비교합니다.'],
 [4,'팔 끝의 좌표와 두 관절의 각도를 양방향으로 변환합니다.'],
 [3,'URDF로 링크를 정의하고 ROS 2에서 두 축의 상태를 읽습니다.'],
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
function syllabusRoute(i){
 const [key,title]=stages[i];
 return `<a class="co-artifact ds-syllabus" href="#${key}">${ico('layers')}<span>종합설계 ${pad(i+1)} · ${title}</span>${ico('arrow-right')}</a>`
}
function designList(){
 return `<ol class="ds-list">${stages.map(([key,title,intro,out],i)=>`<li><a href="#${key}"><div class="ds-num">${pad(i+1)}</div><div class="ds-copy"><span>${unitRange(i)}</span><h3>${title}</h3><p>${intro}</p></div><div class="ds-product"><b>실습 결과</b>${out}</div>${ico('chevron-right')}</a></li>`).join('')}</ol>
 <a href="#integration" class="ds-integrate"><div>${ico('layers')}</div><div><b>시스템 통합 실습</b><h3>2축 로봇 팔의 좌표 제어와 모방 학습</h3><p>직접 만든 제어기와 리눅스 이미지로 로봇 팔을 구동한 뒤, 작업 경로를 원하는 모양으로 바꿉니다.</p></div>${ico('arrow-right')}</a>`
}
function stagePrelude(i){
 const [a,b]=pathways[i], [,,,out,handoff]=stages[i];
 return `<section class="ds-prereq"><div class="ds-subtitle">${unitRange(i)} · 연계 수업</div>
 ${keys.filter(k=>k>=a&&k<=b).map(k=>`<a href="#${slug(k,unitDesign[k][0])}/theory"><b>${pad(k)}　${esc(BOOK[k].title)}</b><span>${unitDesign[k][1]}</span>${ico('arrow-right')}</a>`).join('')}
 <div class="ds-pass"><h3>${out}</h3><p>${handoff}</p></div></section>`
}
function stageAfter(i){
 const labs=stages[i][5];
 const to=stages[i+1];
 return `${labs.length?`<section class="ds-extras"><h2>관련 실습서</h2>${labs.map(k=>`<a href="#${k}"><b>${sections[k][1]} ${ico('arrow-right')}</b><span>${sections[k][2]}</span></a>`).join('')}</section>`:''}
 <nav class="ds-turn" aria-label="설계 과정 이동">${i===0?handLink('projects','전체 과정'):handLink(stages[i-1][0],'이전 · '+stages[i-1][1])}${to?handLink(to[0],'다음 · '+to[1]):handLink('integration','다음 · 시스템 통합 실습')}</nav>`
}
function projectHome(){
 return courseBar()+`<main tabindex="-1" id="co-main" class="hand-main">
 <div class="hand-top"><div class="co-wrap ds-hero"><div><div class="co-kicker">종합 프로젝트　/　01–18단원</div>
 <h1>임베디드 로봇 시스템 종합설계</h1><p>관절 하나를 움직이는 펌웨어부터 두 관절을 함께 제어하는 AI 모델까지, 하나의 로봇 시스템을 여섯 단계에 걸쳐 설계합니다.</p>
 <p>공통 실습 장치는 가상의 2축 로봇 팔입니다. 작업할 지점을 좌표로 지정하면 팔 끝이 그 경로를 따라 움직입니다.</p>
 <div class="hb-links">${zipButton()} ${handLink('integration','통합 실습')} ${handLink('materials','준비물')}</div></div>${armPlayer(true)}</div></div>
 <div class="co-wrap hand-body ds-home"><h2>설계 교과과정</h2>
 <p>1단계부터 진행하면 앞에서 만든 코드와 이미지를 이어서 씁니다. 로봇 제어나 AI부터 공부할 때는 4단계부터 제공된 Python 모형으로 시작할 수 있습니다.</p>
 ${designList()}<div class="hb-links hb-end">${handLink('syllabus','전체 교과과정')}${handLink('practice','단원별 실습')}${handLink('materials','실습 준비물')}</div></div></main>`
}
function armPlayer(compact=false){
 return `<section class="ds-player ${compact?'ds-preview':'ds-detail'}" aria-label="로봇 팔 실행 기록">
 <div class="ds-heading"><b>${compact?'2축 로봇 팔':'로봇 팔의 작업 경로'}</b><span>QEMU 실행 기록</span></div>
 ${compact?'':`<div class="hb-switch"><button data-arm-mode="control" aria-pressed="true">기준 제어기</button><button data-arm-mode="edge" aria-pressed="false">학습 모델 · ARM64</button></div>`}
 <div class="ds-armchart"></div>
 <div class="ds-slider"><button type="button" id="ds-play" aria-label="실행 기록 재생">${ico('play')}</button>
 <input aria-label="실행 기록 순서" type="range" min="1" max="108" value="50" id="ds-sample">
 <output for="ds-sample" id="ds-counter">50 / 108</output></div>
 <div class="ds-info"></div>${compact?'':`<p class="ds-legend">점선은 계획한 경로, 실선은 응답에서 계산한 팔 끝의 이동 경로입니다. A·B·C는 세 작업점입니다. 명령을 보낸 순간과 관절이 목표에 도달한 순간을 비교하세요.</p>`}</section>`
}
function armView(mode,idx,compact){
 const rows=PLATFORM.arm[mode],r=rows[idx];
 const [n,tx,ty,c1,c2,q1,q2,px,py,error]=r;
 const x=u=>53+u*.85,y=v=>176-v*.85;
 const joint=(cx,cy,rad,color)=>`<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${color}"/>`;
 const segment=(a,b,c,d,w,color)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-linecap="round" stroke-width="${w}"/>`;
 const ex=x(180*Math.cos(q1/1000)),ey=y(180*Math.sin(q1/1000));
 const poly=(end,a,b)=>rows.slice(0,end).map(p=>x(p[a]).toFixed(2)+','+y(p[b]).toFixed(2)).join(' ');
 const title=`${['A','B','C'][n-1]} 방향, 현재 좌표 ${px.toFixed(1)}, ${py.toFixed(1)} mm`;
 const svg=`<svg viewBox="0 0 370 251" role="img" aria-label="${title}">
 <defs><pattern id="arm-grid" width="42.5" height="42.5" x="10.5" y="6" patternUnits="userSpaceOnUse"><path d="M42.5 0H0V42.5" stroke="#dce2f4" stroke-width="1.5" fill="none"/></pattern></defs>
 <rect x="11" y="6" width="340" height="239" fill="url(#arm-grid)"/>
 <path d="M53 224V20M20 176H337" stroke="#b7c1da" fill="none" stroke-width="1.4"/>
 <g font-size="14" font-weight="600" fill="#647292"><text x="65" y="23">y</text><text x="336" y="170">x</text><text x="65" y="227">50 mm / 칸</text></g>
 <polyline points="${poly(108,1,2)}" stroke="#857bce" stroke-dasharray="5 4" stroke-width="2" fill="none"/>
 ${[35,71,107].map((m,i)=>{const a=x(rows[m][1]),b=y(rows[m][2]);return joint(a,b,6,'#d8def2')+joint(a,b,3,'#6673a8')+`<text x="${a+[10,11,-21][i]}" y="${b+[5,4,7][i]}" font-weight="750" font-size="16" fill="#364868">${['A','B','C'][i]}</text>`}).join('')}
 ${segment(53,176,ex,ey,17,'#5548d7')+segment(ex,ey,x(px),y(py),13,'#178d87')}
 ${joint(53,176,17,'#283760')+joint(53,176,8,'#fff')+joint(ex,ey,13,'#283760')+joint(ex,ey,6,'#fff')}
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
 let active='control',timer=0;
 const draw=()=>{
  const [svg,info]=armView(active,+sample.value-1,box.classList.contains('ds-preview'));
  $('.ds-armchart',box).innerHTML=svg;$('.ds-info',box).innerHTML=info;$('#ds-counter').value=sample.value+' / 108'
 };
 function pause(){
  clearInterval(timer);timer=0;play.innerHTML=ico('play');play.setAttribute('aria-label','실행 기록 재생')
 }
 play.onclick=()=>{
  if(timer){pause();return}
  if(+sample.value===108){sample.value=1;draw()}
  play.innerHTML='Ⅱ';play.setAttribute('aria-label','재생 일시 정지');
  timer=setInterval(()=>{
   if(!box.isConnected||document.hidden){pause();return}
   sample.value=+sample.value+1;draw();if(+sample.value===108)pause()
  },70)
 };
 sample.oninput=()=>{pause();draw()};
 for(const b of $$('[data-arm-mode]',box))b.onclick=()=>{
  active=b.dataset.armMode;pause();
  $$('[data-arm-mode]',box).forEach(el=>el.setAttribute('aria-pressed',el===b?'true':'false'));draw()
 };
 draw()
}