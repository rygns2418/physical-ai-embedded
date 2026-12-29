// Test pure render functions, with no network, browser or personal data.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const input=require('../work/curriculum.json'),read=name=>fs.readFileSync('src/'+name+'.js','utf8');
const ctx={...input,console,fsLayout:fs.readFileSync('src/layout.html','utf8'),document:{querySelector:()=>null},localStorage:{getItem:()=>null}};
const script=read('experiments')+'\n'+read('paths')+'\n'+read('capstone')+'\n'+read('bench')+'\n'+read('handbook')+'\n'+read('portfolio')+'\n'+read('prep')+'\n'+read('course')+'\n'+read('visuals')+'\n'+read('studio')+'\n'+read('reader').split("document.addEventListener('click'")[0]+String.raw`
const noExternal=(s,label)=>{
 const pattern=/data-do="(?:platform|starter|dl|saveDesign|field|portfolio)"|data-dl=|href="#(?:practice|materials|integration|virtual|projects|plan|[0-9-]+\/(?:field|study|optional|portfolio))|(?:^|\s)(?:sudo |apt install |pip install |west build |arm-none-eabi-gcc |bash build\.sh|python3 check\.py|git clone |qemu-system-)|student\/platform|platform\/linux\/|exercises\/\d\d\/|[^\s]+\.zip\b/;
 const hit=s.match(pattern);check(!hit,label+' requires project materials '+hit?.[0])
};
let scenes=0, tests=0, labViews=0;
const check = (ok,name)=>{if(!ok)throw Error(id+' '+name)};
for(let p=1;p<=18;p++){
 part=p; chapter=BOOK[p];const f=FIELD[p],d=DEEP[p];id=String(p);
 check(chapter.connection?.length===4&&chapter.connection.every(x=>x.length>6),'chapter continuity');
 const current=chapter.practical,note=PLATFORM.study[p];
 const n=stageIndex(routeFor(p)[0]),task=PLATFORM.tasks[routeFor(p)[0]];
 const [first,last]=pathways[n];
 check(task.unit>=first&&task.unit<=task.checked&&task.checked<=last,'invalid task order');
 check(BOOK[task.checked].practical.commands.includes('python3 check.py '+(n+1)),'wrong checker unit');
 check(BOOK[task.unit].practical.plan.includes(task.file.split('/').at(-1)),'wrong assignment unit');
 check(note.title&&note.html.includes('<h3>')&&note.html.includes('터미널에서 실행')&&note.html.includes('href="https://'),'study content');
 check(['environment','name','summary','previous','plan','commands','result'].every(key=>current[key]?.trim()),'empty main lab');
 check(!/NUCLEO.*LED|qemu_cortex_m3/.test(current.commands),'unrelated exercise in primary course');
 const h=chapter.seminar;
 check(h&&h.sections.length>=4&&h.dialog.length>=3&&h.sources.every(x=>x.length===3&&x[1].startsWith('https://'))&&h.sources.length>=2,'seminar data');
 check(!/undefined|\[object Object\]/.test(seminar())&&seminar().includes('data-ix="sem"'),'seminar panel');
 noExternal(seminar(),'seminar');
 const a=chapter.principle;
 check(a&&a.intro===chapter.intro&&a.check.length===2&&[a.core,a.example,a.next,...a.check].every(x=>x&&x.trim()),'chapter content');
 check(f&&d&&d.at>=1&&d.at<=chapter.lessons.length&&d.title&&d.intro&&d.body.length>=3&&typeof d.sample==='string'&&d.read&&d.link.length===2,'extra');
 for(idx=1;idx<=chapter.lessons.length;idx++){
  lesson=chapter.lessons[idx-1];id=slug(p,idx);
  check(head().includes('<span class="lesson-subject">'+esc(lesson.topic)+'</span>'+esc(lesson.title)),'subject and explanation in lesson '+id);
  const [dest,body]=lesson.connection;
  check(all.some(x=>x.id===dest&&x.p!==p)&&body.length>=28,'lesson connection');
  for(const fn of [theory,lab,quiz]){
   mode=fn.name;state.last=id+'/'+mode;const s=head()+fn();
   // 17-08 explicitly teaches how NaN compares with finite model outputs.
   check(!/undefined|NaN|\[object Object\]/.test(id==='17-08'?s.replaceAll('NaN과',''):s),'invalid text '+fn.name);
   check(!/<button\b[^>]*>(?:(?!<\/button>)[\s\S])*?<button\b/.test(s),'nested buttons');
   noExternal(s,fn.name);
   if(fn===theory)check(s.includes('href="#'+dest+'/theory"'),'connection links');
   if(fn===lab)check(!s.includes('id="field"')&&!s.includes('id="study"')&&!s.includes('id="optional"')&&!s.includes(esc(current.commands)),'project mixed into example');
   if(fn===lab)check(s.includes('data-ix="alt"')===!!alternateInteractive[id]&&(!alternateInteractive[id]||s.includes(esc(alternateInteractive[id].heading))),'preserve comparison '+id);
   if(fn===lab)check(s.includes('data-ix="act"')&&s.includes('data-ix-value')&&s.includes('data-ix-reset')&&s.indexOf('data-ix="act"')<s.indexOf('id="code-example"')&&s.includes('<details class="panel stack lab" id="code-example">'),'immediate experiment, optional Python');
   if(fn===theory&&idx===1)check(s.includes(chapter.connection[0]),'chapter opening');
   if(fn===quiz&&idx===8)check(s.includes('풀이와 설계 이유')&&s.includes('href="#'+id+'/design"')&&s.includes(p===18?'이론 수업 목차':'다음 수업'),'close chapter without project');
   if(fn===theory)check(s.includes('class="panel stack principle"')===(idx===1),'principle');
   if(fn===quiz)check(s.includes('class="panel stack review"')===(idx===chapter.lessons.length),'review');
   if(fn===theory)check(s.includes('id="deep"')===(d.at===idx),'missing deep');
   if(fn===lab)check(s.includes('id="editor"')&&s.includes('data-ix-value')&&s.includes('id="design-editor"')===(idx===8)&&s.includes('id="run-design"')===(idx===8)&&s.includes('id="run-cart"')===(p===18&&idx===8),'missing lab');
   if(fn===lab)check(!s.includes('id="portfolio"')&&!s.includes('data-record="data"')&&s.includes('id="run-pipeline"')===(p===18&&idx===8),'portfolio');
   if(fn===quiz)check((s.match(/data-answer=/g)||[]).length===4,'choices');
   scenes++;
  }
  const fieldView=field();
  check(!/undefined|\[object Object\]/.test(fieldView),'main lab HTML');
  check(!fieldView.includes('id="editor"')&&!fieldView.includes('design-editor')&&!fieldView.includes('이 수업 완료'),'lab independent of example');
  check(fieldView.includes('href="#integration/inspect"')===(p===18),'inspection link');
  check(fieldView.includes('id="study"')&&fieldView.includes(esc(note.title))&&fieldView.includes(note.html)&&!fieldView.includes('lesson-block-'),'study visible');
  check(fieldView.includes(esc(current.name))&&fieldView.includes(rich(current.summary,new Set()))&&fieldView.includes(esc(current.commands))&&fieldView.includes('id="optional"')&&fieldView.includes('href="#'+routeFor(p)[0]+'"'),'main lab contents');
  check(fieldView.includes('data-todo="')===(task.unit===p),'show TODO only once');
  if(task.unit===p)check(fieldView.includes(task.file)&&fieldView.includes(esc(task.blank))&&fieldView.includes(esc(task.answer)),'consistent task');
  check(fieldView.includes('id="portfolio"')&&fieldView.includes('data-record="data"')&&fieldView.includes('심화 과제')&&fieldView.includes('href="#'+id+'/field"'),'return from explanation');
  check(labFoot().includes('data-do="completeField"')&&labFoot().includes('#'+(p===18?'integration':unitLink(p+1))),'lab progression');
  if(idx===1)labViews++;
  check(relative(0).id===id,'current');check(relative(1)?.id===all[(p-1)*8+idx]?.id,'next');check(relative(-1)?.id===all[(p-1)*8+idx-2]?.id,'prev');
  for(let q=0;q<4;q++){
   state.quiz[id]=q;
   check((quiz().match(/class="choice right"/g)||[]).length===1,'answer');
  }
 }
 const [, ,lo,hi,step]=labs[p];
 for(let n=lo;n<=hi;n+=Math.max(step,Math.round((hi-lo)/400))){
  const result=visual(p,n).join(' ')+simulate(p,n);
  check(!/NaN|undefined|Infinity/.test(result),'graphic '+n);tests++;
 }
}
for(let k=0;k<2;k++)for(let v=0;v<=100;v+=5){
 configs[10]=k;
 const result=visual(10,v)[1], values=delays(v,k);
 check(result.includes('>'+Math.max(...values)+'µs')&&result.includes('초과 '+values.filter(x=>x>1000).length+'건'),'tail / max mismatch')
}
check(crc16([49,50,51,52,53,54,55,56,57])===0x4B37,'CRC test vector');
check(visual(5,50)[1].includes('만료')&&visual(5,60)[1].includes('만료')&&visual(5,65)[1].includes('유효'),'timeout test');
check(clean({version:1,done:{'01-06':true},notes:{'16-05':'본문'}}).notes['16-05']==='본문','import legacy');
check(clean({version:1,solutions:{1:'def solve()'},passed:{1:true}}).passed[1],'import design');
state.records[1]={design:'test draft </textarea>',data:'8 ms'};
check(clean(JSON.parse(JSON.stringify(state))).records[1].data==='8 ms','portfolio backup');
check(recordedChapters().join()==='1'&&experimentReport([1]).includes('8 ms')&&!experimentReport([2]).includes('test draft'),'portfolio report');
state.records={};
state=clean({version:1,controls:{'01-01':800,'01-02':1.8,'14-08':100,'sem-12':1.25,'not-a-lesson':90}});
check(Object.keys(state.controls).length===2&&state.controls['01-01']===800&&state.controls['sem-12']===1.25,'restore experiment controls');
state=newState();
for(const [n,controls] of Object.entries(benches)){
 for(const direction of [1,2]){
  const v=controls[2].map(row=>Array.isArray(row[1])?row[1].length-direction:row[direction]);
  check(!/undefined|NaN|Infinity/.test(benchResult(n,v)),'bench '+n)
 }
}
check(benchResult('robot',[250,400]).includes('49.92')&&benchResult('realtime',[150,150]).includes('596'),'reference outputs');
for(const name of Object.keys(sections)){
 const page=workbook(name);
 check(!page.includes('[object Object]')&&page.includes('co-main')&&!page.includes('undefined')&&(['projects','practice','syllabus'].includes(name)||PLATFORM.pages[name].html.length>1400),'workbook '+name)
}
check(PLATFORM.trace.every(r=>r.length===65&&r[32][2]>0),'traces');
for(const tab of ['field','optional','study','portfolio'])check(modeFor(tab)==='field','dedicated field mode');
for(const tab of ['lab','design','pipeline'])check(modeFor(tab)==='lab','example routes');
const unitTabs=fsLayout.matchAll(/role="tab" data-mode="(.*?)".*?<\/span>([^<]+)/g);
check([...unitTabs].map(m=>m[1]+m[2]).join()===['theory이론','lab개념 실험','quiz퀴즈','seminar심화'].join(),'lesson tabs');
const labRecords={version:1,practiceDone:{1:true,2:false,7:'yes',25:true},done:{'02-01':true},solutions:{1:'return 1'},passed:{1:true}};
const loaded=clean(labRecords);
check(Object.keys(loaded.practiceDone).join()==='1'&&loaded.done['02-01']&&loaded.passed[1],'keep course records separate');
check(Object.keys(clean({version:1,tasks:{'05-010':true}}).practiceDone).length===0,'legacy task flags never complete a unit');
state.practiceDone=loaded.practiceDone;
check(completedLabs()===1&&trackNext(true).link==='02-01/field'&&trackNext(false).link==='01-01/theory','resume next lab');
state.practiceDone=Object.fromEntries(keys.map(k=>[k,true]));
check(completedLabs()===18&&trackNext(true).finished&&!trackNext(false).finished,'finish just projects');
state.practiceDone={};
for(const [q,route] of [['05단원 실습','05-01/field'],['제퍼 포팅','05-01/field'],['코드 예제','01-01/lab'],['개념 실험','01-01/lab'],['설계 프로젝트','practice'],['설계 과제','01-08/design'],['선택 실습','01-01/optional'],['05단원 결과 해설','05-01/study'],['실습편','practice']]){
 const page=searchBook(q);
 check(page.includes('data-go="'+route+'"'),'missing search result '+q)
}
check(!searchBook('단원 실습').includes('/lab"')&&!searchBook('코드 예제').includes('/field"'),'disjoint names');
const intro=courseIntro(), designHome=workbook('projects'), practiceHome=workbook('practice');
for(let p=1;p<=18;p++)for(const page of [practiceHome,workbook(routeFor(p)[0])]){
 check(page.includes('href="#'+slug(p,1)+'/field"'),'missing main lab '+p)
}
check(rich('실시간 운영체제(RTOS)').includes('class="term-bracket"'),'keep acronym and parentheses together');
check(BOOK[1].lessons[6].lab.title.includes('16비트')&&BOOK[4].lessons[6].title.includes('온도')&&BOOK[4].lessons[6].title.includes('전압'),'experiment titles match their scope');
check(new Set(all.map(({l})=>l.lab.title)).size===all.length,'individual Python headings');
check(new Set(all.map(({l})=>l.topic)).size===all.length,'individual technical subjects');
check(searchBook('제퍼 포팅').includes('data-go="zephyr"')&&searchBook('Cortex-M 펌웨어 설계').includes('data-go="firmware"'),'find a design stage by engineering discipline');
const outcomes=intro.split('class="co-goals">')[1].split('</section>')[0];
for(const id of ['04-07','05-05','12-06','18-05']){
 check(outcomes.includes('href="#'+id+'/lab"')&&all.some(l=>l.id===id),'outcome opens a real experiment '+id);
}
check(!/\/field|#materials|data-do=/.test(outcomes),'try learning outcomes in the browser');
for(const doc of [...Object.values(PLATFORM.pages),...Object.values(PLATFORM.study)]){
 const html=doc.html;
 check((html.match(/<td\b/g)||[]).length===(html.match(/class="column-label"/g)||[]).length,'mobile table header');
}
check(BOOK[5].practical.plan.includes('on_tick')&&BOOK[5].practical.summary.includes('포팅')&&BOOK[5].practical.summary.includes('1 ms'),'porting has specific steps');
const syllabus=workbook('syllabus');
const kept=clean({version:1,controls:{'12-04':1.7,'core-12-04':2,'12-07':.4,'core-12-07':7}});
check(kept.controls['12-04']===1.7&&kept.controls['core-12-04']===2&&kept.controls['12-07']===.4&&kept.controls['core-12-07']===7,'remember exercise and comparison separately');
check((syllabus.match(/class="path-focus"/g)||[]).length===keys.length,'all chapter summaries visible');
for(const k of keys)check(syllabus.includes('<span class="path-focus">'+esc(BOOK[k].connection[0])+'</span>'),'missing chapter context '+k);
check(new Set(all.map(({l})=>l.title)).size===144&&new Set(all.map(({l})=>l.goal)).size===144,'individual titles and goals');
for(const {l,id} of all){
 check(l.topic&&l.title!==l.topic&&syllabus.includes('<span class="path-concept"><b>'+esc(l.topic)+'</b><small>'+esc(l.title)+'</small>'),'lesson context '+id);
}
for(const [query,route] of [['링커 스크립트와 메모리 배치','03-02'],['TF-A와 단계별 초기화','06-02'],['비례 제어','12-04'],['폐루프 극점과 한 샘플 지연','12-07'],['경사하강법','16-07']]){
 check(searchBook(query).includes('data-go="'+route+'/theory"'),'technical search '+query);
}
check(keepMeasureTogether('1ms 25 MHz 0.10 rad/s 5mm 50mrad')==='1\u00a0ms 25\u00a0MHz 0.10\u00a0rad/s 5\u00a0mm 50\u00a0mrad','measure spacing');
check(keepMeasureTogether('pin1s uart_2M 1s.txt 0x0B I2C')==='pin1s uart_2M 1s.txt 0x0B I2C'&&rich(String.fromCharCode(96)+'20ms'+String.fromCharCode(96))==='<code>20ms</code>','identifiers and code are unchanged');
check(rich('피드포워드와 워드').includes('data-term="피드포워드"')&&!rich('피드포워드').includes('data-term="워드"')&&rich('비정렬 접근').includes('data-term="비정렬"')&&!rich('탈정렬').includes('data-term='),'glossary only marks complete words');
check(!rich('probe.py').includes('data-term')&&rich('포팅').includes('data-term="포팅"'),'glossary shortcut outside file names');
for(const [i,stage] of stages.entries()){
 check(practiceHome.includes('<a class="stage-link" href="#'+stage[0]+'">'+esc(stage[1])),'stage title opens guide '+i);
 check(workbook(stage[0]).includes('<h1>'+esc(stage[1])+'</h1>')&&designHome.includes('<h3>'+esc(stage[1])+'</h3>'),'same domain on every surface '+i);
 check(searchBook(stage[1]).includes('data-go="'+stage[0]+'"'),'stage lookup '+i);
 check(practiceHome.includes(esc(keepMeasureTogether(stage[2])))&&syllabus.includes(esc(keepMeasureTogether(pathways[i][3]))),'stage context '+i);
}
for(const key of ['name','summary']){
 check(new Set(keys.map(k=>BOOK[k].practical[key])).size===18,'distinct practical '+key);
}
for(const k of keys){
 const task=BOOK[k].practical;
 const guide=k===18?'integration':routeFor(k)[0];
 check(PLATFORM.pages[guide].toc.includes('실습 '+pad(k)+' · '+task.name),'same lab names in project and working guide '+k);
 check(practiceHome.includes('aria-label="실습 '+pad(k)+' · '+esc(task.name)),'readable lab label '+k);
 check(practiceHome.includes('aria-describedby="task-'+pad(k)+'"')&&practiceHome.includes('<b>'+esc(task.name)+'</b><small id="task-'+pad(k)+'">'+esc(keepMeasureTogether(task.summary))+'</small>'),'catalogue matches task '+k);
}
check(projectDomains.length===3&&projectDomains.every(([name,desc])=>practiceHome.includes(esc(name))&&practiceHome.includes(esc(keepMeasureTogether(desc))))&&!syllabus.includes('class="path-domains"'),'project overview');
check((practiceHome.match(/class="path-row/g)||[]).length===18&&(syllabus.match(/class="path-row/g)||[]).length===144,'one entry per task');
check(!/전체 실습|설계표|순서표|6단계 종합|보드가 없|#plan|#virtual|#projects|ZIP|\/study|\/optional|\/theory|\/lab/.test(practiceHome),'project entry clutter');
check(!/#materials|\/field|\/portfolio|설치하|ZIP/.test(syllabus),'lesson entry clutter');
check([...intro.matchAll(/<nav aria-label="과정 둘러보기">([\s\S]*?)<\/nav>/g)][0][1].replace(/<[^>]*>/g,'')==='과정 소개이론 수업설계 프로젝트','navigation');
const inspection=scheduleTable([[24,4.32,11.046,.08,10.924,.36],[36,5.76,7.487,.08,7.369,.363],[48,7.2,5.724,.08,5.606,.36],[60,null]],24,true);
check(inspection.includes('<b>36회</b>')&&inspection.includes('관절 범위 벗어남')&&inspection.includes('11.046')&&workbook('integration').includes('id="ds-inspect"'),'inspection path');
check(BOOK[5].practical.commands.includes('axis_f103')&&BOOK[6].practical.commands.includes('chain.sh'),'target continuity');
check(practiceHome.includes('#materials')&&workbook('materials').includes('#plan')&&designHome.includes('#integration'),'supplements');
check(stages.length===pathways.length&&designHome.includes('2축 로봇 팔 제어 시스템'),'design syllabus');
for(const [i,[key]] of stages.entries()){
 const guide=workbook(key);
 check(guide.includes('href="#'+(stages[i+1]?.[0]||'integration')+'"')&&designHome.includes('#'+key)&&practiceHome.includes(stages[i][1]),'design route '+key);
 const [a,b]=pathways[i];
 for(let p=a;p<=b;p++)check(routeFor(p)[0]===key&&guide.includes('#'+slug(p,unitDesign[p][0])+'/theory'),'chapter to project '+p)
}
for(const mode of ['control','edge'])for(let i=0;i<108;i++){
 const frame=cycleFrame(mode,i);
 const r=PLATFORM.arm[mode][i],before=i?PLATFORM.arm[mode][i-1].slice(5,7):[0,0];
 check(frame.includes(before.join(', ')+' mrad')&&frame.includes('C '+(i*2+1)+' '+r[3]+'    D '+(i*2+2)+' '+r[4])&&frame.includes(r.slice(5,7).join(', ')+' mrad'),'signal '+mode+' '+i);
 check(!cycleFrame(mode,i,{...PLATFORM.arm}).includes('MCU에 보낸'),'simulated signals');
 check(!/NaN|undefined|Infinity/.test(armView(mode,i,false).join('')),'arm trace '+mode+' '+i)
}
check(cycleFrame('edge',47).includes('G 48 235000 120000 -141 21\nA 48 -81 18')&&cycleFrame('edge',47).includes('-111, 21 mrad'),'walkthrough');
check(armView('edge',107,false)[1].includes('0.520'),'QEMU endpoint');
for(const page of [designHome,intro])check(!/통신이 끊긴 제어기|네 가지 프로젝트|프로젝트 4개/.test(page),'old list');
for(const name of ['python','vm','board']) {
 state.materialTrack=name;
 check(supplyList().includes('Python 3.10')===(name!=='web'),'materials '+name);
}
for(const html of [intro,...Object.keys(sections).map(workbook)]){
 for(const match of html.matchAll(/<a [^>]*href="#([^"]+)"/g)){
  const h=match[1];check(courseHashes.includes(h)||Object.hasOwn(sections,h)||all.some(v=>v.id===h.split('/')[0]),'dead link '+h);
 }
}
for(const n of keys){
 const a=BOOK[n].evidence;
 check(['artifact','build','measure','extend','question'].every(k=>a[k]?.trim())&&field().includes('id="portfolio"'),'portfolio link '+n)
}
check(intro.includes('0 to 100')&&intro.includes('co-basics')&&intro.includes('co-thread')&&intro.includes('임베디드 기초부터')&&!intro.includes('피지컬 AI의 작동 원리'),'foundations');
check(pathways.flatMap(([a,b])=>keys.filter(p=>p>=a&&p<=b)).join()===keys.join(),'chapter order');
for(const [a,b,name,lead,lab] of pathways){
 const sample=all.find(x=>x.id===lab);
 check(sample&&sample.p>=a&&sample.p<=b&&groups[a].includes(name),'course section '+name);
}
check(workbook('materials').includes('NUCLEO-F103RB')&&workbook('materials').includes('가상 MCU')&&!intro.includes('실물 MCU는 선택 사항'),'primary hardware');
check(pathways.length===6&&intro.includes('18개 단원')&&intro.includes('144개 수업'),'overview');
for(const {id:lid} of all)check(syllabus.includes('href="#'+lid+'/theory"'),'syllabus '+lid);
for(const p of keys){
 for(const suffix of ['field','study','optional','design','portfolio','lab','quiz','seminar','theory']){
  const project=fieldPages.includes(suffix),last=slug(p,5)+'/'+suffix;
  state=clean({version:1,last,visited:true});
  check(trackNext(project).link===last&&trackNext(!project).link!==last,'legacy resume '+last);
  check(workbook(project?'practice':'syllabus').includes('href="#'+last+'"'),'matching path resume link');
 }
}
state=clean({version:1,last:'11-05/quiz',lastLesson:'11-05/quiz',lastPractice:'05-01/study',visited:true});
check(trackNext(false).link==='11-05/quiz'&&trackNext(true).link==='05-01/study','independent resume');
state.done['11-05']=true;state.practiceDone[5]=true;
check(trackNext(false).link==='11-06/theory'&&trackNext(true).link==='06-01/field','independent next');
state=newState();
const outdated=/본 실습|실습편|브라우저 실습|설계 과제|설계 문제|종합 프로젝트|선택 실습|실습용 ZIP|완성 예제 ZIP|실습 탭|실습 해설/;
for (const page of [intro,practiceHome,designHome,field(),lab(),...Object.keys(sections).map(workbook)])check(!outdated.test(page),'old terms '+page.match(outdated)?.[0]);
check(scenes===432&&labViews===18&&total===144,'counts');
console.log(labViews+' unit labs, '+scenes+' views, '+tests+' chart positions, 576 answer cases passed');
`;
vm.runInNewContext(script,ctx,{timeout:20000});
