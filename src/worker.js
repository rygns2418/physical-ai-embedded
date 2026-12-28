// A new worker owns each interpreter. All runtime files stay inside the book.
const virtual='https://offline.invalid/python/';
let py, boot;
function decode(s) {
 const b=atob(s), u=new Uint8Array(b.length);
 for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i);
 return u;
}
async function setup(bundle) {
 const assets = JSON.parse(bundle);
 const resolve = url => {
   const key=new URL(String(url),virtual).pathname.split('/').pop();
   if(!Object.prototype.hasOwnProperty.call(assets,key)) throw Error('교재에 포함되지 않은 파일입니다.');
   return key;
 };
 self.fetch = async url=>{
   const name=resolve(url.url||url);
   return new Response(decode(assets[name]),{headers:{'Content-Type': name.endsWith('wasm')?'application/wasm':name.endsWith('json')?'application/json':'application/octet-stream'}});
 };
 const insert=self.importScripts.bind(self);
 self.importScripts=(...files)=>{for(const file of files){
   const blob=URL.createObjectURL(new Blob([decode(assets[resolve(file)])],{type:'text/javascript'}));
   try {insert(blob)} finally {URL.revokeObjectURL(blob)}
 }};
 importScripts(virtual+'pyodide.js');
 py=await loadPyodide({indexURL:virtual,fullStdLib:false,stdin:()=>null});
 postMessage({ready:true});
}
onmessage=async ({data})=>{
 try {
  if(data.bundle){boot=setup(data.bundle);await boot;return}
  await boot;
  let out='',err='';
  py.setStdout({batched:s=>{if(out.length<(data.designRun?150000:30000))out+=s+'\n'}});
  py.setStderr({batched:s=>{if(err.length<5000)err+=s+'\n'}});
  const g=py.toPy({__name__:'__main__'});
  try {
   const val=py.runPython(data.code,{globals:g});val?.destroy?.();
  } finally {g.destroy()}
  postMessage({out:out.trimEnd(),err});
 } catch(e) { postMessage({error:String(e).slice(-2200)}) }
};
