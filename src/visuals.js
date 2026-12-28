// Chapter experiments. These models use explicit units and local, deterministic inputs.
const labs=[
 null,
 ['폐루프의 한 주기','엔코더',0,600,10,270,'카운트','목표 30° · 3,600 카운트/회전'],
 ['주소 변환','가상 주소',0,16383,1,4834,'B','4 KiB 페이지 · 4개 매핑'],
 ['RAM 공간 배분','.bss',0,16,1,7,'KiB','RAM 20 KiB · .data 2 KiB · 스택 4 KiB 예약'],
 ['타이머 비교 출력','비교값',0,100,1,40,'','주기 100틱 · 1틱 10µs'],
 ['통신 감시 타임라인','허용 시간',10,100,5,50,'ms','최근 패킷 0ms · 현재 60ms · 한계 이상이면 만료'],
 ['TF-A 부팅 경로','단계',1,5,1,2,'','QEMU 예시 · 선택한 단계의 실행 주체'],
 ['초기 파일 시스템','진입 단계',1,4,1,3,'','직접 부팅 · /init을 포함하는 initramfs'],
 ['주소 셀 변환','자식 주소',0,255,1,64,'B','자식 0x00부터 크기 0x80 · 부모 시작 0x4000'],
 ['플랫폼 장치와 드라이버','조건',1,4,1,3,'','가상 장치 · 모듈 적재 완료'],
 ['깨어남 지연 분포','모의 부하',0,100,5,60,'%','동일 시드 · 500주기 · 기준선 1ms'],
 ['패킷 수신 판정','수신 조건',1,4,1,1,'','마지막 순번 8 · 허용 나이 20ms'],
 ['1차 시스템의 비례 제어','비례 이득',0,12,0.25,3,'','목표 1 · Δt/τ = 0.16 · 입력 제한 ±8'],
 ['두 링크의 끝점','두 번째 관절',-150,150,5,55,'°','첫 관절 20° · 길이 120mm와 90mm'],
 ['QoS와 수신 큐','큐 깊이',1,6,1,3,'개','KEEP_LAST · 6건 도착 · 소비 전'],
 ['시간 간격과 위치 오차','시간 간격',1,50,1,10,'ms','등가속도 2m/s² · 0.5초 · 마지막 스텝 보정'],
 ['행동 묶음의 실행','묶음 크기',1,12,1,5,'개','행동 50Hz · 새 관측마다 한 묶음 전체 실행'],
 ['직렬 추론 시간 예산','추론 시간',1,38,1,19,'ms','센서 6ms · 전처리 3ms · 전송 2ms · 주기 40ms'],
 ['표적 추적과 피드백','관측 지연',0,12,1,2,'프레임','모의 회전대 · 50Hz · 한 프레임마다 오차의 20% 적용']
];
const visualState=labs.map(x=>x?.[5]);
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const blue='var(--ac)',teal='var(--good)',rose='#e96b57',slate='var(--mut)',bg='var(--paper)';
const box=(x,y,w,h,fill=bg,r=9,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}" stroke="${stroke}"/>`;
const circle=(x,y,r,fill,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const line=(path,color=blue,width=2,extra='')=>`<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" d="${path}" ${extra}/>`;
const txt=(x,y,s,cl='',c='currentColor')=>`<text class="${cl}" x="${x}" y="${y}" text-anchor="middle" style="fill:${c}">${s}</text>`;
const move=(x,y,html)=>`<g transform="translate(${x} ${y})">${html}</g>`;
const form=(n,d=1)=>Number(n.toFixed(d));
function circuit(v){
 const angle=v/10,err=form(30-angle),d=(angle-90)*Math.PI/180;
 const ax=32*Math.cos(d),ay=32*Math.sin(d);
 const gauge=move(127,82,
 circle(0,0,48,'var(--paper)','stroke="var(--line)" stroke-width="2"')+
 circle(0,0,40,'var(--tint)')+
 seq(30,i=>line('M0 -35 V-39',i%5===0?blue:slate,i%5===0?2:1,`transform="rotate(${i*12})"`))+
 line(`M0 0 L${ax} ${ay}`,blue,4)+circle(0,0,7,blue)+circle(0,0,3,'white')+txt(0,24,angle+'°','mono',blue));
 const chip=move(410,82,
 seq(4,j=>`<g transform="rotate(${90*j})">${seq(7,i=>box(-31+i*9.5,-49,5,15,'#929be9',2))}</g>`)+
 box(-41,-38,82,82,'#37319b',11)+box(-41,-42,82,81,'url(#silicon)',11)+box(-32,-33,64,63,'none',6,'#999fff')+circle(-24,-24,2,'#d8ddff')+
 txt(0,2,'MCU','big','#ffffff')+txt(0,20,(err>0?'+':'')+err+'°','mono','#e4e6ff'));
 const arm=move(680,88,
 box(-43,29,66,9,'#3e44aa',3)+box(-34,18,46,12,'#8993f2',4)+
 line('M-12 15L-35 -23L12 -49 L42 -18','#3740a2',21)+line('M-12 15L-35 -23L12 -49 L42 -18','#9194ff',15)+
 [[-12,15],[-35,-23],[12,-49],[42,-18]].map(([x,y])=>circle(x,y,11,'#4247b6')+circle(x,y,6,'#f8f9ff')).join('')+
 line('M42 -9V-1M32 9V-1H52V9','#5058bd',4));
 const wire=(a,b,s)=>line(`M${a} 82H${b}`,'#b6bbef',2)+line(`M${a} 82H${b}`,blue,2,'class="flow"')+line(`M${b-7} 76l7 6 -7 6`,blue,2)+txt((a+b)/2,67,s,'',blue);
 return [gauge+chip+arm+wire(191,342,'측정값')+wire(478,612,'제어 명령')+txt(127,157,'엔코더','big')+txt(410,157,'제어기','big')+txt(690,157,'구동기','big')+
 line('M690 171V184H127V171m-5 5l5 -5 5 5',teal,1.7,'stroke-dasharray="5 5"')+box(346,172,128,22,'var(--paper)',10)+txt(410,189,'다음 관측','',teal),
 `현재 ${angle}° · 오차 <b>${err>0?'+':''}${err}°</b>`]
}
function rail(labels,active,captions=[]){
 const dx=780/labels.length;
 return labels.map((label,i)=>{
  const x=20+i*dx,c=i===active?blue:slate;
  return box(x+6,62,dx-25,70,i===active?'var(--wash)':bg,12,i===active?blue:'var(--line)')+txt(x+dx/2-6,104,label,'big',c)+txt(x+dx/2-6,158,captions[i]||'','',slate)+(i<labels.length-1?line(`M${x+dx-16} 97h17l-6 -5m6 5l-6 5`,slate):'')
 }).join('')
}
function segments(data,total,limit,caption){
 let x=46;
 let html=data.map(([label,n,c])=>{
   let w=n*728/total; const part=box(x,73,Math.max(0,w-2),45,c,4)+(w>45?txt(x+w/2,101,label,'','#fff'):'');x+=w;return part
 }).join('');
 return box(46,73,728,45,'var(--tint)',4)+html+line(`M${46+728*limit/total} 46 v90`,rose,2)+txt(410,160,caption)
}
function plot(a,b,low,high,l1,l2){
 const y=n=>160-122*(n-low)/(high-low);
 const path=ns=>ns.map((n,i)=>(i?'L':'M')+(65+i*700/(ns.length-1)).toFixed(2)+' '+y(n).toFixed(2)).join('');
 return seq(5,i=>line(`M65 ${38+30.5*i}H765`,'var(--line)',1)+txt(33,43+30.5*i,form(high-(high-low)*i/4,2),'mono'))+
 line(path(b),teal,2,'stroke-dasharray="6 5"')+line(path(a),blue,3)+txt(255,187,'━  '+l1,'',blue)+txt(553,187,'┄  '+l2,'',teal)
}
const hex=n=>'0x'+n.toString(16).toUpperCase().padStart(4,'0');
function visual(n,v){
 let s='',val='',a=[],b=[],u=0;
 if(n===1)return circuit(v);
 switch(n){
  case 2:{let p=v>>12,o=v%4096,f=[7,2,11,5][p];s=rail([hex(v),'VPN '+p,'PFN '+f,hex(4096*f+o)],2,['가상 주소','페이지 번호','프레임 번호','물리 주소']);val='바이트 오프셋 <b>'+o+'</b> 유지';break}
  case 3:s=segments([['.data',2,'#726af1'],['.bss',v,'#078c83'],['스택',4,'#566884']],22,20,'정적 영역과 스택 예약 합계 '+(v+6)+' KiB · 기준선 20 KiB');val=v>14?'<b>용량 초과 '+(v-14)+' KiB</b>':'남은 공간 <b>'+(14-v)+' KiB</b>';break;
  case 4:s=seq(4,i=>{let x=50+i*180,w=1.8*v;return box(x,45,w,94,'var(--wash)',0)+line(`M${x} ${v===0?139:45} h${w}${v<100?' V139 h'+(180-w):''}${i<3&&v>0?' V45':''}`,blue,3)+txt(x,168,i+' ms','mono')});val=`듀티 <b>${v}%</b> · HIGH ${10*v}µs`;break;
  case 5:s=segments([['수신 유효',v,'#14857d'],['만료 후',100-v,'#b05842']],100,60,'0ms에서 100ms까지 · 세로선은 현재 시각');val=60>=v?`<b>${60-v}ms 경과</b> · 만료`:`<b>유효</b> · 한계까지 ${v-60}ms`;break;
  case 6:s=rail(['BL1','BL2','BL31','U-Boot','Linux'],v-1,['첫 펌웨어','이미지 로드','EL3 런타임','BL33 예시','커널 진입']);val=['실행할 프로세서 선택','후속 이미지와 DTB 준비','비보안 실행 환경으로 인계','커널과 DTB 위치 선택','초기 메모리와 장치 구성'][v-1];break;
  case 7:s=rail(['Image','initramfs','/init','사용자 공간'],v-1,['커널','메모리에 풀기','PID 1','이후 프로세스']);val=['커널 진입','초기 루트 구성','첫 프로그램을 실행','서비스 시작 또는 종료'][v-1];break;
  case 8:s=rail([hex(v),'ranges',v<128?hex(0x4000+v):'범위 밖'],1,['버스 내부','0 ≤ offset < 128','부모 주소']);val=v<128?'상위 주소 <b>'+hex(0x4000+v)+'</b>':'이 범위로 변환 불가';break;
  case 9:s=rail(['장치 등록','속성 매칭','probe()','연결 완료'],v-1,['status','compatible','자원 준비','bound']);val=['노드 비활성 · 장치 없음','식별자 불일치 · 매칭 실패','공급자 대기 · -EPROBE_DEFER','초기화 성공 · 드라이버 연결'][v-1];break;
  case 10:{
   const vals=delays(v,configs[10]);
   const bins=[0,50,100,200,500,1001,Infinity],counts=bins.slice(1).map((e,i)=>vals.filter(x=>x>=bins[i]&&x<e).length);
   s=counts.map((count,i)=>{let h=110*count/Math.max(...counts);return box(48+i*126,148-h,91,h,i===5?rose:blue,4)+txt(94+i*126,138-h,count,'mono')+txt(94+i*126,172,['0–49','50–99','100–199','200–499','500–1000','>1000'][i]+' µs','mono')}).join('');val=`최대 <b>${Math.max(...vals)}µs</b> · 1ms 초과 ${counts[5]}건`;break}
  case 11:{let ok=v!==2,num=v===3?8:9,age=v===4?28:7; s=rail(['프레임 '+num,ok?'CRC 일치':'CRC 오류',num===8?'중복':'새 순번',age+' ms'],[3,1,2,3][v-1],['전송','내용 검사','순번 검사','나이']);val=['모든 조건 통과 · 수락','한 바이트 변경 · 폐기','이전 순번 재수신 · 폐기','유효 기간 경과 · 폐기'][v-1];break}
  case 12:for(let i=0;i<48;i++){a.push(u);b.push(1);u+=.16*(Math.max(-8,Math.min(8,v*(1-u)))-u)}
   s=plot(a,b,Math.min(-.25,...a),Math.max(1.35,...a),'관절 응답 · 48표본','목표');val=`마지막 오차 <b>${form(1-a.at(-1),3)}</b>`;break;
  case 13:{let d=Math.PI/180,x=120*Math.cos(20*d),y=120*Math.sin(20*d),X=x+90*Math.cos((v+20)*d),Y=y+90*Math.sin((v+20)*d),p=301+x,q=155-y,r=301+X,t=155-Y;
   const draw=line('M186 155H579 M301 -5V270',slate,1)+line(`M301 155 L${p} ${q} L${r} ${t}`,blue,14)+circle(301,155,9,slate)+circle(p,q,10,teal)+circle(r,t,9,rose);
   s=`<g transform="translate(40 17) scale(.73)">${draw}</g>`+txt(623,86,'x = '+form(X)+' mm','big')+txt(623,119,'y = '+form(Y)+' mm','big');val=`기준축에서 끝점까지 <b>${form(Math.hypot(X,Y))} mm</b>`;break}
  case 14:s=seq(6,i=>box(52+121*i,61,106,75,i<6-v?'var(--tint)':'var(--wash)',10,i<6-v?'var(--line)':blue)+txt(105+121*i,105,'#'+(i+1),'big',i<6-v?slate:blue)+txt(105+121*i,158,i<6-v?'제외':'보관'));val='다음 소비 순번 <b>#'+(7-v)+'</b> · 제외 '+(6-v)+'건';break;
  case 15:{let x=0,w=0;for(let i=0;i<500;i+=v){a.push(x);b.push((i/1000)**2);let step=Math.min(v,500-i)/1000;w+=2*step;x+=w*step}a.push(x);b.push(.25);
   s=plot(a,b,0,.3,'수치 적분 · 위치(m)','해석해');val=`최종 오차 <b>${form((x-.25)*1000,3)} mm</b>`;break}
  case 16:s=seq(12,i=>box(36+63*i,65,55,64,(Math.floor(i/v)%2)?'#14857d':'#584bd8',7)+txt(64+63*i,104,i+1,'mono','#fff')+txt(64+63*i,155,i%v===0?'관측':'','',slate));val=`새 관측 간격 <b>${20*v}ms</b>`;break;
  case 17:s=segments([['센서',6,'#0c887d'],['전처리',3,'#536580'],['추론',v,'#5f54e5'],['',2,'#cc814c']],50,40,'센서  →  전처리  →  추론  →  전송     /     세로선 40ms');
   val=`합계 <b>${v+11}ms</b> · ${v>29?'초과 '+(v-29):'잔여 '+(29-v)}ms`;break;
  case 18:for(let i=0;i<100;i++){a.push(u);b.push(20*Math.sin(i/12));u+=.2*(b[Math.max(0,i-v)]-u)}s=plot(a,b,-24,24,'회전대 각도(°)','표적 각도(°)');val='평균 절대 오차 <b>'+form(a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/100,2)+'°</b>';break;
 }
 return [s,val];
}
function picture(){
 const [title,label,min,max,step,value,unit,hint]=labs[part];
 return `<section class="diagram"><div class="d-top">${ico('activity')}${title}<small>모의 실험 · ${pad(part)}</small><button class="zoom" aria-pressed="false" data-do="zoom">${ico('maximize-2')}확대</button></div><div class="drawing"><svg viewBox="0 0 820 205" role="img" aria-label="${title}"><defs><linearGradient id="silicon" x2="0.8" y2="1"><stop stop-color="#827dff"/><stop offset="1" stop-color="#4b3cd4"/></linearGradient><pattern id="pins" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r=".95" fill="var(--ac)" opacity=".11"/></pattern></defs><rect width="820" height="205" fill="url(#pins)"/><g id="plot"></g></svg></div><div class="slide"><label for="ctrl">${label}</label><input type="range" id="ctrl" min="${min}" max="${max}" step="${step}" value="${visualState[part]}"><output for="ctrl"></output><span id="readout"></span></div><div class="fine" style="padding:9px 22px">${hint}</div>${experiment[part]?'<div class="experiment stack" id="experiment"></div>':''}</section>`;
}
function redraw(){
 const r=$('#ctrl'); if(!r)return;
 const v=visualState[part]=Number(r.value),[drawing,caption]=visual(part,v);
 $('#plot').innerHTML=drawing;$('.slide output').textContent=v+(labs[part][6]?' '+labs[part][6]:'');$('#readout').innerHTML=caption;if($('#experiment'))$('#experiment').innerHTML=simulate(part,v);
}
