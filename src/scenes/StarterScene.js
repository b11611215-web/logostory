// 스타터 로고스 3마리 중 하나 고르기 (교회 안, 필드 위에 겹쳐 뜸)
import { WIDTH, HEIGHT } from '../config.js';
import { Controls } from '../systems/controls.js';
import { addText, drawPanel } from '../systems/ui.js';
import { state } from '../systems/state.js';
import { josa } from '../systems/text.js';
import { playJingle, sfx } from '../systems/audio.js';

export class StarterScene extends Phaser.Scene {
  constructor() { super('Starter'); }

  create() {
    const data = window.GAME_DATA;
    this.ids = data.starters;
    this.mons = this.ids.map((id) => ({ id, ...data.monsters[id] }));

    this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x101428, 0.82).setOrigin(0);
    addText(this, 160, 14, '함께 걸을 로고스를 골라 주세요', { color: '#fff3c4' }).setOrigin(0.5, 0);

    this.cards = this.mons.map((m, i) => {
      const x = 12 + i * 102, y = 40;
      const g = this.add.graphics();
      const spr = this.add.sprite(x + 46, y + 44, 'pet_' + m.id, 0).setScale(3);
      const name = addText(this, x + 46, y + 74, m.name, {}).setOrigin(0.5, 0);
      const zone = this.add.zone(x, y, 92, 96).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        if (this.confirming) return;
        if (this.cursor === i) this.askConfirm(); else { this.cursor = i; this.refresh(); }
      });
      return { x, y, g, spr, name };
    });

    this.descG = drawPanel(this.add.graphics(), 8, 144, WIDTH - 16, 88);
    this.desc = addText(this, 18, 154, '', { wrap: WIDTH - 36, lineSpacing: 5 });
    this.ref = addText(this, WIDTH - 18, 154, '', { color: '#6a6f8a' }).setOrigin(1, 0);

    // 확인 상자
    this.confirmBox = this.add.container(0, 0).setVisible(false);
    const cg = drawPanel(this.add.graphics(), 60, 92, 200, 56);
    this.confirmText = addText(this, 160, 102, '', {}).setOrigin(0.5, 0);
    this.yesNo = ['예', '아니요'].map((label, i) => {
      const t = addText(this, 125 + i * 70, 126, label, {}).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { this.choice = i; this.decide(); });
      return t;
    });
    this.confirmBox.add([cg, this.confirmText, ...this.yesNo]);

    this.cursor = 0;
    this.confirming = false;
    this.controls = new Controls(this);
    this.refresh();
  }

  refresh() {
    this.cards.forEach((c, i) => {
      const sel = i === this.cursor;
      c.g.clear();
      drawPanel(c.g, c.x, c.y, 92, 96, sel ? { fill: 0xfff6d8, accent: 0xf0b040 } : { fill: 0xd8dce8, accent: 0x9aa4c0 });
      c.spr.setAlpha(sel ? 1 : 0.6);
      this.tweens.killTweensOf(c.spr);
      c.spr.y = c.y + 44;
      if (sel) this.tweens.add({ targets: c.spr, y: c.y + 40, duration: 260, yoyo: true, repeat: -1 });
    });
    const m = this.mons[this.cursor];
    this.desc.setText(`${m.name}\n${m.desc}`);
    this.ref.setText(`모티브: ${m.ref}`);
  }

  askConfirm() {
    const m = this.mons[this.cursor];
    this.confirming = true;
    this.choice = 0;
    this.confirmText.setText(`${m.name}${josa(m.name, '과/와')} 함께할까요?`);
    this.confirmBox.setVisible(true);
    this.refreshYesNo();
  }

  refreshYesNo() {
    this.yesNo.forEach((t, i) => t.setText((i === this.choice ? '▶' : ' ') + ['예', '아니요'][i]));
  }

  decide() {
    if (this.choice === 0) {
      const id = this.ids[this.cursor];
      state.party = [{ species: id, level: 5, exp: 0 }];
      playJingle('evolved');
      this.scene.stop();
      this.scene.resume('Field', { starter: id });
    } else {
      this.confirming = false;
      this.confirmBox.setVisible(false);
    }
  }

  update() {
    this.controls.update();
    const c = this.controls;
    if (this.confirming) {
      if (c.justDir === 'left' || c.justDir === 'right') { this.choice = 1 - this.choice; this.refreshYesNo(); sfx('cursor'); }
      if (c.justA) this.decide();
      if (c.justB) { this.choice = 1; this.decide(); }
      return;
    }
    if (c.justDir === 'left' || c.justDir === 'right') {
      this.cursor = (this.cursor + (c.justDir === 'right' ? 1 : -1) + this.cards.length) % this.cards.length;
      this.refresh();
      sfx('cursor');
    }
    if (c.justA) this.askConfirm();
  }
}
