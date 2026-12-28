from pathlib import Path
import os,zipfile,subprocess,sys,json,re
os.chdir(Path(__file__).resolve().parents[1])
def run(*args):subprocess.run(args,check=True)
run(sys.executable,'tools/build.py')
run(sys.executable,'tools/test.py')
run(sys.executable,'tools/test-design.py')
run(sys.executable,'tools/kit.py')
run(sys.executable,'-X','utf8','-B','exercises/18/cart.py')
run(sys.executable,'-X','utf8','-B','exercises/18/tracker.py')
run(sys.executable,'-X','utf8','-B','exercises/18/pipeline.py')
run(sys.executable,'-X','utf8','-B','platform/check.py','pc')
run('node','tools/test-experiments.cjs')
run('node','tools/test-concepts.cjs')
run('node','tools/test-ui.cjs')
run('node','tools/test-wasm.cjs')
data=json.loads(Path('work/curriculum.json').read_bytes())
assert len(data['DEEP'])==len(data['FIELD'])==len(data['BOOK'])==18
assert len(list(Path('exercises').glob('*/lesson_*.py')))==144
assert len(list(Path('exercises').glob('*/design_*.py')))==18
with zipfile.ZipFile('design-starter.zip') as workbook:
    assert workbook.testzip() is None
    for step in data['PLATFORM']['tasks'].values():
        entry=step['file']
        code=workbook.read('student/platform/'+entry).decode('utf8')
        assert code.count(step['blank'])==1
        assert code.replace(step['blank'],step['answer'])==Path('platform',entry).read_text('utf8')
books=[Path(n) for n in ('README.md','index.html','THIRD-PARTY.txt','verification.ko.md','review-18.ko.md')]
with zipfile.ZipFile('platform-lab.zip') as source:
    books.extend(Path(n) for n in source.namelist())
for folder in ['content','src','labkit','exercises','vendor','tools']:
    books.extend(sorted(p for p in Path(folder).rglob('*') if p.is_file() and '__pycache__' not in str(p)))
icons=set(re.findall(r'id="ic-([\w-]+)"', Path('index.html').read_text(encoding='utf8')))
assert icons and all(Path('vendor/lucide/icons',i+'.svg').is_file() for i in icons)
books=[p for p in books if p.parent.as_posix()!='vendor/lucide/icons' or p.stem in icons]
assert not any('work/' in p.as_posix() for p in books)
for name,paths in [('physical-ai-embedded.zip',books),('practice-kit.zip',[p for p in books if p.parts[0] in ['exercises','platform']])]:
    with zipfile.ZipFile(name,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in paths:z.write(p,p.as_posix())
    with zipfile.ZipFile(name) as z:
        assert z.testzip() is None
        print(name,len(paths),Path(name).stat().st_size)

run(sys.executable,'-B','tools/test-plan.py')
