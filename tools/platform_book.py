"""Produce self-contained reader pages and a Linux-friendly, source-only lab archive."""
import base64, csv, html, io, re, zipfile
from pathlib import Path
root = Path(__file__).resolve().parents[1]
base = root/'platform'
guides = {'plan':'COURSE.md','virtual':'virtual.md','materials':'MATERIALS.md','mcu-lab':'mcu/README.md','linux-lab':'linux/README.md',
          'policy-lab':'policy/README.md','advanced':'policy/ADVANCED.md','capstone':'axis.md'}
guides.update({k:'projects/'+k+'.md' for k in ['bringup','robot','realtime','learning']})
stages = ["firmware", "zephyr", "linux-system", "feedback", "motion", "edge-ai", "integration"]
guides.update({key: "design/"+key+".md" for key in stages})
esc=html.escape

# A value and its unit belong on the same line even in narrow table cells.
# Only touch prose. Identifiers, URLs and code samples use their original spacing.
def prose(text):
    return esc(re.sub(r'(?<=\d) (?=(?:[mkMµμn]?(?:s|Hz|m|rad|V|A|W)|KiB|MiB|baud|°C)(?![a-zA-Z0-9_]))','\u00a0',text))

def inline(text, file):
    def token(m):
        s=m.group()
        if s.startswith('`'):return '<code>'+esc(s[1:-1])+'</code>'
        if s.startswith('**'):return '<strong>'+esc(s[2:-2])+'</strong>'
        title,url=s[1:-1].split('](',1)
        if url.startswith('https://'):
            return '<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>'
        target=((base/file).parent/url.split('#')[0]).resolve()
        for k,v in guides.items():
            if target==(base/v).resolve():return f'<a href="#{k}">'+esc(title)+'</a>'
        return esc(title)+' <code>'+esc(url)+'</code>'
    regex=r'`[^`\n]+`|\*\*[^*]+\*\*|\[[^\]\n]*\]\([^)]+\)'
    out,lo=[],0
    for m in re.finditer(regex,text):
        out.extend([prose(text[lo:m.start()]),token(m)]);lo=m.end()
    return ''.join(out)+prose(text[lo:])

def guide(file):
    lines=(base/file).read_text(encoding='utf8').splitlines()
    study=file.startswith('study/')
    body=[];toc=[];i=0
    def fmt(s):return inline(s,file)
    def closed(s):return s.startswith(('#','```','|','- ','* ','> ')) or not s.strip()
    while i<len(lines):
        line=lines[i].strip();i+=1
        if not line or line.startswith('# '):continue
        if file.startswith('design/') and i==len(lines) and line.startswith(('[다음 단계 ·','[최종 결과 비교](')):
            continue  # The web reader adds previous/next navigation below the assignment.
        if line.startswith('```'):
            code=[]
            while i<len(lines) and not lines[i].strip().startswith('```'):
                code.append(lines[i]);i+=1
            assert i<len(lines),file
            i+=1
            label = ""
            if study:
                lang = line[3:].strip()
                description = {"bash":"터미널에서 실행 · platform", "text":"자료 읽기"}.get(lang,"소스 읽기 · "+lang.upper())
                label = '<span class="study-label">'+esc(description)+'</span>'
            body.append('<div class="hand-code">'+label+'<button type="button" data-hand-copy>복사</button><pre tabindex="0"><code>'+esc('\n'.join(code))+'</code></pre></div>')
        elif line.startswith('## '):
            toc.append(line[3:])
            if study:
                body.append('<h3>'+fmt(line[3:])+'</h3>')
            else:
                body.append(f'<h2 tabindex="-1" id="lesson-block-{len(toc)}">'+fmt(line[3:])+'</h2>')
        elif line.startswith('###'):body.append('<h3>'+fmt(line.lstrip('# '))+'</h3>')
        elif line.startswith('|'):
            rows=[line]
            while i<len(lines) and lines[i].strip().startswith('|'):
                rows.append(lines[i].strip());i+=1
            # Keep column headings beside each cell when a narrow screen stacks the rows.
            def cells(row):
                return [v.strip().replace(r'\|','|') for v in re.split(r'(?<!\\)\|',row.strip('|'))]
            labels=cells(rows[0])
            body.append('<div class="hand-table" tabindex="0"><table role="table"><thead role="rowgroup"><tr role="row">'+
                        ''.join('<th role="columnheader" scope="col">'+fmt(v)+'</th>' for v in labels)+
                        '</tr></thead><tbody role="rowgroup">')
            for j,row in enumerate(rows[1:]):
                if j==0 and re.fullmatch(r'[-| :]+',row):continue
                cols=cells(row)
                assert len(cols)==len(labels),(file,cols)
                body.append('<tr role="row">'+''.join(
                    '<td role="cell"><span class="column-label" aria-hidden="true">'+esc(label)+
                    '</span><span>'+fmt(value)+'</span></td>' for label,value in zip(labels,cols))+'</tr>')
            body.append('</tbody></table></div>')
        elif line.startswith(('- ','* ')):body.append('<p class="hand-li">'+fmt(line[2:])+'</p>')
        else:
            while i<len(lines) and not closed(lines[i].strip()) and not re.match(r'^\d+\.',lines[i].strip()):
                line+=' '+lines[i].strip();i+=1
            body.append('<p>'+fmt(line.lstrip('> '))+'</p>')
    return {'html':'\n'.join(body),'toc':toc}

def quant_table():
    # Use the course's own teacher, held-out trajectories and integer implementation.
    import sys, tempfile
    sys.dont_write_bytecode=True
    sys.path.insert(0,str(base))
    from policy.train import collect, fit
    from projects.compare import compare, CASES
    out={}
    with tempfile.TemporaryDirectory() as d:
        demo=Path(d)/"demos.csv"
        collect(demo)
        model=fit(demo)
        for bits in range(2,11):
            buf=io.StringIO()
            passed,_=compare(model,bits,writer=csv.writer(buf),verbose=False)
            scale=(1<<bits)-1
            data={'q':round(model["gain"]*scale), 'scale':scale, 'ok':passed,'stats':[]}
            rows=list(csv.reader(io.StringIO(buf.getvalue())))
            for case,*_ in CASES:
                quant=[r for r in rows if r[:2]==[case,'integer']]
                learned=[r for r in rows if r[:2]==[case,'learned']]
                error=lambda vals: sum(int(x[-3]) for x in vals)/len(vals)
                data['stats'].append([round(error(learned),4),round(error(quant),4),max(int(x[-1]) for x in quant)])
            out[bits]=data
    assert out[8]['ok'] and not out[4]['ok']
    return out

def browser_experiment():
    # Flatten only the same pure-Python functions the local exercises use.
    pieces = []
    for module in ["control","geometry","motion","learn","worksheet"]:
        s = (base/f"arm/{module}.py").read_text(encoding="utf8")
        s = s.split("if __name__")[0].split("def main():")[0]
        pieces.append("\n".join(line for line in s.splitlines() if not line.startswith("from .")))
    source = "\n".join(pieces) + "\nimport json\n"
    compile(source,"arm_browser.py","exec")
    return source

def bundle():
    pages={k:guide(v) for k,v in guides.items()}
    study={}
    for n in range(1,19):
        name=f'study/{n:02}.md'
        article=guide(name)
        title=(base/name).read_text(encoding='utf8').splitlines()[0].removeprefix('# ')
        assert len(article['toc'])>=3 and '터미널에서 실행' in article['html'],name
        study[n]={'title':title,'html':article['html']}
    files=sorted(p for p in base.rglob('*') if p.is_file()
        and not any(part.startswith(('.','build-','__pycache__')) or part=='out' for part in p.relative_to(base).parts)
        and (p.suffix in ('.md','.py','.sh','.overlay','.conf','.h','.c','.dtso','.list','.csv') or p.suffix in ('.ld','.urdf','.dts','.yml','.cmake','.cfg') or p.name=='CMakeLists.txt' or p.name.startswith('Kconfig') or p.name.endswith('_defconfig')))
    assert {'run.py','inspect_trace.py','mcu/CMakeLists.txt','linux/build.sh','policy/ros.py'}<=set(x.relative_to(base).as_posix() for x in files)
    required = {'bare/memory.ld','bare/boot.c','bsp/boards/others/axis_m3/axis_m3_defconfig',
                'bsp/boards/others/axis_m3/board.yml','bsp/boards/others/axis_m3/Kconfig.axis_m3',
                'arm/arm.urdf','arm/predict.h','arm/demo.py','arm/build.sh','arm/learn.py',
                'bare/f103.c','bare/sections.ld','bare/build.sh','mcu/tests/image.py','mcu/tests/schedule.py',
                'bsp/boards/others/axis_f103/axis_f103.dts','bsp/boards/others/axis_f103/board.cmake',
                'bsp/boards/others/axis_f103/support/openocd.cfg','linux/chain.sh','linux/chain_test.py','arm/dataset.py',
                'README.md', *guides.values()}
    assert required <= {x.relative_to(base).as_posix() for x in files}
    import runpy
    src = {f.relative_to(base).as_posix():f.read_bytes().replace(b'\r\n',b'\n') for f in files}
    tasks, changed = runpy.run_path(str(root/'tools/design_starters.py'))['create'](src)

    def pack(contents, target, prefix):
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED, compresslevel=7) as z:
            for name, payload in contents.items():
                assert len(payload) < 500000
                info = zipfile.ZipInfo(prefix + name)
                info.compress_type=zipfile.ZIP_DEFLATED
                z.writestr(info, payload)
        (root/target).write_bytes(buf.getvalue())
        return base64.b64encode(buf.getvalue()).decode()

    complete = pack(src, "platform-lab.zip", "platform/")
    starter = pack({**src, **changed}, "design-starter.zip", "student/platform/")
    trace=[]
    for name in ['baseline','alternate']:
        with open(base/'samples'/(name+'.csv'),encoding='utf8') as f:
            rows=[line for t,src,line in csv.reader(f) if src=='AP' and line.startswith('R S ') and line.endswith(' OK')]
            assert len(rows)==65
            trace.append([list(map(int,s.split()[2:6])) for s in rows])
    arm = {}
    for mode in ["control","edge"]:
        with (base/"samples"/f"arm-qemu-{mode}.csv").open(encoding="utf8") as f:
            rows = [[float(r[k]) for k in ("segment","ref_x_mm","ref_y_mm","cmd1","cmd2","pos1","pos2","x_mm","y_mm","error_mm")] for r in csv.DictReader(f)]
        assert len(rows)==108 and all(rows[i][-1] < 1 for i in [35,71,107])
        arm[mode] = rows
    return {'study':study,'armCode':browser_experiment(), 'arm':arm, 'quant':quant_table(),'pages':pages,'zip':complete,'starter':starter,'tasks':tasks,'trace':trace}

if __name__=='__main__':
    print({k:len(s['html']) for k,s in bundle()['pages'].items()})
