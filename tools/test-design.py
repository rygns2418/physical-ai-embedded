"""Check editable exercise templates and reference solutions separately."""
import os,runpy,subprocess,sys,ast
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
bank=runpy.run_path('content/design.py')['DESIGN']
for num,d in bank.items():
    assert len(d['pre'])>=2
    calls=ast.literal_eval(ast.parse(d["checks"]).body[0].value)
    for label in ['starter','answer']:
        s=d[label]+d['checks']
        r=subprocess.run([sys.executable,'-I','-X','utf8','-'],input=s.encode(),capture_output=True,timeout=5)
        msg=r.stdout.decode().rstrip()
        assert not r.returncode,(num,label,r.stderr.decode())
        assert msg.count('✓')+msg.count('×')==len(calls),(num,msg)
        assert msg.endswith('6/6 통과')==(label=='answer'),(num,label,msg)
    print(f'{num:02} 6 passed')
if '--partial' not in sys.argv:
    assert len(bank)==18
print('Design suite OK',len(bank)*6)
