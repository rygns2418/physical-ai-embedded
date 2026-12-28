// The guides and the four browser exercises use the same units as platform/.
const benches={
 bringup:['하나의 코드로 두 가지 제품 만들기','회전 범위가 다른 두 버전을 구성합니다. 리눅스와 MCU에 서로 다른 버전의 설정을 넣으면 어느 쪽이 실제 동작 범위를 정할까요?',[
  ['리눅스 장치 설정',['A · 800','B · 400'],0],['MCU 보드 설정',['A · 800','B · 400'],1],['요청 각도',0,1200,50,1000,'mrad']]],
 realtime:['동작 중 명령이 끊기면 어떻게 될까?','위치 0에서 800 mrad로 이동 중입니다. 새 명령 없이 흐른 시간을 바꾸면서 제어기의 마지막 동작과 위치를 확인하세요.',[
  ['경과 시간',0,260,1,150,'ms'],['명령 유지 시간',50,250,10,150,'ms']]],
 robot:['센서 끝점이 그리는 궤적','검사 장치의 팔 길이와 회전각을 바꿔 보세요. 회전축에서 멀어질수록 같은 각도 차이가 더 큰 위치 차이를 만듭니다.',[
  ['링크 길이',100,300,5,250,'mm'],['관절 각도',-800,800,10,400,'mrad']]],
 learning:['제어 모델의 계수를 작게 표현하기','시연에서 학습한 계수를 적은 비트로 바꿔 보세요. 실습 소스의 비교 프로그램으로 계산한 결과를 조건별로 볼 수 있습니다.',[
  ['계수 비트 수',2,10,1,4,'bit'],['운전 조건',['일반','방향 반전','40 ms 지연'],0]]]
};
function renderBench(key){
 const [title,intro,controls]=benches[key];
 return `<section class="hb-experiment"><div class="co-kicker">조건 바꿔 보기</div><h2>${title}</h2><p>${intro}</p>
 <div class="hb-console"><div class="hb-controls">${controls.map(([label,lo,hi,step,initial,unit],i)=>Array.isArray(lo)?
  `<label>${label}<select id="knob-${i}">${lo.map((v,n)=>`<option value="${n}" ${n===hi?'selected':''}>${v}</option>`).join('')}</select></label>`:
  `<label><span>${label} <output id="knob-out-${i}">${initial} ${unit}</output></span><input type="range" aria-label="${label}" id="knob-${i}" min="${lo}" max="${hi}" step="${step}" value="${initial}"></label>`).join('')}</div><div class="hb-diagram" role="group" aria-label="실험 결과" aria-live="polite"></div></div></section>`
}
function benchResult(key,[a,b,c]){
 const violet='#584ada',teal='#077d73',ink='#243654';
 const text=(x,y,v,color=ink,size=15)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="650" fill="${color}" text-anchor="middle">${v}</text>`;
 const line=(x,y,X,Y,color,w=2,dash='none')=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash}"/>`;
 const dot=(x,y,color,r=6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white" stroke-width="2"/>`;
 const panel=(content,result)=>`<svg viewBox="0 0 400 182" aria-hidden="true">${content}</svg><p>${result}</p>`;
 if(key==='bringup'){
  const ap=Math.min(c,a?400:800),mcu=Math.min(ap,b?400:800);
  const bars=[['상위 요청',c,ink],['리눅스',ap,violet],['MCU',mcu,teal]].map(([n,v,col],k)=>{
   const y=34+k*54;
   return text(45,y+5,n)+line(97,y,321,y,'#dfe4f1',14)+(v?line(97,y,97+224*v/1200,y,col,14):'')+text(364,y+6,v,col,17)
  }).join('');
  return panel(bars,`목표 ${mcu} mrad를 적용합니다. ${mcu!==ap?'MCU가 범위를 한 번 더 줄입니다.':ap<c?'리눅스가 먼저 제한합니다.':'요청을 그대로 사용합니다.'}${a===b?' 두 설정은 같은 제품용입니다.':' 두 설정은 서로 다른 제품용입니다.'}`)
 }
 if(key==='realtime'){
  const p=t=>Math.min(800,4*Math.min(t,b-1)),x=t=>32+t*1.3,y=v=>150-v*.15;
  const curve=Array.from({length:261},(_,t)=>x(t)+','+y(p(t))).join(' ');
  return panel(line(32,150,378,150,ink)+line(32,30,370,30,'#bac3de',2,'5 6')+
  text(34,19,'800')+text(44,173,'0 ms')+text(355,173,'260 ms')+
  `<polyline points="${curve}" fill="none" stroke="${violet}" stroke-width="4"/>`+
  line(x(b),24,x(b),150,teal,2,'4 5')+text(x(b),17,b+' ms',teal)+dot(x(a),y(p(a)),ink,7),
  `${a>=b?'위치 유지 (HOLD)':p(a)===800?'목표 도달':'이동 중'} · ${p(a)} mrad. 1 ms에 4 mrad씩 움직이며 ${b} ms가 되는 순간부터 위치를 유지합니다.`)
 }
 if(key==='robot'){
  const end=q=>[64+Math.cos(q)*a*.34,92-Math.sin(q)*a*.34], [x,y]=end(b/1000),[u,v]=end(.6);
  const path=Array.from({length:101},(_,i)=>end(-.8+i*.016).join(',')).join(' ');
  const miss=2*a*Math.abs(Math.sin((600-b)/2000));
  return panel(line(29,92,190,92,'#bbc6dc')+line(64,18,64,164,'#bbc6dc')+
   `<polyline points="${path}" fill="none" stroke="#a9b5cc" stroke-width="2"/>`+
   line(64,92,u,v,teal,3,'5 5')+line(64,92,x,y,violet,7)+line(x,y,u,v,ink,2,'3 3')+dot(u,v,teal)+dot(x,y,violet)+dot(64,92,ink,9)+
   text(292,44,'목표 600 mrad',teal)+text(292,82,'현재 '+b+' mrad',violet)+text(292,133,miss.toFixed(2)+' mm',ink,25),
   `현재 끝점은 (${(a*Math.cos(b/1000)).toFixed(1)}, ${(a*Math.sin(b/1000)).toFixed(1)}) mm입니다. 목표점과의 거리는 ${miss.toFixed(2)} mm입니다.`)
 }
 const q=PLATFORM.quant[a], [ref,est,diff]=q.stats[b];
 const vals=Object.values(PLATFORM.quant).map(z=>z.stats[b][2]),max=Math.max(1,...vals);
 const bars=vals.map((v,i)=>{
  const x=36+41*i,height=100*v/max,col=i+2===a?violet:'#9aa5c5';
  return `<rect x="${x-12}" y="${140-height}" width="24" height="${Math.max(2,height)}" fill="${col}" rx="3"/>`+text(x,130-height,v,ink,13)+text(x,163,i+2,col,15)
 }).join('');
 return panel(text(193,16,'최대 명령 차이 (mrad) · 가로축은 비트 수',ink,14)+bars,`${a}비트 계수는 ${q.q}/${q.scale}입니다. 평균 절대 오차가 ${ref.toFixed(2)}에서 ${est.toFixed(2)} mrad로 바뀝니다. 같은 입력에 대한 명령 차이는 최대 ${diff} mrad입니다.`)
}
function bindExperiment(name){
 const box=$('.hb-experiment');
 const draw=()=>{
  const values=benches[name][2].map((c,i)=>{
   const value=Number($('#knob-'+i).value);
   const out=$('#knob-out-'+i);if(out)out.value=value+' '+c[5];return value
  });
  $('.hb-diagram',box).innerHTML=benchResult(name,values)
 };
 box.oninput=draw;box.onchange=draw;draw()
}
