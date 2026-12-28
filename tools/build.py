"""Build the local, single-file textbook. Requires Python 3.10+ and Node.js."""
import sys, re, json, base64, subprocess, runpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def read(p): return (ROOT/p).read_text(encoding='utf8')
def b64(p): return base64.b64encode((ROOT/p).read_bytes()).decode()
def js(o): return json.dumps(o,ensure_ascii=False).replace('</','<\\/')
def out(name,s):
    p=ROOT/name
    p.parent.mkdir(exist_ok=True,parents=True)
    p.write_bytes(s.encode('utf-8'))
def check(s):
    r=subprocess.run(['node','--check','-'],input=s.encode(),capture_output=True)
    if r.returncode: raise RuntimeError(r.stderr.decode('utf8','replace')[:2000])
kit={p.relative_to(ROOT/'labkit').as_posix():read(p) for p in sorted((ROOT/'labkit').glob('*/*')) if p.suffix in ['.ld','.sh','.c','.dts','.py']}
data='\n'.join(read(f'content/part-{n:02}.js') for n in range(1,19))
data+='\nwindow.PRINCIPLES={};\n'
data+='\n'.join(read(p) for p in sorted((ROOT/'content').glob('principles-*.js')))
data+='\nfor(const [k,chapter] of Object.entries(BOOK)){chapter.principle=PRINCIPLES[k];chapter.intro=chapter.principle.intro;}\n'
data+='\nwindow.EVIDENCE={};\n'
data+='\n'.join(read(p) for p in sorted((ROOT/'content').glob('evidence-*.js')))
data+='\nfor(const [k,chapter] of Object.entries(BOOK))chapter.evidence=EVIDENCE[k];\n'
data+='\nwindow.SEMINAR={};\n'
data+='\n'.join(read(p) for p in sorted((ROOT/'content').glob('seminar-*.js')))
data+='\nfor(const [k,chapter] of Object.entries(BOOK))chapter.seminar=SEMINAR[k];\n'
data+='\n'+read('content/continuity.js')+'\n'
data+='\n'+read('content/practicum.js')+'\n'
links={}
expected={f"{p:02}-{j:02}" for p in range(1,19) for j in range(1,9)}
for line in read('content/links.txt').splitlines():
    current,dest,why=line.split(' ',2)
    assert current in expected and current not in links and dest in expected and current[:2]!=dest[:2]
    assert len(why)>35
    links[current]=[dest,why]
assert set(links)==expected
data+='\nconst connections='+js(links)+';\n'
data+='for(const [id,link] of Object.entries(connections)){const [n,i]=id.split("-").map(Number);BOOK[n].lessons[i-1].connection=link;}\n'
pack=runpy.run_path(str(ROOT/'tools/platform_book.py'))['bundle']()
data+='\nconst PLATFORM='+js(pack)+';\n'
design=runpy.run_path(str(ROOT/'content/design.py'))['DESIGN']
design[18]['encoder']=kit['18/telemetry.c']
design[18]['receiver']=kit['18/pipeline.py']
design[18]['pipeline']=design[18]['receiver'].removeprefix('from solution_18 import solve\n')
design[18]['cart']=kit['18/cart.py'].replace('from solution_18 import solve','# solve는 현재 연습문제 편집기의 함수를 사용한다.')
data+='\nwindow.FIELD={};window.DEEP={};\nconst KIT='+js(kit)+';\nconst DESIGN='+js(design)+';\n'
data+='\n'.join(read(p) for p in sorted((ROOT/'src').glob('field-*.js')))
data+='\n'.join(read(p) for p in sorted((ROOT/'src').glob('deep-*.js')))
data+='\n'+read('src/terms.js')
check(data)
job='global.window=global;window.BOOK={};\n'+data+'\nconsole.log(JSON.stringify({BOOK,FIELD,DEEP,DESIGN,terms,PLATFORM}));'
r=subprocess.run(['node','-'],input=job.encode(),capture_output=True,check=True)
d=json.loads(r.stdout)
out('work/curriculum.json',js(d))
print(len(d['BOOK']),'chapters,',sum(len(c['lessons']) for c in d['BOOK'].values()),'lessons,',len(d['DESIGN']),'design tasks,',len(d['FIELD']),'extended labs,',len(d['terms']),'glossary entries')
if '--check' in sys.argv: sys.exit(0)
lics=['Pyodide 0.27.7 (unmodified runtime) · https://github.com/pyodide/pyodide/tree/0.27.7\nCPython 3.12 · https://github.com/python/cpython\nEmscripten · https://github.com/emscripten-core/emscripten\nLucide 0.468.0 · https://lucide.dev/\nPretendard 1.3.9 · https://github.com/orioncactus/pretendard']
for f in ['pyodide/LICENSE','pyodide/CPython-LICENSE','pyodide/emscripten-LICENSE','lucide/LICENSE','pretendard/dist/LICENSE.txt']:
    lics.append(f+'\n'+read('vendor/'+f))
licenses='\n\n'.join(lics)
out('THIRD-PARTY.txt',licenses)
data+=';\nconst LICENSES='+js(licenses)+';'
app=read('src/experiments.js')+'\n'+read('src/paths.js')+'\n'+read('src/capstone.js')+'\n'+read('src/bench.js')+'\n'+read('src/handbook.js')+'\n'+read('src/portfolio.js')+'\n'+read('src/prep.js')+'\n'+read('src/course.js').replace('__COURSE_IMAGE__','data:image/webp;base64,'+b64('src/course-rover.webp'))+'\n'+read('src/visuals.js')+'\n'+read('src/studio.js')+'\n'+read('src/reader.js')
check(app)
worker=read('src/worker.js')
check(worker)
doc=read('src/layout.html')
icons=set(re.findall('data-icon="(.*?)"',doc))
icons.update(re.findall(r"ico\('([\w-]+)'",app))
icons.update(re.findall(r"call\('([\w-]+)'",app))
icons.update('circle-check check bookmark-check bookmark chevron-up chevron-down lightbulb'.split())
svg='<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>'
for icon in sorted(icons):
    contents=read('vendor/lucide/icons/'+icon+'.svg').split('<svg')[1].split('>',1)[1].split('</svg>')[0]
    svg+=f'<symbol viewBox="0 0 24 24" id="ic-{icon}">'+contents+'</symbol>'
svg+='</defs></svg>'
rt={f:b64('vendor/pyodide/'+f) for f in ['pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json']}
style=(read('src/style.css')+'\n'+read('src/course.css')+'\n'+read('src/handbook.css')+'\n'+read('src/capstone.css')+'\n'+read('src/paths.css')+'\n'+read('src/experiments.css')).replace('__FONT__',b64('vendor/pretendard/dist/web/variable/woff2/PretendardVariable.woff2'))
for k,v in [('<!--ICONS-->',svg),('/*WORKER*/',worker),('/*CONTENT*/',data),('/*APP*/',app),('/*STYLE*/',style),('__PYTHON__',js(rt))]:
    assert k in doc
    assert '</script' not in v.lower()
    doc=doc.replace(k,v)
out('index.html',doc)
print('Built index.html', (ROOT/'index.html').stat().st_size)

