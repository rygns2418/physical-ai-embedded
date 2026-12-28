// Complementary experiments use the same parameters as the text.
const experiment={
 6:{title:'부팅 로그 읽기',label:'부트 구성',opts:['TF-A → U-Boot','LK 기반 예시','Linux 직접 부팅'],
  rows:[
   ['BL1  primary CPU','BL2  FIP images loaded','BL31  exit to non-secure world','U-Boot  => bdinfo','Linux  earlycon: pl011'],
   ['ROM  boot source selected','firmware  DRAM ready','LK  platform_init','LK  apps_init → boot app','Linux  early console'],
   ['QEMU  virt + Image','Linux  early console','Linux  unpacking initramfs','init  PID 1','userspace  ready']
  ],
  tips:['가상 플래시의 BL1과 FIP를 거쳐 U-Boot가 비보안 이미지로 실행되는 구성이다. 마지막은 커널을 추가로 제공한 경우다.','제품 펌웨어가 LK에 넘긴 뒤 부트 앱을 실행하는 가상 구성이다. LK에는 제품마다 서로 다른 기능을 넣을 수 있다.','QEMU의 -kernel에 커널을 직접 넘겨 사용자 공간 진입을 연습한다. TF-A의 로그는 이 경로에 등장하지 않는다.']},
 9:{title:'장치 연결 진단',label:'진단 조건',opts:['노드 꺼짐','문자열 불일치','자원 대기','연결 성공']},
 10:{title:'같은 부하에서 두 가상 커널 비교',label:'가상 표본 모델',opts:['기본','긴 지연 완화']},
 11:{title:'프레임 검사기',label:'송신 후 조건',opts:['정상','전송 오류','중복','지연']},
 18:{title:'상위 명령의 이상치와 하위 제한',label:'상위 추론 명령',opts:['정상','상한 초과','유효 시간 초과']}
};
const configs=Array(19).fill(0);
configs[9]=2;
function crc16(arr){
 let x=65535;
 for(const byte of arr){ x^=byte;for(let j=0;j<8;j++)x=(x&1)?((x>>>1)^0xa001):(x>>>1) }
 return x&65535
}
function simulate(n,v){
 const conf=experiment[n];if(!conf)return '';
 let k=configs[n],txt='',tips='';
 if(n===6){txt=conf.rows[k].map((s,j)=>((j+1===v)?'▶ ':'  ')+(j+1)+'  '+(j+1<=v?s:'···')).join('\n');tips='교육용 요약 로그다. '+conf.tips[k]}
 if(n===9){
  k=v-1;const match=k!==1;
  txt=`counter@1000 { status = "${k?'okay':'disabled'}";\n  compatible = "edu,${match?'counter':'v2'}"; };\n\nmodule: loaded   |   driver: edu,counter\n${['device absent','unbound · no match','probe() → -EPROBE_DEFER','probe() → 0 · bound'][k]}`;
  tips=['비활성 노드를 건너뛰는 플랫폼 예제다. 모듈은 독립적으로 적재된다.','장치는 있으나 compatible이 다르다. 실제 등록된 드라이버의 매칭 표와 비교한다.','매칭에는 성공했다. 필요한 공급자가 아직 없으므로 나중에 다시 시도한다.','바인딩이 완료됐다. /dev 파일을 만들려면 별도 등록도 필요하다.'][k]
 }
 if(n===10){
  const m=delays(v,k);const sorted=m.slice().sort((a,b)=>a-b);
  txt=`N=${m.length}   avg=${form(m.reduce((a,b)=>a+b)/m.length)} µs   p99=${sorted[494]} µs   max=${sorted.at(-1)} µs`;
  tips='두 모델은 같은 순서로 47번째마다 추가 지연을 준다. 완화 모델은 추가 지연량을 낮춘 가설이다. 이 수치는 PREEMPT_RT 측정값이나 성능 보장치로 쓸 수 없다.'
 }
 if(n===11){
  k=v-1;
  const arr=[170,0,k===2?8:9,k===3?28:7,1,194];
  const c=crc16(arr),recv=arr.slice();if(k===1)recv[5]^=1;
  const dump=a=>a.map(x=>x.toString(16).toUpperCase().padStart(2,'0')).join(' ');
  txt=`         HDR FLG SEQ AGE POS_H/L CRC_H/L\n송신     ${dump([...arr,c>>8,c&255])}\n수신     ${dump([...recv,c>>8,c&255])}\nCRC      ${hex(crc16(recv))} ${crc16(recv)===c?'일치':'불일치'}`;
  tips='예시 규약은 앞 6바이트에 CRC-16/MODBUS를 계산한 뒤 결과를 상위 바이트부터 붙인다. AGE는 수신 시점의 나이를 모사하는 값이다. 오류 검출을 통과한 패킷도 순번과 시각에 따라 거절될 수 있다.'
 }
 if(n===18){
  const request=[.6,2.4,1.1][k],age=[20,20,120][k]+v*20;
  txt=`관측 나이   ${age} ms    허용 80 ms\n요청 속도   ${request.toFixed(1)} rad/s    상한 1.2 rad/s\n적용 값     ${(age>80?0:Math.min(1.2,request)).toFixed(1)} rad/s    ${age>80?'만료':request>1.2?'포화':'유효'}`;
  tips='위 추종 그래프와 별도로 한 건의 명령을 검사한다. 같은 관측 지연을 추가한 뒤 기한을 먼저 검사하고, 허용 속도를 적용한다. 이 가상 모델은 실제 로봇의 정지 절차를 다루지 않는다.'
 }
 return `<h3>${conf.title}</h3><div class="optionrow" aria-label="${conf.label}">${conf.opts.map((o,i)=>`<button class="soft" data-config="${i}" aria-pressed="${k===i}">${o}</button>`).join('')}</div><div class="console"><pre>${esc(txt)}</pre></div><p class="fine">${tips}</p>`
}
function delays(v,k){
 return Array.from({length:500},(_,i)=>Math.round(6+((i*71)%113)/113*(40+2.6*v)+(i%47===0?(k?4:16)*v:0)))
}
function dive(){
 const d=DEEP[part];if(!d)return '';
 if(d.at!==idx)return `<button class="soft dive" data-go="${slug(part,d.at)}/theory" data-deep="1">${ico('layers')}심화 · ${esc(d.title)} ${ico('arrow-up-right')}</button>`;
 return `<section class="panel stack lab" id="deep"><div class="over">CHAPTER ${pad(part)} · 심화 사례</div><h2>${esc(d.title)}</h2><p>${rich(d.intro)}</p>${d.body.map(([h,p])=>`<h3>${esc(h)}</h3><p>${rich(p)}</p>`).join('')}${snippet('분석 자료',d.sample)}<div class="paragraph">${rich(d.read)}</div>${anchor(d.link)}</section>`
}
function guide(){
 pop('학습 안내와 전체 목차',`<p class="paragraph">컴퓨터 구조부터 AI와 제어기의 통합까지 ${pathways.length}단계로 배운다. 전체 ${keys.length}개 단원, ${total}개 수업으로 구성했다. C와 Python의 변수·반복문·함수를 알면 시작할 수 있다.</p>
 <div class="callout info"><strong>수업마다</strong> 이론을 읽고 코드 예제에서 Python을 실행한 뒤 퀴즈를 푼다.<br><strong>단원마다</strong> 여덟 수업을 마치면 개발 PC에서 단원 실습을 진행한다. 18개 단원 실습을 이어 가면 하나의 로봇 제어 시스템이 완성된다.</div>
 <p>코드 예제와 연습문제는 브라우저에서 바로 실행한다. 단원 실습은 03단원부터 NUCLEO-F103RB 한 장과 PC를 함께 쓴다. 수업과 실습의 완료 기록은 따로 저장된다.</p>
 <div class="optionrow"><a class="soft" href="#practice">단원 실습 목차</a><a class="soft" href="#projects">종합설계 6단계</a><a class="soft" href="#materials">준비물</a></div>
 <div class="results">${keys.map(p=>`<div class="guideitem"><div class="over">${groups[p]?esc(groups[p])+' · ':''}CHAPTER ${pad(p)}</div><h3>${esc(BOOK[p].title)}</h3><p>${esc(BOOK[p].intro)}</p><div class="optionrow"><button class="soft" data-go="${slug(p,1)}/theory">첫 수업</button>${DEEP[p]?`<button class="soft" data-go="${slug(p,DEEP[p].at)}/theory" data-deep="1">심화 사례</button>`:''}<button class="soft" data-go="${slug(p,BOOK[p].lessons.length)}/design">연습문제${state.passed[p]?' ✓':''}</button><button class="soft" data-go="${slug(p,1)}/field">단원 실습${state.practiceDone[p]?' ✓':''}</button><button class="soft" data-go="${slug(p,1)}/study">결과 해설</button><button class="soft" data-go="${slug(p,1)}/optional">응용 예제 (선택)</button></div></div>`).join('')}</div>`)
}
