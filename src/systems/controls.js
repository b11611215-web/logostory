// 조작 입력 모음: 키보드 (+ 5단계에서 스마트폰 터치 버튼이 window.VPAD로 들어옴)
//   이동: 방향키 / WASD
//   A(결정·말 걸기): Z, 스페이스, 엔터
//   B(취소·달리기): X, Shift
//   메뉴: Esc, M
const DIRS = ['up', 'down', 'left', 'right'];

export class Controls {
  constructor(scene) {
    const K = Phaser.Input.Keyboard.KeyCodes;
    const kb = scene.input.keyboard;
    const map = {
      up: [K.UP, K.W], down: [K.DOWN, K.S], left: [K.LEFT, K.A], right: [K.RIGHT, K.D],
      a: [K.Z, K.SPACE, K.ENTER], b: [K.X, K.SHIFT], menu: [K.ESC, K.M],
    };
    this.keys = {};
    this.codeToName = {};
    for (const [name, codes] of Object.entries(map)) {
      this.keys[name] = codes.map((c) => kb.addKey(c, false)); // false: 글자 입력창을 방해하지 않음
      for (const c of codes) this.codeToName[c] = name;
    }
    // 아주 짧게 톡 눌렀다 뗀 키도 놓치지 않도록 눌림을 기억해 둠
    this.latch = {};
    kb.on('keydown', (e) => {
      if (e.repeat) return;
      const name = this.codeToName[e.keyCode];
      if (name) this.latch[name] = true;
    });

    this.prev = { a: true, b: true, menu: true }; // 장면이 바뀔 때 누르고 있던 키는 무시
    this.held = [];
    this.dir = null;
    this.justDir = null;
    this.justA = this.justB = this.justMenu = false;
    this.holdB = false;
  }

  // 다른 화면에서 돌아왔을 때: 그 화면에서 누른 키가 넘어오지 않게
  reset() {
    this.prev = { a: true, b: true, menu: true };
    this.latch = {};
    this.held = [];
    this.justA = this.justB = this.justMenu = false;
    this.justDir = null;
  }

  update() {
    const v = window.VPAD || {};
    const vl = window.VPAD_LATCH || {};
    const isDown = (name) => this.keys[name].some((k) => k.isDown) || !!v[name];
    const latched = (name) => {
      const l = this.latch[name] || vl[name];
      this.latch[name] = false; vl[name] = false;
      return !!l;
    };

    for (const btn of ['a', 'b', 'menu']) {
      const now = isDown(btn);
      const tap = latched(btn);
      this['just' + btn[0].toUpperCase() + btn.slice(1)] = (now && !this.prev[btn]) || (tap && !this.prev[btn]) || (tap && !now);
      this.prev[btn] = now;
    }
    this.holdB = isDown('b');

    const pressed = DIRS.filter(isDown);
    this.justDir = null;
    for (const d of pressed) {
      if (!this.held.includes(d)) { this.held.push(d); this.justDir = d; }
    }
    this.held = this.held.filter((d) => pressed.includes(d));
    this.dir = this.held[this.held.length - 1] || null; // 가장 최근에 누른 방향
    for (const d of DIRS) {
      if (latched(d) && !pressed.includes(d)) { this.justDir = d; this.dir = this.dir || d; }
    }
  }
}
