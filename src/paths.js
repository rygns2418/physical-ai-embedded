// The two catalogues share a visual rhythm but never infer progress from each other.
function trackNext(project){
 const saved=project?state.lastPractice:state.lastLesson;
 const entries=project?keys:all,complete=k=>project?state.practiceDone[k]:state.done[k.id];
 const prev=saved&&entries.find(k=>project?k===Number(saved.slice(0,2)):k.id===saved.slice(0,5));
 const next=(prev&&!complete(prev)?prev:entries.slice(prev?entries.indexOf(prev)+1:0).find(k=>!complete(k)))||entries.find(k=>!complete(k))||prev||entries[0];
 const number=project?next:next.p,done=entries.filter(complete).length;
 const link=next===prev?saved:project?unitLink(next):next.id+'/theory';
 const title=project?BOOK[next].practical.name:next.l.title;
 const kind=project?'실습':'수업';
 return {number,done,max:entries.length,link,title,kind,active:project?pad(number):next.id,continued:!!prev||done>0,finished:done===entries.length}
}
const projectDomains=[
 ['임베디드 개발','STM32에 Zephyr를 이식하고 가상 ARM64 보드에서 리눅스를 부팅합니다. 두 보드가 목표 각도와 현재 각도를 주고받도록 연결합니다.'],
 ['로봇 제어','목표 좌표에서 두 관절의 각도를 구합니다. 현재 각도를 읽어 오차를 줄이는 제어기를 만들고 ROS 2로 움직임을 기록합니다.'],
 ['모방 학습과 배포','제어 기록으로 다음 명령을 예측하는 모델을 학습시킵니다. 모델을 ARM64에서 실행하고 기존 제어기와 경로 오차를 비교합니다.']
];
function projectOverview(){
 return `<dl class="path-domains">${projectDomains.map(([domain,action])=>`<div><dt>${esc(domain)}</dt><dd>${esc(action)}</dd></div>`).join('')}</dl>`
}
function catalogPage(name){
 const project=name==='practice',t=trackNext(project),[,title,intro]=sections[name];
 const tick=ico('circle-check');
 const row=(n,lesson)=>{
  const k=project?pad(n):slug(n,lesson),done=project?state.practiceDone[n]:state.done[k];
  const label=project?BOOK[n].practical.name:BOOK[n].lessons[lesson-1].title;
  const text=project?`<span class="path-task"><b>${esc(label)}</b><small id="task-${k}">${esc(BOOK[n].practical.summary)}</small></span>`:`<span>${esc(label)}</span>`;
  const attrs=project?` aria-label="실습 ${k} · ${esc(label)}${done?' · 완료':''}" aria-describedby="task-${k}"`:'';
  return `<a class="path-row${t.active===k?' is-next':''}" href="#${project?unitLink(n):k+'/theory'}"${attrs}><span>${k}</span> ${text}${done?'<span class="path-done" aria-label="완료">'+tick+'</span>':ico('chevron-right')}</a>`
 };
 const chapterList=n=>{
  const lessons=BOOK[n].lessons,count=lessons.filter((_,j)=>state.done[slug(n,j+1)]).length;
  return `<details class="path-unit" ${n===t.number?'open':''}><summary><span>${pad(n)}</span><b>${esc(BOOK[n].title)}</b><small>${count}/${lessons.length}</small>${ico('chevron-down')}</summary>
    <div>${lessons.map((_,j)=>row(n,j+1)).join('')}</div></details>`
 };
 const outline=pathways.map(([a,b,label],i)=>`<section class="path-group">
  <h3><span>${i+1}단계</span>${esc(project?stages[i][1]:label)}</h3>
  ${keys.filter(k=>a<=k&&k<=b).map(n=>project?row(n):chapterList(n)).join('')}
 </section>`).join('');
 return courseBar(name)+`<main tabindex="-1" id="co-main" class="path-index co-wrap">
  <div class="path-intro"><h1>${title}</h1><p>${intro}</p>${project?projectOverview():''}</div>
  <section class="path-continue" aria-label="${t.kind} 진도">
   <div class="path-meter"><span>${t.kind} 진도</span><b>${t.done} <span>/ ${t.max}</span></b></div>
   <progress aria-label="완료한 ${t.kind} 수" value="${t.done}" max="${t.max}"></progress>
   <div class="path-current"><div><span>${t.finished?'다시 보기':t.continued?'이어서 볼 '+t.kind:'첫 '+t.kind}　${t.active}</span><h2>${esc(t.title)}</h2></div>
   <a class="path-start" href="#${esc(t.link)}">${t.finished?'다시 보기':t.continued?'이어서 보기':t.kind+' 시작하기'}${ico('arrow-right')}</a></div>
   ${project?`<a class="path-material" href="#materials">${ico('layers')}프로젝트 준비물${ico('chevron-right')}</a>`:''}
  </section>
  <section class="path-outline" aria-label="${t.kind} 목차">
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
