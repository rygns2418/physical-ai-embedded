// Test pure render functions, with no network, browser or personal data.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const input=require('../work/curriculum.json'),read=name=>fs.readFileSync('src/'+name+'.js','utf8');
const ctx={...input,console,document:{querySelector:()=>null},localStorage:{getItem:()=>null}};
const script=read('capstone')+'\n'+read('bench')+'\n'+read('handbook')+'\n'+read('portfolio')+'\n'+read('prep')+'\n'+read('course')+'\n'+read('visuals')+'\n'+read('studio')+'\n'+read('reader').split("document.addEventListener('click'")[0]+String.raw`
let scenes=0, tests=0;
const check = (ok,name)=>{if(!ok)throw Error(id+' '+name)};
for(let p=1;p<=18;p++){
 part=p; chapter=BOOK[p];const f=FIELD[p],d=DEEP[p];id=String(p);
 check(chapter.connection?.length===4&&chapter.connection.every(x=>x.length>6),'chapter continuity');
 const current=chapter.practical,note=PLATFORM.study[p];
 check(note.title&&note.html.includes('<h3>')&&note.html.includes('터미널에서 실행')&&note.html.includes('href="https://'),'study content');
 check(['environment','name','previous','plan','commands','result'].every(key=>current[key]?.trim()),'empty main lab');
 check(!/NUCLEO.*LED|qemu_cortex_m3/.test(current.commands),'unrelated exercise in primary course');
 const h=chapter.seminar;
 check(h&&h.sections.length>=4&&h.dialog.length>=3&&h.sources.every(x=>x.length===3&&x[1].startsWith('https://'))&&h.sources.length>=2,'seminar data');
 check(!/undefined|\[object Object\]/.test(seminar()),'seminar panel');
 const a=chapter.principle;
 check(a&&a.intro===chapter.intro&&a.check.length===2&&[a.core,a.example,a.next,...a.check].every(x=>x&&x.trim()),'chapter content');
 check(f&&d&&d.at>=1&&d.at<=chapter.lessons.length&&d.title&&d.intro&&d.body.length>=3&&typeof d.sample==='string'&&d.read&&d.link.length===2,'extra');
 for(idx=1;idx<=chapter.lessons.length;idx++){
  lesson=chapter.lessons[idx-1];id=slug(p,idx);
  const [dest,body]=lesson.connection;
  check(all.some(x=>x.id===dest&&x.p!==p)&&body.length>=28,'lesson connection');
  for(const fn of [theory,lab,quiz]){
   const s=head()+fn();
   // 17-08 explicitly teaches how NaN compares with finite model outputs.
   check(!/undefined|NaN|\[object Object\]/.test(id==='17-08'?s.replaceAll('NaN과',''):s),'invalid text '+fn.name);
   check(!/<button\b[^>]*>(?:(?!<\/button>)[\s\S])*?<button\b/.test(s),'nested buttons');
   if(fn!==quiz)check(s.includes('href="#'+dest+'/theory"')&&s.includes('href="#'+dest+'/lab"'),'connection links');
   if(fn===lab)check(s.includes('href="#integration/inspect"')===(p===18),'inspection link');
   if(fn===lab)check(s.includes('id="study"')&&s.includes(esc(note.title))&&s.includes(note.html)&&!s.includes('lesson-block-'),'study visible');
   if(fn===lab)check(s.includes(esc(current.name))&&s.includes(esc(current.commands))&&s.includes('id="optional"')&&s.includes('href="#'+routeFor(p)[0]+'"'),'main lab contents');
   if(fn===theory&&idx===1)check(s.includes(chapter.connection[0]),'chapter opening');
   if(fn===quiz&&idx===8)check(s.includes('풀이와 설계 이유')&&s.includes('href="#'+(p===18?'integration':slug(p+1,1)+'/theory')+'"'),'chapter close');
   if(fn===theory)check(s.includes('class="panel stack principle"')===(idx===1),'principle');
   if(fn===lab)check(s.includes('id="portfolio"')&&s.includes('data-record="data"')&&s.includes('id="run-pipeline"')===(p===18),'portfolio');
   if(fn===quiz)check(s.includes('class="panel stack review"')===(idx===chapter.lessons.length),'review');
   if(fn===theory)check(s.includes('id="deep"')===(d.at===idx),'missing deep');
   if(fn===lab)check(s.includes('id="editor"')&&s.includes('id="field"')&&s.includes('id="ctrl"')&&s.includes('id="design-editor"')&&s.includes('id="run-design"')&&(p!==18||s.includes('id="run-cart"')),'missing lab');
   if(fn===lab)check(s.includes('id="portfolio"')&&s.includes('data-record="data"')&&s.includes('id="run-pipeline"')===(p===18),'portfolio');
   if(fn===quiz)check((s.match(/data-answer=/g)||[]).length===4,'choices');
   scenes++;
  }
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
for(const [n,controls] of Object.entries(benches)){
 for(const direction of [1,2]){
  const v=controls[2].map(row=>Array.isArray(row[1])?row[1].length-direction:row[direction]);
  check(!/undefined|NaN|Infinity/.test(benchResult(n,v)),'bench '+n)
 }
}
check(benchResult('robot',[250,400]).includes('49.92')&&benchResult('realtime',[150,150]).includes('596'),'reference outputs');
for(const name of Object.keys(sections)){
 const page=workbook(name);
 check(!page.includes('[object Object]')&&page.includes('co-main')&&!page.includes('undefined')&&(['projects','practice'].includes(name)||PLATFORM.pages[name].html.length>1400),'workbook '+name)
}
check(PLATFORM.trace.every(r=>r.length===65&&r[32][2]>0),'traces');
const intro=courseIntro(), designHome=workbook('projects'), practiceHome=workbook('practice');
for(let p=1;p<=18;p++)for(const page of [intro,practiceHome,workbook(routeFor(p)[0])]){
 check(page.includes('href="#'+slug(p,1)+'/field"'),'missing main lab '+p)
}
for(let p=1;p<=18;p++)check(practiceHome.includes('href="#'+slug(p,1)+'/study"'),'main lab study '+p);
const inspection=scheduleTable([[24,4.32,11.046,.08,10.924,.36],[36,5.76,7.487,.08,7.369,.363],[48,7.2,5.724,.08,5.606,.36],[60,null]],24,true);
check(inspection.includes('<b>36회</b>')&&inspection.includes('관절 범위 벗어남')&&inspection.includes('11.046')&&workbook('integration').includes('id="ds-inspect"'),'inspection path');
check(BOOK[5].practical.commands.includes('axis_f103')&&BOOK[6].practical.commands.includes('chain.sh'),'target continuity');
check(practiceHome.includes('#18-01/optional')&&practiceHome.includes('#plan')&&practiceHome.includes('#virtual'),'supplements');
check(stages.length===pathways.length&&designHome.includes('임베디드 로봇 시스템 종합설계'),'design syllabus');
for(const [i,[key]] of stages.entries()){
 const guide=workbook(key);
 check(guide.includes('href="#'+(stages[i+1]?.[0]||'integration')+'"')&&designHome.includes('#'+key)&&intro.includes('#'+key),'design route '+key);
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
for(const name of ['web','python','vm','board']) {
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
 check(['artifact','build','measure','extend','question'].every(k=>a[k]?.trim())&&intro.includes('#'+slug(n,8)+'/portfolio'),'portfolio link '+n)
}
check(intro.includes('0 to 100')&&intro.includes('co-basics')&&intro.includes('co-thread')&&intro.includes('임베디드 기초부터')&&!intro.includes('피지컬 AI의 작동 원리'),'foundations');
check(pathways.flatMap(([a,b])=>keys.filter(p=>p>=a&&p<=b)).join()===keys.join(),'chapter order');
for(const [a,b,name,lead,lab] of pathways){
 const sample=all.find(x=>x.id===lab);
 check(sample&&sample.p>=a&&sample.p<=b&&groups[a].includes(name),'course section '+name);
}
check(intro.includes('NUCLEO-F103RB 한 장')&&intro.includes('href="#virtual"')&&!intro.includes('실물 MCU는 선택 사항'),'primary hardware');
check(pathways.length===6&&intro.includes('18개 단원 · 144개 수업'),'overview');
for(const {id:lid} of all)check(intro.includes('href="#'+lid+'/theory"'),'syllabus '+lid);
state.last='13-08/lab';state.visited=true;
check(courseIntro().includes('href="#13-08/lab"'),'resume');
check(scenes===432&&total===144,'counts');
console.log(scenes+' views, '+tests+' chart positions, 576 answer cases passed');
`;
vm.runInNewContext(script,ctx,{timeout:20000});
