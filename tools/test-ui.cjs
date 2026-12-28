// Test pure render functions, with no network, browser or personal data.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const input=require('../work/curriculum.json'),read=name=>fs.readFileSync('src/'+name+'.js','utf8');
const ctx={...input,console,document:{querySelector:()=>null},localStorage:{getItem:()=>null}};
const script=read('course')+'\n'+read('visuals')+'\n'+read('studio')+'\n'+read('reader').split("document.addEventListener('click'")[0]+String.raw`
let scenes=0, tests=0;
const check = (ok,name)=>{if(!ok)throw Error(id+' '+name)};
for(let p=1;p<=18;p++){
 part=p; chapter=BOOK[p];const f=FIELD[p],d=DEEP[p];id=String(p);
 check(f&&d&&d.at>=1&&d.at<=chapter.lessons.length&&d.title&&d.intro&&d.body.length>=3&&typeof d.sample==='string'&&d.read&&d.link.length===2,'extra');
 for(idx=1;idx<=chapter.lessons.length;idx++){
  lesson=chapter.lessons[idx-1];id=slug(p,idx);
  for(const fn of [theory,lab,quiz]){
   const s=head()+fn();
   // 17-08 explicitly teaches how NaN compares with finite model outputs.
   check(!/undefined|NaN|\[object Object\]/.test(id==='17-08'?s.replaceAll('NaN과',''):s),'invalid text '+fn.name);
   check(!/<button\b[^>]*>(?:(?!<\/button>)[\s\S])*?<button\b/.test(s),'nested buttons');
   if(fn===theory)check(s.includes('id="deep"')===(d.at===idx),'missing deep');
   if(fn===lab)check(s.includes('id="editor"')&&s.includes('id="field"')&&s.includes('id="ctrl"')&&s.includes('id="design-editor"')&&s.includes('id="run-design"')&&(p!==18||s.includes('id="run-cart"')),'missing lab');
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
const intro=courseIntro();
check(pathways.length===6&&intro.includes('18개 단원 · 144개 수업'),'overview');
for(const {id:lid} of all)check(intro.includes('href="#'+lid+'/theory"'),'syllabus '+lid);
state.last='13-08/lab';state.visited=true;
check(courseIntro().includes('href="#13-08/lab"'),'resume');
check(scenes===432&&total===144,'counts');
console.log(scenes+' views, '+tests+' chart positions, 576 answer cases passed');
`;
vm.runInNewContext(script,ctx,{timeout:20000});
