"""Generate the companion workbook from the same chapter data as the HTML."""
import json, os, re
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
data=json.loads(Path("work/curriculum.json").read_bytes())
def put(path,text):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes((text.rstrip()+"\n").encode())
catalog=["# 피지컬 AI 임베디드 · 이론 수업과 설계 프로젝트","",
         "이론 수업의 개념 실험은 교과서에서 바로 실행할 수 있다. 코드를 따로 읽으려면 `lesson_단원-수업.py` 파일을 연다. [설계 프로젝트](../platform/README.md)는 두 관절이 달린 로봇 팔을 제어하며 펌웨어, 임베디드 리눅스, 로봇 제어와 모방 학습을 익히는 별도 과정이다. [실습 순서](../platform/COURSE.md)에 따라 같은 `platform` 폴더에서 진행한다.",
         "","연습문제는 선택 항목이다. 단원마다 `design_번호.py`의 함수를 완성한 뒤 여섯 가지 조건을 검사하고 `solution_번호.py`와 비교한다. 18단원의 별도 카트 시험도 이 함수를 사용한다. 응용 예제에 필요한 도구는 해당 단원의 안내를 확인한다.",
         "","| 단원 | 연습문제 | 설계 프로젝트 |","|---|---|---|"]
for num,c in data["BOOK"].items():
    f=data["FIELD"][num]
    p=f"{int(num):02}"
    base=Path('exercises',p)
    d=data['DESIGN'][num]
    catalog.append(f"| [{p} {c['title']}](./{p}/README.md) | [{d['title']}](./{p}/design_{p}.py) | {c['practical']['name']} |")
    a=c["principle"]
    seminar=c["seminar"]
    review=["# "+seminar["title"],"",seminar["setup"],""]
    for t,b in seminar["sections"]:review.extend(["## "+t,"",b,""])
    review.extend(["## 근거 읽기","","```text",seminar["trace"],"```","",seminar["read"],"","## 응용 실험","",seminar["lab"],""])
    for q,ans in seminar["dialog"]:review.extend(["### "+q,"",ans,""])
    review+=["## 참고 강의와 원문",""]+["- ["+title+"]("+url+") · "+use for title,url,use in seminar["sources"]]
    put(base/"review.md","\n".join(review))
    rows=[f"# {p} · {c['title']}","",c["connection"][0],"",c["connection"][1],"",c["intro"],"", "[심화 이론과 응용 실험](./review.md)","", "## 핵심 원리","",a["core"],"","### 예시로 이해하기","",a["example"],"", "## 이론 수업과 코드 예제", "", "먼저 본문과 풀이를 읽고 웹 교과서의 개념 실험에서 입력을 바꿔 본다. 코드 예제는 교과서의 내장 편집기에서 실행할 수 있다. 파일로 내려받은 경우에는 Python 3.12 이상으로 실행한다.",""]
    labplan=c['practical']
    stage=next(n for end,n in [(3,'firmware'),(5,'zephyr'),(9,'linux-system'),(12,'feedback'),(15,'motion'),(18,'edge-ai')] if int(num)<=end)
    unit_rows=[
        f"## 프로젝트 실습 {p} · "+labplan['name'],"",labplan['summary'],"",labplan['environment'],"",
        "### 시작하기 전에","",labplan['previous'],"","### 이번에 할 일","",labplan['plan'],"",
        f"[결과 해설 · {data['PLATFORM']['study'][num]['title']}](../../platform/study/{p}.md)","",
        f"[종합설계 단계별 안내](../../platform/design/{stage}.md) · [준비물](../../platform/MATERIALS.md) · [가상 MCU 대체 경로](../../platform/virtual.md)","",
        "아래 명령은 `platform` 폴더에서 실행하세요.","","```bash",labplan['commands'],"```","","### 결과 확인과 다음 단계","",labplan['result'],""]
    for i,l in enumerate(c["lessons"],1):
        lab=l['lab']
        filename=f'lesson_{p}-{i:02}.py'
        rows.extend([f"### {i}. {l['topic']}","",f"**{l['title']}**","",l['goal'],""])
        for title,paragraph in l['theory']:
            rows.extend(["**"+title+"**","",paragraph,""])
        rows.extend(["**계산과 적용**","",l["example"],"",f"**코드 예제**　[{lab['title']}](./{filename})","",lab['task'],"","```sh","python "+filename,"```","","예상 출력","","```text",lab["output"],"```","",lab["change"],"",lab["debug"],""])
        dest,body=l['connection']
        owner,idx=map(int,dest.split('-'))
        target=data["BOOK"][str(owner)]["lessons"][idx-1]
        rows.extend(["**연계 수업**　["+dest+" "+target["title"]+f"](../{owner:02}/README.md)","",body,"",
                     f"[관련 코드 예제 · {target['lab']['title']}](../{owner:02}/lesson_{dest}.py)",""])
    rows.extend(unit_rows)
    for kind,key in [('design','starter'),('solution','answer')]:
        put(base/f'{kind}_{p}.py', '# '+d['title']+'\n# '+d['task']+'\n'+d[key]+d['checks'])
    rows.extend(["## 연습문제 · "+d['title'],"","연결 수업  "+", ".join(d['pre']),"",d['why'],"",d['task'],"",
                 f"[시작 코드와 시험](./design_{p}.py) · [참조 풀이](./solution_{p}.py)","",
                 f"함수를 완성하고 `python design_{p}.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.","",
                 "### 힌트","",d['hint'],"","### 풀이 해설","",d['reason'],"","### 다른 조건에 적용하기","",d['transfer'][0],"",d['transfer'][1],""])
    if p=='18':
        for filename in ['telemetry.c','pipeline.py']:
            put(base/filename,(Path('labkit/18')/filename).read_text(encoding='utf8'))
        put(base/'cart.py' ,Path('labkit/18/cart.py').read_text(encoding='utf8'))
        rows.extend(["### 카트 시험 · 차동구동 카트","","[cart.py](./cart.py)를 같은 폴더에서 실행한다. 기본값은 참조 풀이를 사용한다. 직접 작성한 코드를 시험하려면 import 문에서 solution_18을 design_18로 바꾼다.",
          "","2초간 같은 비율 제한과 개별 제한을 비교한다. 원의 중심은 (0, 300) mm다. 통신이 끊긴 시험에서는 정지 명령 160 ms와 최종 자세 1.472 rad를 확인한다. 세 경우의 검사에 성공하면 cart OK가 출력된다.",""])
        rows.extend(["### 카트 주행 시험 · 펌웨어에서 AI와 제어까지","","[telemetry.c](./telemetry.c)는 호스트에서 가상 센서의 순번·측정 시각·횡오차·검사합을 9바이트로 인코딩한다. [pipeline.py](./pipeline.py)는 데이터를 검증하고 시연에서 학습한 선형 모델을 바퀴 제어 함수와 연결한다. 아래 예시는 리눅스에서 이 폴더에 있는 파일을 실행한다. telemetry.bin이 있으면 새로 쓰므로 작업용 복사본에서 실행한다.","","```sh","cc -std=c11 -Wall -Wextra telemetry.c -o telemetry","./telemetry","python3 pipeline.py","```","","source=telemetry.bin frames=6 bytes=54를 확인한다. 파일이 없을 때 쓰는 내장 기준 입력은 source=golden으로 구분된다. 두 경우 모두 합성 입력이며 실제 하드웨어 측정값과 구분한다. 기본 함수는 solution_18.py에서 가져온다. 직접 구현한 함수를 시험하려면 첫 줄을 from design_18 import solve로 바꾼다.","","시연 5개로 학습한 모델을 별도 표본 3개로 평가한다. 회전 속도의 평균절대오차는 기준 모델 0.1133 rad/s, 학습 모델 0.0133 rad/s다. 수신 시험 10건에서 5건 수용, 5건 거부, 최고 속도 400 mm/s와 마지막 pipeline OK를 확인한다. 지연 80 ms와 81 ms의 결과 및 마지막으로 수용한 순번이 달라지는 이유를 기록한다.",""])
    e=c['evidence']
    rows.extend(["## 포트폴리오 · "+e['artifact'],"","### 구현할 내용","",e['build'],"","### 비교 실험","",e['measure'],"","### 추가로 수집할 자료","",e['extend'],"","### 설계 검토 질문","",e['question'],""])
    put(base/'portfolio.md',"\n".join(["# "+p+" · "+e['artifact'],"","## 실행 환경과 직접 구현한 범위","","## 설계 선택과 대안","","## 실험 재현 명령과 입력","","| 조건 | 예상 | 측정 결과와 단위 | 차이와 원인 |","| --- | --- | --- | --- |","| 기준 | | | |","| 변경 | | | |","","## 실패 원인과 수정 후 재시험","","## 검증하지 못한 범위","","## 설계 검토","",e['question'],""]))
    rows.extend(["[실험 기록 양식](./portfolio.md)",""])
    rows.extend(["## 응용 예제 (선택) · "+f["title"],"",f['env'],"",f["aim"],""])
    for i,(title,body,code) in enumerate(f['steps'],1):
        rows.extend([f"### {i}. {title}","",body,""])
        if re.fullmatch(r'[\w.-]+\.(?:c|py|dts|ld|sh)',title):
            put(base/title,code)
            rows.extend([f"[{title}](./{title})",""])
        for m in re.finditer(r"^cat > (sensor\.c|CMakeLists\.txt|prj\.conf|src/main\.c) <<'([A-Z]+)'\n(.*?)^\2$",code,re.M|re.S):
            name,_,text=m.groups()
            rel=name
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
    rows.extend(["","## 단원 마무리","",a["check"][0],"","<details><summary>모범 답안 보기</summary>","",a["check"][1],"","</details>","",c["connection"][2],"","<details><summary>풀이와 설계 이유</summary>","",c["connection"][3],"","</details>","",a["next"] if int(num)<18 else "[최종 결과 비교](../../platform/design/integration.md)",""])
    put(base/'README.md','\n'.join(rows))
put(Path('exercises','README.md'),'\n'.join(catalog))

