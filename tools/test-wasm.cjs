const { loadPyodide } = require('../vendor/pyodide/pyodide.js');
const { BOOK, DESIGN, FIELD, PLATFORM }=require('../work/curriculum.json');
(async()=>{
 const py=await loadPyodide({indexURL:require('path').resolve(__dirname,'../vendor/pyodide')});
 let bad=0,num=0;
 for(const [key,ch] of Object.entries(BOOK)) for(const l of ch.lessons){
  let result='';py.setStdout({batched:v=>result+=v+'\n'});
  const dict=py.toPy({__name__:'__main__'});
  try{
   const v=py.runPython(l.lab.code,{globals:dict});v?.destroy?.();
   if(result.trim()!==l.lab.output.trim())throw Error(JSON.stringify([result,l.lab.output]));
  } catch(e){bad++;console.error(key,l.title,String(e).slice(-490))}
  finally{dict.destroy()}
  num++;
 }
 const run=(source,end,kind)=>{
  let result='';py.setStdout({batched:v=>result+=v+'\n'});
  const dict=py.toPy({__name__:'__main__'});
  try{
   const v=py.runPython(source,{globals:dict});v?.destroy?.();
   if(!result.trim().endsWith(end))throw Error(result);
  }catch(e){bad++;console.error(kind,String(e).slice(-490))}
  finally{dict.destroy()}
 };
 for(const [n,d] of Object.entries(DESIGN))run(d.answer+d.checks,'6/6 통과','design '+n);
 run(DESIGN[18].answer+'\n'+DESIGN[18].cart,'cart OK','cart');
 run(DESIGN[18].answer+'\n'+DESIGN[18].pipeline,'pipeline OK','C to control');
 run(FIELD[18].steps.find(s=>s[0]==='tracker.py')[2],'regression OK','tracker');
 run(PLATFORM.armCode+`
arm_result = experiment(TASK)
assert len(arm_result['control']) == 108
assert round(arm_result["edge"][-1][-1],3) == 0.520
assert len(experiment(TASK,60)["edge"])==216
assert "error" in experiment([(320,0)])
study = experiment([(260,60),(215,135),(230,105)],36,compare=True)
assert len(study["timing"]) == 5
assert study["timing"][2] == [36,5.76,7.487,0.08,7.369,0.363]
assert len(study["edge"]) == 144
assert "error" in experiment([(330,0)],24,compare=True)
print("arm OK")
`,'arm OK','arm experiment');
 console.log({num,design:Object.keys(DESIGN).length,projects:2,pipeline:1,bad});if(bad)process.exitCode=1;
})().catch(e=>{console.error(String(e).slice(-300));process.exitCode=1})
