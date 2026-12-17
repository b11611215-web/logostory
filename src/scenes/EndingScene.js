// 엔딩: 성탄 전야, 밤의 이응다리에 다섯 등불이 하나씩 켜지고 → 교회로 돌아가 인사
import { WIDTH, HEIGHT } from '../config.js';
import { Controls } from '../systems/controls.js';
import { DialogBox } from '../systems/dialog.js';
import { addText } from '../systems/ui.js';
import { state, leadPet, playerTex } from '../systems/state.js';
import { BADGES } from '../systems/story.js';
import { saveGame } from '../systems/save.js';
import { playMusic, playJingle, sfx } from '../systems/audio.js';

const CX = 160, CY = 104, RX = 120, RY = 34;   // 이응다리 고리 (화면 가운데)

export class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }

  create() {
    this.controls = new Controls(this);
    this.dialog = new DialogBox(this);
    this.drawNight();
    playMusic('night');
    this.cameras.main.fadeIn(900, 255, 240, 200);

    // 다리 위 사람들: 나, 로고스, 예준, 전도사님
    const y = CY + RY + 26;
    this.add.sprite(CX - 30, y, playerTex(), 3).setOrigin(0.5, 1).setScale(2);
    if (leadPet()) this.add.sprite(CX - 8, y, 'pet_' + leadPet().species, 2).setOrigin(0.5, 1).setScale(2);
    this.add.sprite(CX + 16, y, 'chr_yejun', 3).setOrigin(0.5, 1).setScale(2);
    this.add.sprite(CX + 40, y, 'chr_pastor', 3).setOrigin(0.5, 1).setScale(2);

    this.time.delayedCall(1000, () => this.dialog.show([
      '성탄 전야, 금강 이응다리.',
      '다리 위에는 세종 곳곳에서 만난 사람들이 모여 있었다.',
      '전도사님: "{name|아/야}, 다섯 말씀 배지를 하나씩 다리에 걸어 보렴."',
    ], () => this.lightLamps()));
  }

  drawNight() {
    const g = this.add.graphics();
    for (let i = 0; i < 12; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(0x0a1030), Phaser.Display.Color.ValueToColor(0x243060), 11, i);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b)).fillRect(0, i * 7, WIDTH, 7);
    }
    g.fillStyle(0xffffff);
    for (let i = 0; i < 50; i++) g.fillRect((i * 97) % WIDTH, (i * 41) % 70, 1, 1);
    g.fillStyle(0xfff4c0).fillCircle(268, 24, 9);                         // 달
    // 멀리 보이는 세종 아파트 불빛
    g.fillStyle(0x161c38);
    [[0, 56, 30], [34, 48, 24], [62, 60, 28], [230, 50, 26], [260, 44, 30], [294, 58, 26]].forEach(([x, yy, w]) => g.fillRect(x, yy, w, 84 - yy));
    g.fillStyle(0xffd870);
    for (let i = 0; i < 26; i++) g.fillRect([4, 40, 70, 236, 266, 300][i % 6] + (i * 7) % 18, 60 + (i * 5) % 20, 2, 2);
    // 강
    g.fillStyle(0x14244a).fillRect(0, 84, WIDTH, HEIGHT - 84);
    g.fillStyle(0x24386a);
    for (let x = 4; x < WIDTH; x += 22) g.fillRect(x, 96 + (x % 5) * 12, 10, 1);
    // 다리 (아직 불이 꺼진 상태)
    this.bridge = this.add.graphics();
    this.bridge.lineStyle(5, 0x5a6078).strokeEllipse(CX, CY, RX * 2, RY * 2);
    this.lamps = BADGES.map((b, i) => {
      const a = Math.PI + (i / (BADGES.length - 1)) * Math.PI;           // 고리 위쪽 반원에 다섯 개
      const x = CX + Math.cos(a) * RX, yy = CY + Math.sin(a) * RY;
      this.add.rectangle(x, yy + 6, 2, 10, 0x8a90a8);
      const off = this.add.circle(x, yy, 5, 0x3a4058);
      return { x, y: yy, b, off };
    });
  }

  lightLamps() {
    let i = 0;
    const next = () => {
      if (i >= this.lamps.length) { this.allLit(); return; }
      const L = this.lamps[i++];
      L.off.setFillStyle(L.b.color);
      const glow = this.add.circle(L.x, L.y, 11, L.b.color, 0);
      const core = this.add.circle(L.x, L.y, 3, 0xfff6c8, 0);
      this.tweens.add({ targets: glow, fillAlpha: 0.35, duration: 500 });
      this.tweens.add({ targets: core, fillAlpha: 1, duration: 500 });
      this.sparkle(L.x, L.y);
      sfx('inviteOk');
      this.cameras.main.flash(180, 255, 240, 200);
      this.time.delayedCall(500, () => this.dialog.show([`「${L.b.name}」의 등불이 켜졌다!  — ${L.b.verse}`], next));
    };
    next();
  }

  allLit() {
    this.bridge.clear().lineStyle(5, 0xffe08a).strokeEllipse(CX, CY, RX * 2, RY * 2);
    const glow = this.add.graphics();
    glow.lineStyle(9, 0xffd060, 0.25).strokeEllipse(CX, CY, RX * 2, RY * 2);
    this.cameras.main.flash(700, 255, 250, 220);
    playJingle('badge', 'title');
    for (let k = 0; k < 6; k++) this.time.delayedCall(k * 200, () => this.sparkle(CX + Phaser.Math.Between(-RX, RX), CY + Phaser.Math.Between(-RY, RY)));
    this.time.delayedCall(900, () => this.dialog.show([
      '이응다리 전체에 환한 불이 들어왔다!',
      '사람들: "와아아—!"',
      '예준: "{name}, 같이 해서 정말 즐거웠어. 다음엔 내가 꼭 이긴다!"',
      '전도사님: "하나님의 말씀은 우리가 걸어가는 길을 비추는 등불이란다. (시편 119:105)"',
      '전도사님: "오늘 배운 말씀들이 너희 마음에도 이 다리처럼 환하게 켜져 있길 바란다."',
      '{pet|이/가} 기쁜 듯이 폴짝폴짝 뛰었다.',
    ], () => this.credits()));
  }

  credits() {
    const shade = this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x0a0c1c, 0).setOrigin(0).setDepth(900);
    this.tweens.add({ targets: shade, fillAlpha: 0.85, duration: 800 });
    const caught = Object.keys(state.dex.caught).length;
    const total = Object.keys(window.GAME_DATA.monsters).length;
    const friends = state.party.map((p) => window.GAME_DATA.monsters[p.species].name).join(' · ');
    const lines = [
      '로고스토리 — 세종 말씀 모험', '',
      `${state.name || '나'}의 모험 기록`,
      `함께한 로고스: ${friends}`,
      `로고스 도감: ${caught} / ${total} · 말씀 배지: 5 / 5`, '',
      '만든 곳: 기독교대한감리회 세종산성교회 중고등부',
      '함께해 줘서 고마워요!', '',
      'THE END',
    ];
    const txt = addText(this, WIDTH / 2, HEIGHT + 10, lines.join('\n'), { color: '#f4ecd0', align: 'center', lineSpacing: 3 })
      .setOrigin(0.5, 0).setDepth(901);
    this.tweens.add({
      targets: txt, y: HEIGHT / 2 - txt.height / 2, duration: 4500, ease: 'Sine.out',
      onComplete: () => { this.waitKey = true; this.hint = addText(this, WIDTH - 8, HEIGHT - 18, '▶ 계속', { color: '#9aa4d0' }).setOrigin(1, 0).setDepth(901); },
    });
  }

  finish() {
    if (this.done) return;
    this.done = true;
    state.flags.ending = true;
    state.flags.lastHeal = { map: 'church', x: 6, y: 4, dir: 'up' };
    saveGame({ map: 'church', x: 6, y: 4, dir: 'up' });
    this.cameras.main.fadeOut(800);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Field', { map: 'church', x: 6, y: 4, dir: 'up', afterEnding: true }));
  }

  sparkle(x, y) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = this.add.rectangle(x, y, 3, 3, i % 2 ? 0xfff3a0 : 0xffffff).setDepth(50);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 18, alpha: 0, duration: 700, onComplete: () => s.destroy() });
    }
  }

  update(time, delta) {
    this.controls.update();
    const c = this.controls;
    if (this.dialog.open) { this.dialog.update(c, delta); return; }
    if (this.waitKey && (c.justA || c.justB || c.justMenu)) this.finish();
  }
}
