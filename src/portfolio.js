// Each chapter has a shared notebook across its eight labs. Export only work entered by the learner.
const recordFields=[
 ['scope','환경과 구현 범위','브라우저 모형, QEMU, 호스트 PC, 실제 보드 등을 구분하고 버전과 직접 작성한 파일을 기록하세요.'],
 ['design','설계와 선택 근거','요구사항, 제약 조건, 비교한 방법, 이 방식을 택한 이유를 적으세요.'],
 ['data','측정 조건과 결과','재현 명령, 입력 조건, 기준값과 변경 후 수치, 단위, 반복 횟수를 기록하세요.'],
 ['review','문제 해결과 다음 시도','실패한 입력과 원인, 수정한 내용, 바꾼 뒤의 결과와 다음에 만들고 싶은 기능을 적으세요.']
];
function evidencePanel(){
 const a=chapter.evidence,notes=state.records[part]||{};
 return `<details class="panel stack lab" id="portfolio">
 <summary>${ico('notebook-pen')}포트폴리오 · ${esc(a.artifact)}</summary>
 <div class="over">${pad(part)}단원 · ${esc(chapter.title)}</div>
 <h3>구현할 내용</h3><p>${rich(a.build)}</p>
 <h3>비교 실험</h3><p>${rich(a.measure)}</p>
 <p class="fine">연습문제 편집기에서 함수 아래에 들여쓰기 없이 <code>print(solve(...))</code>를 추가하고 점 세 개를 시험 입력으로 바꿔 실행한다. 출력은 기본 검사 결과 위에 표시된다.</p>
 <h3>추가로 수집할 자료</h3><p>${rich(a.extend)}</p>
 <div class="optionrow"><button class="soft" data-do="design">${ico('file-code')}연습문제 열기</button><button class="soft" data-do="field">${ico('cpu')}단원 실습 열기</button></div>
 ${call('lightbulb','응용해 보기',a.question,'info')}
 <h3>내 실험 기록</h3><p class="fine">단원별로 이 브라우저에 저장됩니다. 예제와 직접 구현한 부분을 구분하고, 실제로 확인한 결과만 적으세요.</p>
 ${recordFields.map(([key,name,hint])=>`<label class="entry">${name}<textarea data-record="${key}" rows="3" maxlength="3600" placeholder="${esc(hint)}">${esc(notes[key]||'')}</textarea></label>`).join('')}
 <div class="optionrow"><button class="primary" data-do="report">${ico('download')}이 단원 기록 저장 (.md)</button><button class="soft" data-do="settings">전체 기록 관리</button></div>
 <p class="fine">파일에는 직접 입력한 내용과 문제 제목, 연습문제의 최근 통과 여부가 들어갑니다. 소스 코드는 연습문제에서 따로 저장하세요.</p>
 </details>`
}
function recordedChapters(){
 return keys.filter(n=>recordFields.some(([k])=>state.records[n]?.[k]?.trim()))
}
function experimentReport(ns){
 const out=['# 피지컬 AI 임베디드 0 to 100 · 실험 기록',''];
 for(const n of ns){
  const a=BOOK[n].evidence,entry=state.records[n]||{};
  out.push('## '+pad(n)+' · '+a.artifact,'',BOOK[n].title+' / '+DESIGN[n].title,'',
   '연습문제 · '+(state.passed[n]?'기본 시험 6개 통과 기록 있음':'통과 기록 없음'),'');
  for(const [key,title] of recordFields){
   out.push('### '+title,'',entry[key]?.trim()||'미작성','')
  }
  out.push('### 설계 검토 질문','',a.question,'')
 }
 return out.join('\n')
}
function downloadReport(ns){
 saveFile('physical-ai-'+(ns.length===1?pad(ns[0]):'portfolio')+'.md',experimentReport(ns),'text/markdown;charset=utf-8')
}
function openExercisePanel(name){
 const el=$('#'+name);
 if(!el)return;
 const dest=id+'/'+name;
 if(state.last!==dest){
  state.last=dest;persist();document.title=readingTitle(part,lesson,name)+' · 피지컬 AI 임베디드';
  if(location.hash!=='#'+dest){try{history.pushState(null,'','#'+dest)}catch{location.hash=dest}}
 }
 el.open=true;el.scrollIntoView({block:'start'})
}

function pipelinePanel(){
 if(part!==18)return '';
 const d=DESIGN[18];
 return `<details class="panel stack lab" id="pipeline">
  <summary>${ico('cpu')}카트 주행 시험 · C 프레임에서 AI와 바퀴 제어까지</summary>
  <p>카트의 센서가 본 목표선은 중심에서 몇 mm 떨어져 있을까? 이 값을 전송하고, 회전 속도를 결정하고, 좌우 바퀴에 명령을 전달하는 전 과정을 시험한다.</p>
  <h3>1. 펌웨어의 데이터 형식</h3>
  <p>C 송신 모형은 순번 2바이트, 측정 시각 4바이트, 부호 있는 횡오차 2바이트를 낮은 바이트부터 쓴다. 앞의 8바이트를 더한 값의 하위 1바이트를 붙인다. 수신부는 길이와 검사합, 순번을 확인한다. 구조체를 그대로 보낼 때 정렬과 바이트 순서가 어떤 문제를 일으키는지 생각해 보자.</p>
  <h3>2. 시연 학습과 제어</h3>
  <p>합성 시연 5개에서 횡오차 x와 회전 속도 w의 관계를 w = kx로 가정한다. 제곱오차가 최소가 되는 계수는 k = Σ(xw) / Σ(x²)이다. 별도 표본 3개에서 회전 속도의 평균절대오차(MAE)를 비교한 뒤, 18단원 연습문제 함수로 좌우 속도를 계산한다.</p>
  <h3>3. 장애 주입과 복구</h3>
  <p>정상 데이터부터 중복, 손상, 기한 초과까지 10가지 조건을 실행한다. 80 ms와 81 ms에서 바퀴 속도와 마지막으로 수용한 순번이 어떻게 달라질지 먼저 예상해 보자.</p>
  <p class="fine">브라우저에서는 C 출력과 같은 기준 바이트를 사용한다. 18단원 연습문제를 통과하면 직접 작성한 함수를 사용하며 그전에는 참조 함수를 사용한다. 이 시험은 실제 하드웨어와 통신하지 않는다.</p>
  <div class="console"><div class="bar row"><strong>pipeline.py</strong><button class="primary" id="run-pipeline" data-do="pipeline">${ico('play')}카트 주행 시험 실행</button></div><pre class="response" id="pipeline-output" aria-live="polite">실행하면 사용한 함수와 시험 결과가 표시됩니다.</pre></div>
  <details><summary>결과 해석과 추가 실험</summary><p>MAE는 0.1133에서 0.0133 rad/s로 감소한다. 시험 10건 중 5건은 수용하고 5건은 거부하며, 최고 속도는 400 mm/s다. 이 결과는 소수의 합성 입력에서 얻었다. 실제 바닥에서의 주행 오차나 모터 응답은 별도로 측정해야 한다.</p>
   <p>PC에서 마지막 출력 직전에 <code>print(solve(300, gain * 100, 400, 500, 80))</code>을 추가한다. 제한을 400에서 500 mm/s로 바꿔도 두 속도의 비율이 1대 5로 유지되는지 확인한다.</p></details>
  <details><summary>PC에서 C 송신부와 Python 수신부 함께 실행하기</summary>
   <p>세 파일을 빈 폴더에 저장한다. C 코드는 현재 폴더에 telemetry.bin을 쓴다. 아래 명령은 C 컴파일러와 Python 3이 설치된 리눅스용이다. 직접 작성한 함수를 쓰려면 solution_18.py의 solve를 교체한다.</p>
   ${snippet('터미널','cc -std=c11 -Wall -Wextra telemetry.c -o telemetry\n./telemetry\npython3 pipeline.py')}
   <p>수신부 첫 줄이 source=telemetry.bin인지 확인한다. 기준 바이트와 조금이라도 다르면 비교 단계에서 중지한다. 개발 PC와 실제 보드의 시간 특성은 다를 수 있으므로 실행 환경도 기록한다.</p>
   ${snippet('telemetry.c',d.encoder)}${snippet('pipeline.py',d.receiver)}${snippet('solution_18.py',d.answer)}
  </details>
  <div class="optionrow"><button class="soft" data-do="design">연습문제 열기</button><button class="soft" data-do="portfolio">포트폴리오 기록하기</button></div>
 </details>`
}
