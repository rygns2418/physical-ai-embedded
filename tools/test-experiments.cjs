// Evaluate the entire control space and check the typed visual output in a clean JS context.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const models=fs.readFileSync('src/experiments.js','utf8');
const state={partial:process.argv.includes('--partial'),console};
vm.runInNewContext(models+String.raw`
const esc=String,ico=()=>'',pad=n=>String(n).padStart(2,'0');
let views=0,conditions=0;
for(const listing of [lessonsInteractive,seminarInteractive,alternateInteractive]){
 for(const [key,c] of Object.entries(listing)){
  const panels=new Set();
  const results=new Set();
  const test=(ok,why)=>{if(!ok)throw Error(key+' '+why)};
  const start=(c.start-c.lo)/c.step;
  test(c.start<=c.hi&&c.start>=c.lo&&Math.abs(Math.round(start)-start)<1e-6,'out of range');
  const n=Math.round((c.hi-c.lo)/c.step);
  for(let j=0;j<=n;j++){
   const x=Number((c.lo+j*c.step).toFixed(8));
   const [value,reason,v]=c.run(x),out=labOutcome(c,x);
   test(value&&reason&&v&&v.kind,'empty sample at '+x);
   test(!/NaN|undefined|Infinity|object Object|null|[0-9]\.\d{10,}/.test(out),'bad numeric output at '+x+': '+out.slice(-300));
   if(v.kind==='line') for(const [,ys] of v.series)for(const y of ys)test((v.lo===undefined||y>=v.lo-1e-7)&&(v.hi===undefined||y<=v.hi+1e-7),'curve clipped at '+x);
   if(v.kind==='arm'){
    const yy=173-75*Math.sin(v.first)-75*v.length*Math.sin(v.first+v.second);
    test(yy>=7&&yy<=253,'arm clipped at '+x)
   }
   if(v.kind==='bars')test(v.rows.every(r=>r[1]>=0),'negative value in bars');
   panels.add(out);results.add(JSON.stringify(v));conditions++
  }
  test(panels.size>=2&&results.size>=2,'inert control');
  views++
 }
}
if(!partial&&(Object.keys(lessonsInteractive).length!==144||Object.keys(seminarInteractive).length!==18))throw Error('missing controls');
console.log({views,conditions,comparisons:Object.keys(alternateInteractive).length});
`,state);
