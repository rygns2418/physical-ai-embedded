"""Extract the offline reader's assets so the hosted book loads lessons before Python."""
import re,base64,hashlib,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
dest=root/'docs' if (root/'.github-pages-source').exists() else root/'physical-ai-reader'/'dist'
dest.mkdir(exist_ok=True,parents=True)
doc=(root/'index.html').read_text(encoding='utf8')
def replace(old,new,n=1):
    global doc
    assert doc.count(old)==n,old[:80]
    doc=doc.replace(old,new)
def digest(data):
    return base64.b64encode(hashlib.sha256(data).digest()).decode()
font=re.search(r'data:font/woff2;base64,([A-Za-z0-9+/=]+)',doc)
(dest/'pretendard.woff2').write_bytes(base64.b64decode(font[1]))
replace(font[0],'./pretendard.woff2')
rover=re.search(r'data:image/webp;base64,([A-Za-z0-9+/=]+)',doc)
(dest/'course-rover.webp').write_bytes(base64.b64decode(rover[1]))
replace(rover[0],'./course-rover.webp')
replace('img-src data:',"img-src 'self' data:")
replace("font-src data:","font-src 'self' data:")
replace("connect-src 'none'","connect-src 'self'")
replace('<meta name="theme-color"', '''<meta name="description" content="피지컬 AI 임베디드 0 to 100. 컴퓨터 구조와 펌웨어부터 실시간 제어, 로봇공학, AI 통합까지 18개 단원과 144개 수업으로 배우는 인터랙티브 교과서입니다.">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color"''')
# Project sources are read only on an explicit download in the project path.
for key,filename in [('zip','platform-lab.zip'),('starter','design-starter.zip')]:
    block=re.search('"'+key+'": "(UEsDB[^"]+)"',doc)
    payload=base64.b64decode(block[1],validate=True)
    (dest/filename).write_bytes(payload)
    ref={'path':'./'+filename,'integrity':'sha256-'+digest(payload)}
    replace(block[0],'"'+key+'": '+json.dumps(ref))
assert not re.search(r'UEsDB[A-Za-z0-9+/]{100}',doc[:doc.index('<script id="runtime"')])
runtime=re.search(r'<script id="runtime" type="application/json">(.*?)</script>',doc)
assets=json.loads(runtime[1])
lookup={}
for name,val in assets.items():
    payload=base64.b64decode(val)
    filename=name.replace('.','-')+'.bin'
    (dest/filename).write_bytes(payload)
    lookup[name]=['./'+filename,'sha256-'+digest(payload)]
replace(runtime[0],'')
i=doc.index('function decode(s) {')
j=doc.index(' const resolve = url => {',i)
doc=doc[:i]+"""const decode = bytes => bytes;
async function setup(assets) {
"""+doc[j:]
loader="""const assetIndex = """+json.dumps(lookup)+""";
let assetsReady;
async function sendRuntime(w){
 try{
  assetsReady ??= Promise.all(Object.entries(assetIndex).map(async ([name,[url,integrity]])=>{
   const res=await fetch(url,{integrity});
   if(!res.ok)throw Error(name);
   return [name,new Uint8Array(await res.arrayBuffer())]
  })).then(Object.fromEntries);
  const bundle=await assetsReady;
  if(w===worker||w===pending)w.postMessage({bundle})
 }catch{
  assetsReady=null;
  if(w===worker||w===pending)w.onmessage?.({data:{error:'Python 실행기를 불러오지 못했습니다. 연결을 확인하고 실행을 다시 눌러 주세요.'}})
 }
}
"""
replace("function bootstrap(){",loader+"function bootstrap(){")
for target in ['w','worker']:
    replace(target+".postMessage({bundle:$('#runtime').textContent})","sendRuntime("+target+")")
replace("처음에는 수 초에서 수십 초가 걸릴 수 있습니다.","처음에는 브라우저에서 Python을 실행하기 위해 약 14MB를 내려받습니다.")
replace("파일 위치나 브라우저를 바꾸기 전에 기록을 내보내세요.","다른 컴퓨터에서 이어 보려면 먼저 기록을 내보내고 그곳에서 불러오세요.")
assert not re.search(r'UEsDB[A-Za-z0-9+/]{100}',doc)
assert 'setTimeout(preparePython' not in doc
assert str(Path.home()) not in doc and Path.home().as_posix() not in doc
for script in re.findall(r'<script[^>]*>(.*?)</script>',doc,re.S):
    subprocess.run(['node','--check','-'],input=script.encode(),check=True)
(dest/'index.html').write_bytes(doc.encode())
print('Reader bytes',len(doc.encode()),'assets',len(lookup)+4)
