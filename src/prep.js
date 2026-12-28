function prepLessons() {
  return `<details class="co-prep">
    <summary>기초 준비 · 비트, 코드, 시간 단위</summary>
    <div class="co-basics">
      <div>
        <h3>비트와 바이트</h3>
        <p>0이나 1 중 하나를 담는 한 자리를 비트라고 한다. 2비트로는 00, 01, 10, 11의 네 가지를 나타내며, 이 교재에서는 8비트를 묶어 1바이트라고 한다.</p>
        <details>
          <summary>센서 값 하나가 16비트라면 몇 바이트일까?</summary>
          <p>8비트씩 두 묶음이므로 16 ÷ 8 = 2바이트다.</p>
        </details>
      </div>
      <div>
        <h3>C와 Python의 변수와 함수</h3>
        <p>변수는 값에 붙인 이름이고, 함수는 입력을 받아 정해진 일을 하는 코드다. 아래 함수는 입력을 변수 <code>x</code>로 받고 <code>return</code>으로 두 배가 된 값을 돌려준다.<br>C <code>int twice(int x) { return x * 2; }</code><br>Python <code>def twice(x): return x * 2</code></p>
        <details>
          <summary><code>twice(3)</code>을 실행하면 어떤 값을 돌려줄까?</summary>
          <p>두 언어 모두 <code>x</code>에 3을 넣어 3 × 2를 계산하므로 결과는 6이다.</p>
        </details>
      </div>
      <div>
        <h3>주기와 주파수</h3>
        <p>일정하게 반복하는 동작에서 한 번의 시작부터 다음 시작까지 걸리는 시간이 주기이고, 1초에 반복하는 횟수가 주파수다. 1초는 1,000밀리초(ms)이고, 1초에 한 번 반복하면 주파수는 1헤르츠(Hz)다.</p>
        <details>
          <summary>20 ms마다 한 번 측정하면 주파수는 얼마일까?</summary>
          <p>1초에 20 ms짜리 구간이 1,000 ÷ 20 = 50개 들어가므로 측정 주파수는 50 Hz다.</p>
        </details>
      </div>
    </div>
  </details>`;
}
