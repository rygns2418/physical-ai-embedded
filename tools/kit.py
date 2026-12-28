"""Generate the companion workbook from the same chapter data as the HTML."""
import json, os, re
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
data=json.loads(Path("work/curriculum.json").read_bytes())
def put(path,text):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes((text.rstrip()+"\n").encode())
catalog=["# 피지컬 AI 임베디드 실습실","",
         "아래 표의 단원명을 선택하면 실습 순서와 전체 코드가 열린다. 기본 실습은 교과서의 실습 탭에서 바로 실행할 수 있다. 확장 실습은 단원마다 새 작업 폴더를 준비하고 대상 환경을 먼저 확인한다.",
         "","단원마다 설계 과제의 빈 함수와 검사 코드가 design_번호.py에 있다. TODO를 채우고 실행한 뒤, 여섯 조건을 모두 만족하면 solution_번호.py와 비교한다. 18단원에는 추가로 두 가지 통합 시험이 있다.",
         "","| 단원 | 설계 과제 | 확장 실습 |","|---|---|---|"]
for num,c in data["BOOK"].items():
    f=data["FIELD"][num]
    p=f"{int(num):02}"
    base=Path('exercises',p)
    d=data['DESIGN'][num]
    catalog.append(f"| [{p} {c['title']}](./{p}/README.md) | [{d['title']}](./{p}/design_{p}.py) | {f['title']} |")
    rows=[f"# {p} · {c['title']}","",c["intro"],"", "## 기본 실습", "", "내장 편집기에서 실행하거나 Python 3.12 이상으로 각 파일을 따로 실행한다.",""]
    for i,l in enumerate(c["lessons"],1):
        lab=l['lab']
        filename=f'lesson_{p}-{i:02}.py'
        rows.extend([f"### {i}. {l['title']}","",l['goal'],"",f"[{lab['title']}](./{filename})","",lab['task'],"","```sh","python "+filename,"```","","예상 출력","","```text",lab["output"],"```","",lab["change"],"",lab["debug"],""])
    for kind,key in [('design','starter'),('solution','answer')]:
        put(base/f'{kind}_{p}.py', '# '+d['title']+'\n# '+d['task']+'\n'+d[key]+d['checks'])
    rows.extend(["## 설계 과제 · "+d['title'],"","연결 수업  "+", ".join(d['pre']),"",d['why'],"",d['task'],"",
                 f"[시작 코드와 시험](./design_{p}.py) · [참조 풀이](./solution_{p}.py)","",
                 f"함수를 완성하고 `python design_{p}.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.","",
                 "### 힌트","",d['hint'],"","### 풀이 해설","",d['reason'],"","### 다른 조건에 적용하기","",d['transfer'][0],"",d['transfer'][1],""])
    if p=='18':
        put(base/'cart.py',Path('labkit/18/cart.py').read_text(encoding='utf8'))
        rows.extend(["### 통합 시험 · 차동구동 카트","","[cart.py](./cart.py)를 같은 폴더에서 실행한다. 기본값은 참조 풀이를 사용한다. 직접 작성한 코드를 시험하려면 import 문에서 solution_18을 design_18로 바꾼다.",
          "","2초간 같은 비율 제한과 개별 제한을 비교한다. 원의 중심은 (0, 300) mm다. 통신이 끊긴 시험에서는 정지 명령 160 ms와 최종 자세 1.472 rad를 확인한다. 세 경우의 검사에 성공하면 cart OK가 출력된다.",""])
    rows.extend(["## 확장 실습 · "+f["title"],"",f['env'],"",f["aim"],""])
    for i,(title,body,code) in enumerate(f['steps'],1):
        rows.extend([f"### {i}. {title}","",body,""])
        if re.fullmatch(r'[\w.-]+\.(?:c|py|dts|ld|sh)',title):
            put(base/title,code)
            rows.extend([f"[{title}](./{title})",""])
        for m in re.finditer(r"^cat > (sensor\.c|CMakeLists\.txt|prj\.conf|src/main\.c) <<'([A-Z]+)'\n(.*?)^\2$",code,re.M|re.S):
            name,_,text=m.groups()
            rel={"04":"gpio04/","05":"queue05/"}.get(p,"")+name
            put(base/rel,text)
            rows.extend([f"완성 파일 [{rel}](./{rel})",""])
        script=Path("labkit",p,"run.sh")
        if script.is_file() and code.strip()==script.read_text(encoding="utf8").strip():
            put(base/'run.sh',code)
            rows.extend(["[run.sh](./run.sh)",""])
        if p=='09' and "obj-m := lab_pair.o" in code:
            put(base/'Kbuild',"obj-m := lab_pair.o")
            rows.extend(["[Kbuild](./Kbuild)",""])
        if code: rows.extend(["```",code,"```",""])
    rows.extend(["### 검증 기준","",f['verify'],"","### 문제 해결","",f['fix'],"",f"[{f['link'][0]}]({f['link'][1]})"])
    put(base/'README.md','\n'.join(rows))
put(Path('exercises','README.md'),'\n'.join(catalog))

