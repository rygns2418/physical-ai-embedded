// The two catalogues share a visual rhythm but never infer progress from each other.
function trackNext(project){
 const saved=project?state.lastPractice:state.lastLesson;
 const entries=project?keys:all,complete=k=>project?state.practiceDone[k]:state.done[k.id];
 const prev=saved&&entries.find(k=>project?k===Number(saved.slice(0,2)):k.id===saved.slice(0,5));
 const next=(prev&&!complete(prev)?prev:entries.slice(prev?entries.indexOf(prev)+1:0).find(k=>!complete(k)))||entries.find(k=>!complete(k))||prev||entries[0];
 const number=project?next:next.p,done=entries.filter(complete).length;
 const link=next===prev?saved:project?unitLink(next):next.id+'/theory';
 const title=project?BOOK[next].practical.name:next.l.topic;
 const kind=project?'실습':'수업';
 return {number,done,max:entries.length,link,title,kind,active:project?pad(number):next.id,continued:!!prev||done>0,finished:done===entries.length}
}
const projectDomains=[
 ['임베디드 시스템','STM32에서는 Zephyr의 타이머로 1 ms마다 관절의 위치를 갱신합니다. PC에서는 QEMU로 ARM64 가상 보드를 구성해 리눅스를 실행합니다. PC가 40 ms마다 보내는 목표 각도를 리눅스가 허용 범위 안으로 조정해 STM32에 전달합니다.'],
 ['로봇 제어','역기구학으로 팔 끝의 좌표를 두 관절의 목표 각도로 바꾸고, 각 관절에 비례 제어를 적용합니다. 목표가 30°이고 현재 각도가 20°라면 남은 10°의 65%를 반영해 다음에는 26.5°를 요청합니다. ROS 2로 두 관절의 상태를 받아 팔 끝의 궤적을 복원합니다.'],
 ['모방 학습과 배포','기존 제어기로 81개 목적지에 대한 시연을 기록합니다. 목표 좌표와 직전 관절 각도를 입력으로, 두 관절에 보낸 명령을 정답으로 삼아 모델을 학습시킵니다. 모델을 ARM64 리눅스에서 실행해 기존 제어기와 같은 경로를 따라가며 이동 중 오차와 도착 오차를 비교합니다.']
];
function projectOverview(){
 return `<dl class="path-domains">${projectDomains.map(([domain,action])=>`<div><dt>${esc(domain)}</dt><dd>${esc(keepMeasureTogether(action))}</dd></div>`).join('')}</dl>`
}
function catalogPage(name){
 const project=name==='practice',t=trackNext(project),[,title,intro]=sections[name];
 const tick=ico('circle-check');
 const row=(n,lesson)=>{
  const k=project?pad(n):slug(n,lesson),done=project?state.practiceDone[n]:state.done[k];
  const label=project?BOOK[n].practical.name:BOOK[n].lessons[lesson-1].title;
  const text=project?`<span class="path-task"><b>${esc(label)}</b><small id="task-${k}">${esc(keepMeasureTogether(BOOK[n].practical.summary))}</small></span>`:`<span class="path-concept"><b>${esc(BOOK[n].lessons[lesson-1].topic)}</b><small>${esc(label)}</small></span>`;
  const attrs=project?` aria-label="실습 ${k} · ${esc(label)}${done?' · 완료':''}" aria-describedby="task-${k}"`:'';
  return `<a class="path-row${t.active===k?' is-next':''}" href="#${project?unitLink(n):k+'/theory'}"${attrs}><span>${k}</span> ${text}${done?'<span class="path-done" aria-label="완료">'+tick+'</span>':ico('chevron-right')}</a>`
 };
 const chapterList=n=>{
  const lessons=BOOK[n].lessons,count=lessons.filter((_,j)=>state.done[slug(n,j+1)]).length;
  return `<details class="path-unit" ${n===t.number?'open':''}><summary><span>${pad(n)}</span> <b>${esc(BOOK[n].title)} <span class="path-focus">${esc(BOOK[n].connection[0])}</span></b><small>${count}/${lessons.length}</small>${ico('chevron-down')}</summary>
    <div>${lessons.map((_,j)=>row(n,j+1)).join('')}</div></details>`
 };
 const outline=pathways.map(([a,b,label],i)=>`<section class="path-group">
  <h3><span>${i+1}단계</span>${project?`<a class="stage-link" href="#${stages[i][0]}">${esc(stages[i][1])}${ico('arrow-right')}</a>`:esc(label)}</h3>
  <p class="path-purpose">${esc(keepMeasureTogether(project?stages[i][2]:pathways[i][3]))}</p>
  ${keys.filter(k=>a<=k&&k<=b).map(n=>project?row(n):chapterList(n)).join('')}
 </section>`).join('');
 return courseBar(name)+`<main tabindex="-1" id="co-main" class="path-index co-wrap">
  <div class="path-intro"><h1>${title}</h1><p>${intro}</p></div>
  <section class="path-continue" aria-label="${t.kind} 진도">
   <div class="path-meter"><span>${t.kind} 진도</span><b>${t.done} <span>/ ${t.max}</span></b></div>
   <progress aria-label="완료한 ${t.kind} 수" value="${t.done}" max="${t.max}"></progress>
   <div class="path-current"><div><span>${t.finished?'다시 보기':t.continued?'이어서 볼 '+t.kind:'첫 '+t.kind}　${t.active}</span><h2>${esc(t.title)}</h2></div>
   <a class="path-start" href="#${esc(t.link)}">${t.finished?'다시 보기':t.continued?'이어서 보기':t.kind+' 시작하기'}${ico('arrow-right')}</a></div>
   ${project?`<a class="path-material" href="#materials">${ico('layers')}프로젝트 준비물${ico('chevron-right')}</a>`:''}
  </section>
  <section class="path-outline" aria-label="${t.kind} 목차">
   ${project?projectOverview():''}
   <div class="path-tools"><h2>${t.kind} 목차</h2>${project?'':`<button type="button" id="co-expand" aria-expanded="false">모두 펼치기</button>`}</div>
   ${outline}
   ${project?`<a class="path-final" href="#integration">${ico('layers')}최종 결과 비교<span>로봇 팔의 두 경로 살펴보기</span>${ico('arrow-right')}</a>`:''}
  </section>
 </main>`
}
function bindCatalog(){
 const parts=$$('.path-unit'),button=$('#co-expand');
 const reflect=()=>{const open=parts.every(el=>el.open);button.textContent=open?'모두 접기':'모두 펼치기';button.setAttribute('aria-expanded',String(open))};
 parts.forEach(el=>el.ontoggle=reflect);
 button.onclick=()=>{const open=!parts.every(el=>el.open);parts.forEach(el=>el.open=open);reflect()};
}
