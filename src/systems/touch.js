// 스마트폰·태블릿 터치 버튼 (방향 패드, A, B, 메뉴)
//   - 터치 화면이면 자동으로 나타나요. 컴퓨터에서 보고 싶으면 주소 끝에 ?pad=1 을 붙이세요.
//   - 누르고 있는 버튼은 window.VPAD, 톡 누른 버튼은 window.VPAD_LATCH 로 controls.js 에 전달돼요.

const params = new URLSearchParams(location.search);
export const TOUCH = params.get('pad') === '1' ||
  (params.get('pad') !== '0' && (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0));

// 화면 안내 문구에 쓰는 버튼 이름 (터치면 화면 버튼 이름, 아니면 키보드 키)
export const KEY = TOUCH
  ? { a: 'A', b: 'B', menu: '메뉴 버튼', move: '십자 버튼', pick: '십자 버튼으로 고르고 A로 결정' }
  : { a: 'Z', b: 'X', menu: 'M 또는 Esc 키', move: '방향키', pick: '방향키로 고르고 Z(또는 엔터)로 결정' };

const DIRS = ['up', 'down', 'left', 'right'];

export function setupTouch() {
  window.VPAD = window.VPAD || {};
  window.VPAD_LATCH = window.VPAD_LATCH || {};
  if (!TOUCH) return;
  document.body.classList.add('touch');

  const pad = document.createElement('div');
  pad.id = 'vpad';
  pad.innerHTML = `
    <div id="vp-dpad" aria-label="방향 버튼">
      <span class="arm up"></span><span class="arm down"></span>
      <span class="arm left"></span><span class="arm right"></span>
      <span class="hub"></span>
    </div>
    <div id="vp-ab">
      <div class="vp-btn" data-k="b"><b>B</b><small>취소·달리기</small></div>
      <div class="vp-btn" data-k="a"><b>A</b><small>결정·말 걸기</small></div>
    </div>
    <div id="vp-menu" class="vp-btn" data-k="menu"><b>메뉴</b></div>`;
  document.body.appendChild(pad);

  const V = window.VPAD, L = window.VPAD_LATCH;
  // 살짝 떨림 (안드로이드만 지원, 아이폰은 조용히 넘어감)
  const buzz = () => { if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(8); };

  // ----- 십자 버튼: 손가락을 떼지 않고 미끄러뜨려도 방향이 바뀜 -----
  const dpad = pad.querySelector('#vp-dpad');
  let dpadPointer = null, curDir = null;
  const setDir = (d) => {
    if (d === curDir) return;
    for (const k of DIRS) V[k] = false;
    dpad.dataset.dir = d || '';
    curDir = d;
    if (d) { V[d] = true; L[d] = true; buzz(); }
  };
  const dirFrom = (e) => {
    const r = dpad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * 0.12) return curDir; // 한가운데는 그대로 유지
    return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  };
  dpad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dpadPointer = e.pointerId;
    try { dpad.setPointerCapture(e.pointerId); } catch (_) { /* 일부 브라우저 */ }
    setDir(dirFrom(e));
  });
  dpad.addEventListener('pointermove', (e) => { if (e.pointerId === dpadPointer) setDir(dirFrom(e)); });
  const dpadUp = (e) => { if (e.pointerId === dpadPointer) { dpadPointer = null; setDir(null); } };
  dpad.addEventListener('pointerup', dpadUp);
  dpad.addEventListener('pointercancel', dpadUp);

  // ----- A, B, 메뉴 버튼 -----
  for (const btn of pad.querySelectorAll('.vp-btn')) {
    const k = btn.dataset.k;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_) { /* 일부 브라우저 */ }
      V[k] = true; L[k] = true;
      btn.classList.add('on');
      buzz();
    });
    const up = () => { V[k] = false; btn.classList.remove('on'); };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  }

  // 길게 누를 때 뜨는 메뉴·확대 막기
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  // 다른 앱으로 갔다 오면 눌림 상태 초기화
  document.addEventListener('visibilitychange', () => {
    for (const k of Object.keys(V)) V[k] = false;
    setDir(null);
  });
}
