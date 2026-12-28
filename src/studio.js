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
  tips='예시 규약은 앞 6바이트에 CRC-16/MODBUS를 계산한 뒤 결과를 상위 바이트부터 붙인다. AGE는 센서에서 측정한 뒤 수신할 때까지 걸린 시간이다. 오류 검출을 통과한 패킷도 순번과 시각에 따라 거절될 수 있다.'
 }
 if(n===18){
  const request=[.6,2.4,1.1][k],age=[20,20,120][k]+v*20;
  txt=`측정 후 경과 ${age} ms    허용 80 ms\n요청 속도   ${request.toFixed(1)} rad/s    상한 1.2 rad/s\n적용 값     ${(age>80?0:Math.min(1.2,request)).toFixed(1)} rad/s    ${age>80?'만료':request>1.2?'포화':'유효'}`;
  tips='위 추종 그래프와 별도로 한 건의 명령을 검사한다. 같은 관측 지연을 추가한 뒤 기한을 먼저 검사하고, 허용 속도를 적용한다. 이 가상 모델은 실제 로봇의 정지 절차를 다루지 않는다.'
 }
 return `<h3>${conf.title}</h3><div class="optionrow" aria-label="${conf.label}">${conf.opts.map((o,i)=>`<button class="soft" data-config="${i}" aria-pressed="${k===i}">${o}</button>`).join('')}</div><div class="console"><pre>${esc(txt)}</pre></div><p class="fine">${tips}</p>`
}
function delays(v,k){
 return Array.from({length:500},(_,i)=>Math.round(6+((i*71)%113)/113*(40+2.6*v)+(i%47===0?(k?4:16)*v:0)))
}
// Boot traces used in the browser. The actual build procedures stay in the project.
function lessonDeep(n){
 const d=DEEP[n];if(n===7)return {...d,title:'첫 사용자 프로세스가 시작되기까지',intro:'같은 가상 보드와 초기 RAM 파일시스템을 쓰는 두 부팅 기록입니다. 커널이 출력한 마지막 줄과 사용자 공간의 첫 줄을 구분해 봅시다.',
 body:[['커널이 시작됐다는 흔적','Linux version은 커널이 자체 버전 정보를 출력하는 지점입니다. 압축된 초기 파일시스템이 정상적으로 풀렸는지와 그 안의 실행 파일이 유효한지는 이 행만으로 판단할 수 없습니다.'],['첫 프로세스의 역할','커널은 초기 루트에서 실행 가능한 프로그램을 찾습니다. /init이 스크립트이면 파일의 실행 권한, 첫 줄의 인터프리터 경로, 그 인터프리터가 필요로 하는 동적 로더까지 일치해야 합니다.'],['첫 실행과 서비스 준비','첫 사용자 프로그램이 자신의 프로세스 번호와 아키텍처를 출력하도록 한 예입니다. PID 1 표식은 사용자 공간에 도달했다는 뜻입니다. 다음 서비스가 열렸는지는 그 서비스가 기록한 사건으로 확인합니다.']],
 sample:'A   Linux version 6.12   arm64\nA   Run /init as init process\nA   FIRST  pid=1  aarch64\n\nB   Linux version 6.12   arm64\nB   Run /init as init process\nB   Failed to execute /init (error -8)',
 read:'A에서 FIRST 행은 /init이 실행된 뒤에만 나옵니다. B의 −8은 실행 파일 형식 오류에 해당합니다. 두 기록에서 같은 아키텍처가 보이더라도 B에서는 커널의 실행 형식 지원과 /init의 형식을 함께 살펴야 합니다.'};
 if(n===10)return {...d,title:'RT 커널 설정과 응답 기록 구분하기',intro:'두 구성이 같은 장치에서 같은 작업을 실행한 가상 기록입니다. 설정, 실행 중인 커널, 관측 지연은 각각 다른 자료에서 확인합니다.',
 body:[['설정이 적용되는 조건','커널 설정에는 의존 관계가 있습니다. 원하는 선택지를 켰다는 메모보다 최종 구성에 어떤 값이 남았는지 확인하는 편이 정확합니다.'],['빌드와 실행을 연결하는 표식','버전 접미사가 다르면 실행 중인 이미지와 기록을 대응시키기 쉽습니다. RT 구성 여부는 표식과 실제 설정을 함께 확인합니다.'],['남은 지연의 출처','많은 인터럽트가 스레드 문맥에서 실행되더라도 높은 우선순위로 동작하는 다른 작업과 자원 경쟁이 남습니다. IRQ와 작업 실행 시각을 나눠 보면 어느 구간에 지연이 집중됐는지 알 수 있습니다.']],
 sample:'가상 관찰  ·  단위 µs\n구성       PREEMPT_RT     IRQ까지   이후 대기   총지연\nA  base        n             90        60       150\nB  rt          y             25       135       160',
 read:'B는 IRQ까지의 시간이 65 µs 줄었지만 이후 대기가 75 µs 늘었습니다. 두 구간을 더하면 전체 지연은 10 µs 늘어납니다. 같은 부하의 반복 관측에서 분포를 비교해야 원인을 더 좁힐 수 있습니다.'};
 return d
}
function dive(){
 const d=lessonDeep(part);if(!d)return '';
 if(d.at!==idx)return `<button class="soft dive" data-go="${slug(part,d.at)}/theory" data-deep="1">${ico('layers')}심화 · ${esc(d.title)} ${ico('arrow-up-right')}</button>`;
 return `<section class="panel stack lab" id="deep"><div class="over">CHAPTER ${pad(part)} · 심화 사례</div><h2>${esc(d.title)}</h2><p>${rich(d.intro)}</p>${d.body.map(([h,p])=>`<h3>${esc(h)}</h3><p>${rich(p)}</p>`).join('')}${snippet('분석 자료',d.sample)}<div class="paragraph">${rich(d.read)}</div>${anchor(d.link)}</section>`
}
function guide(){
 if(modal.open)modal.close();
 location.hash=mode==='field'?'practice':'syllabus';
}
