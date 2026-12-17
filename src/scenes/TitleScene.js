// 타이틀 화면
import { VERSION } from '../config.js';
import { Controls } from '../systems/controls.js';
import { addText } from '../systems/ui.js';
import { resetState } from '../systems/state.js';
import { QUIZ } from '../systems/quiz.js';
import { readSave, loadSave, savedTimeText } from '../systems/save.js';
import { KEY } from '../systems/touch.js';
import { playMusic, sfx, applyVolume } from '../systems/audio.js';
import { SETTINGS, saveSettings } from '../systems/settings.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.leaving = false;
    this.add.image(0, 0, 'title_bg').setOrigin(0);

    const logo = addText(this, 160, 62, '로고스토리', {
      size: 36, color: '#fff3c4', stroke: '#2a2350', strokeThickness: 6,
    }).setOrigin(0.5);
    this.tweens.add({ targets: logo, y: 66, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    addText(this, 160, 96, '세종 말씀 모험', { color: '#c8d4ff' }).setOrigin(0.5);

    // 걸어 다니는 주인공과 스타터들 (장식)
    const chars = [['chr_player', 0], ['chr_player_f', 0], ['pet_seed1', 0], ['pet_stone1', 0], ['pet_dove1', 0]];
    chars.forEach(([key, f], i) => {
      const s = this.add.sprite(104 + i * 28, 132, key, f).setScale(2);
      this.tweens.add({ targets: s, y: 128, duration: 300, yoyo: true, repeat: -1, delay: i * 120 });
    });

    const save = readSave();
    this.items = [
      { label: '새로 하기', enabled: true, act: () => this.newGame() },
      save
        ? { label: '이어하기', enabled: true, note: `(${save.name} · ${savedTimeText(save)})`, act: () => this.continueGame() }
        : { label: '이어하기', enabled: false, note: '(저장한 기록이 없어요)' },
    ];
    this.items.push({ label: '', enabled: true, sound: true, act: () => this.toggleSound() });
    this.cursor = save ? 1 : 0;
    this.add.graphics().fillStyle(0x101428, 0.8).fillRoundedRect(70, 150, 180, 56, 4);
    this.itemTexts = this.items.map((it, i) => {
      const t = addText(this, 160, 160 + i * 18, it.label + (it.note ? ' ' + it.note : ''), {
        color: it.enabled ? '#ffffff' : '#7a7f9a',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { this.cursor = i; this.choose(); });
      return t;
    });
    this.pointer = addText(this, 0, 0, '▶', { color: '#ffd36a' }).setOrigin(0.5);
    this.soundLabel();
    this.updateCursor();
    playMusic('title');

    // 퀴즈 파일에 실수가 있으면 안내
    if (QUIZ.problems.length) {
      addText(this, 160, 202, '※ ' + QUIZ.problems[0] + ' (tools/quiz-check.html)', { color: '#ff9a8a' }).setOrigin(0.5);
    }

    addText(this, 160, 218, KEY.pick, { color: '#9aa4d0' }).setOrigin(0.5);
    addText(this, 316, 236, VERSION, { color: '#5a6090' }).setOrigin(1, 1);

    this.controls = new Controls(this);
    this.cameras.main.fadeIn(400);
  }

  updateCursor() {
    const t = this.itemTexts[this.cursor];
    this.pointer.setPosition(t.x - t.width / 2 - 12, t.y);
  }

  choose() {
    const it = this.items[this.cursor];
    if (it.enabled && it.act) { sfx('select'); it.act(); } else sfx('bump');
  }

  // 소리 켜기/끄기 (배경음 + 효과음을 함께)
  toggleSound() {
    const on = SETTINGS.music > 0 || SETTINGS.sfx;
    if (on) { SETTINGS.music = 0; SETTINGS.sfx = false; } else { SETTINGS.music = 2; SETTINGS.sfx = true; }
    saveSettings(); applyVolume();
    this.soundLabel();
    if (!on) playMusic('title');
  }

  soundLabel() {
    const on = SETTINGS.music > 0 || SETTINGS.sfx;
    this.itemTexts[2].setText(on ? '소리: 켜짐 ♪' : '소리: 꺼짐').setColor(on ? '#ffffff' : '#9aa0b8');
  }

  continueGame() {
    if (this.leaving) return;
    const pos = loadSave();
    if (!pos) return;
    this.leaving = true;
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Field', pos));
  }

  newGame() {
    if (this.leaving) return;
    this.leaving = true;
    resetState();
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Name'));
  }

  update() {
    this.controls.update();
    const c = this.controls;
    if (c.justDir === 'up' || c.justDir === 'down') {
      this.cursor = (this.cursor + (c.justDir === 'down' ? 1 : -1) + this.items.length) % this.items.length;
      this.updateCursor();
      sfx('cursor');
    }
    if (c.justA) this.choose();
  }
}
