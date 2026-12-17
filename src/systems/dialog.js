// 화면 아래 대화창: 한 글자씩 나오고, A(또는 B)로 넘김
import { drawPanel, addText } from './ui.js';
import { format } from './text.js';
import { SETTINGS, TEXT_SPEEDS } from './settings.js';
import { sfx } from './audio.js';

const LINES_PER_PAGE = 2;

export class DialogBox {
  constructor(scene) {
    this.scene = scene;
    const W = scene.scale.width, H = scene.scale.height;
    this.h = 50;
    this.y = H - this.h - 4;
    this.g = drawPanel(scene.add.graphics(), 4, this.y, W - 8, this.h).setScrollFactor(0).setDepth(5000);
    this.text = addText(scene, 14, this.y + 10, '', { wrap: W - 34, lineSpacing: 6 })
      .setScrollFactor(0).setDepth(5001);
    this.arrow = scene.add.triangle(W - 18, this.y + this.h - 10, 0, 0, 8, 0, 4, 5, 0x2a2a3a)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(5001);
    scene.tweens.add({ targets: this.arrow, y: '+=2', duration: 350, yoyo: true, repeat: -1 });
    this.open = false;
    this.setVisible(false);
  }

  setVisible(v) {
    this.g.setVisible(v); this.text.setVisible(v); this.arrow.setVisible(false);
  }

  // lines: 대사 배열, onDone: 다 읽은 뒤 실행할 일
  show(lines, onDone) {
    this.pages = [];
    for (const line of lines) {
      const wrapped = this.text.getWrappedText(format(line));
      for (let i = 0; i < wrapped.length; i += LINES_PER_PAGE) {
        this.pages.push(wrapped.slice(i, i + LINES_PER_PAGE).join('\n'));
      }
    }
    this.onDone = onDone;
    this.page = 0;
    this.open = true;
    this.setVisible(true);
    this.startPage();
  }

  startPage() {
    this.full = this.pages[this.page];
    this.shown = 0;
    this.text.setText('');
    this.arrow.setVisible(false);
  }

  update(controls, delta) {
    if (!this.open) return;
    const press = controls.justA || controls.justB;
    if (this.shown < this.full.length) {
      if (press) this.shown = this.full.length;
      else {
        this.shown = Math.min(this.full.length, this.shown + (TEXT_SPEEDS[SETTINGS.textSpeed] * delta) / 1000);
        sfx('blip');
      }
      this.text.setText(this.full.slice(0, Math.floor(this.shown)));
      if (this.shown >= this.full.length) this.arrow.setVisible(true);
      return;
    }
    if (press) {
      sfx('cursor');
      this.page++;
      if (this.page < this.pages.length) this.startPage();
      else this.close();
    }
  }

  close() {
    this.open = false;
    this.setVisible(false);
    const cb = this.onDone;
    this.onDone = null;
    if (cb) cb();
  }
}
