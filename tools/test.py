from pathlib import Path
import re, json, sys, subprocess, collections, os
root=Path(__file__).resolve().parents[1]
os.chdir(root)
subprocess.run([sys.executable,'tools/build.py','--check'],check=True)
data=json.loads(Path('work/curriculum.json').read_bytes())
book=data["BOOK"]
answers=collections.Counter()
totals=collections.Counter()
assert len(book)==18
for k,p in book.items():
    assert len(p['refs'])>=2 and all(u.startswith(('https://','http://')) for name,u in p['refs'])
    assert len(p['lessons'])==8
    for pre in data['DESIGN'][k]['pre']:
        a,b=map(int,pre.split('-'))
        assert 1<=a<=int(k) and 1<=b<=len(book[str(a)]['lessons'])
    for j,l in enumerate(p['lessons'],1):
        tag=f'{int(k):02}-{j:02}'
        assert len(l['theory'])>=3 and all(len(e)==2 for e in l['theory'])
        assert len(l['challenge'])==2
        assert all(l['lab'][key].strip() for key in ['title','task','change','debug','code','output'])
        assert len(l['quiz'])==4 and len(set(l['quiz'][1]))==4 and l['quiz'][2] in range(4)
        answers[l['quiz'][2]]+=1
        code=l['lab']['code']
        totals['theory']+=sum(len(x[1]) for x in l['theory'])
        totals['code']+=len(code.splitlines())
        totals['lessons']+=1
        assert not re.search('(?:subprocess|os\\.system|__import__|exec\\(|eval\\()',code)
        path=Path('exercises',f'{int(k):02}',f'lesson_{tag}.py')
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_bytes((code.rstrip()+'\n').encode())
        run=subprocess.run([sys.executable,'-I','-X','utf8',str(path)],capture_output=True,timeout=8)
        output=run.stdout.decode().replace('\r\n','\n').strip()
        if run.returncode or output!=l['lab']['output'].strip():
            print(tag, output, l['lab']['output'],run.stderr.decode(errors='replace'))
            totals['errors']+=1
    print(k,p['title'],'OK',flush=True)
print(answers,totals)
assert not totals['errors']
if '--draft' not in sys.argv:
    assert len(data['FIELD'])==18
    for k,f in data['FIELD'].items():
        assert all(f[key] for key in ['title','aim','env','steps','verify','fix','link'])
        assert len(f['link'])==2 and f['link'][1].startswith('https://')
        assert all(len(s)==3 for s in f['steps'])
print('OK')

