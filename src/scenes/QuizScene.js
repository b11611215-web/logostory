// 필드에서 푸는 짧은 퀴즈 (말씀 장애물 등). 전투 없이 문제만 풀고 결과를 필드로 돌려줌
//   열 때: this.scene.launch('Quiz', { scope, diff, count, fallback, title })  diff: 난이도 1~5
//   문제마다 10초 제한 (실제 시계로 잼: 다른 창에 다녀와도 시간은 흐름)
//   끝나면: Field가 resume 되며 { quiz: { ok: true/false } }를 받음
import { WIDTH, HEIGHT } from '../config.js';
import { Controls } from '../systems/controls.js';
import { addText, drawPanel } from '../systems/ui.js';
import { pickQuestion, scopeLabel, answerText, STARS, QUIZ_SECONDS } from '../systems/quiz.js';
import { sfx } from '../systems/audio.js';
import { TOUCH } from '../systems/touch.js';


export class QuizScene extends Phaser.Scene {
  constructor() { super('Quiz'); }

  init(o) {
    this.o = o;
    this.total = o.count || 1;
    this.done = 0;
    this.used = new Set();
  }

  create() {
    this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x101018, 0.6).setOrigin(0);
    this.head = drawPanel(this.add.graphics(), 6, 6, WIDTH - 12, 92);
    this.tag = addText(this, 16, 14, '', { size: 12, color: '#6a6f88' });
    this.count = addText(this, WIDTH - 16, 14, '', { size: 12, color: '#6a6f88' }).setOrigin(1, 0);
    this.qText = addText(this, 16, 34, '', { wrap: WIDTH - 40, lineSpacing: 5 });
    this.hint = addText(this, WIDTH / 2, HEIGHT - 12, TOUCH ? 'A: 고르기 · B: 그만두기' : 'Z: 고르기 · X: 그만두기', { size: 12, color: '#e8e8f0' }).setOrigin(0.5);

    // 보기 4개 (OX는 2개만 씀)
    this.btns = [];
    for (let i = 0; i < 4; i++) {
      const b = { x: 10, y: 104 + i * 27, w: WIDTH - 20, h: 24 };
      b.g = this.add.graphics();
      b.t = addText(this, b.x + 12, b.y + 5, '');
      b.zone = this.add.zone(b.x, b.y, b.w, b.h).setOrigin(0).setInteractive();
      b.zone.on('pointerdown', () => { if (this.mode === 'ask' && i < this.choiceCount()) { this.cursor = i; this.pick(); } });
      this.btns.push(b);
    }
    this.controls = new Controls(this);
    this.next();
  }

  choiceCount() { return this.q.type === 'ox' ? 2 : this.q.choices.length; }
  choiceLabel(i) { return this.q.type === 'ox' ? ['O  (맞다)', 'X  (아니다)'][i] : `${i + 1}. ${this.q.choices[i]}`; }
  correctIdx() { return this.q.type === 'ox' ? (this.q.answer ? 0 : 1) : this.q.answer; }

  next() {
    this.q = pickQuestion(this.o.scope || 'all', this.used, this.o.diff || 3, this.o.fallback || 'genesis');
    if (!this.q) { this.finish(false); return; }
    this.cursor = 0;
    this.mode = 'ask';
    const typeName = { choice: '4지선다', ox: 'OX', blank: '빈칸' }[this.q.type];
    this.tag.setText(`${scopeLabel(this.q.scope)} · ${STARS(this.q.difficulty)} · ${typeName}`);
    this.count.setText(this.total > 1 ? `${this.done + 1} / ${this.total}` : '');
    this.qText.setText(this.q.question);
    this.deadline = performance.now() + QUIZ_SECONDS * 1000;
    this.secShown = -1;
    this.paint();
  }

  paint(result) {
    const n = this.choiceCount();
    this.btns.forEach((b, i) => {
      const on = i < n;
      b.g.clear(); b.t.setVisible(on);
      if (!on) return;
      let look = { fill: 0xfcfaf4, accent: 0xc8cce0 };
      if (!result && i === this.cursor) look = { fill: 0xfff0c0, accent: 0xf0b040 };
      if (result) {
        if (i === this.correctIdx()) look = { fill: 0xc8f0c0, accent: 0x40a050 };
        else if (i === result.picked) look = { fill: 0xf8c8c8, accent: 0xd05050 };
        else look = { fill: 0xe4e6ee, accent: 0xc8cce0 };
      }
      drawPanel(b.g, b.x, b.y, b.w, b.h, look);
      b.t.setText(this.choiceLabel(i)).setScale(1);
      if (b.t.width > b.w - 24) b.t.setScale((b.w - 24) / b.t.width, 1);
    });
  }

  pick(timeUp = false) {
    if (timeUp) this.cursor = -1;
    const ok = this.cursor === this.correctIdx();
    this.mode = 'result';
    this.paint({ picked: this.cursor });
    sfx(ok ? 'correct' : 'wrong');
    if (ok) {
      this.done++;
      this.qText.setText(this.done >= this.total ? '정답! 잘했어요!' : '정답! 다음 문제!');
      this.lastOk = true;
    } else {
      const ex = this.q.explain ? `\n${this.q.explain}` : '';
      this.qText.setText(`${timeUp ? '시간이 다 됐어요! ' : '아쉬워요! '}정답은 「${answerText(this.q)}」 (${this.q.ref})${ex}`);
      this.lastOk = false;
    }
  }

  update() {
    this.controls.update();
    const c = this.controls;
    if (this.mode === 'ask') {
      const n = this.choiceCount();
      if (c.justDir === 'up') { this.cursor = (this.cursor + n - 1) % n; sfx('cursor'); this.paint(); }
      if (c.justDir === 'down') { this.cursor = (this.cursor + 1) % n; sfx('cursor'); this.paint(); }
      if (c.justA) this.pick();
      else if (c.justB) { sfx('cancel'); this.finish(false, true); }
      else {
        const sec = Math.max(0, Math.ceil((this.deadline - performance.now()) / 1000));
        if (sec !== this.secShown) {
          this.secShown = sec;
          const n = this.total > 1 ? `${this.done + 1} / ${this.total} · ` : '';
          this.count.setText(`${n}${sec}초`).setColor(sec <= 3 ? '#d04848' : '#6a6f88');
          if (sec <= 5 && sec > 0) sfx('cursor');
        }
        if (sec <= 0) this.pick(true);
      }
    } else if (this.mode === 'result' && (c.justA || c.justB)) {
      if (!this.lastOk) this.finish(false);
      else if (this.done >= this.total) this.finish(true);
      else this.next();
    }
  }

  finish(ok, gaveUp = false) {
    if (this.mode === 'end') return;
    this.mode = 'end';
    this.scene.stop();
    this.scene.resume('Field', { quiz: { ok, gaveUp } });
  }
}
