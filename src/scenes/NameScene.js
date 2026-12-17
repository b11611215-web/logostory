// 성별 고르기 → 이름 입력 화면 (스마트폰에서는 폰 키보드가 올라옴)
import { addText, drawPanel } from '../systems/ui.js';
import { state, playerTex } from '../systems/state.js';
import { Controls } from '../systems/controls.js';
import { TOUCH } from '../systems/touch.js';
import { sfx } from '../systems/audio.js';

const GENDERS = [{ id: 'm', label: '남자', tex: 'chr_player' }, { id: 'f', label: '여자', tex: 'chr_player_f' }];

export class NameScene extends Phaser.Scene {
  constructor() { super('Name'); }

  create() {
    this.cameras.main.setBackgroundColor('#2a3060');
    this.controls = new Controls(this);
    this.cameras.main.fadeIn(300);
    this.pickGender();
  }

  // ---------- 1. 성별 고르기 ----------
  pickGender() {
    this.mode = 'gender';
    this.cursor = state.gender === 'f' ? 1 : 0;
    const ui = this.genderUi = this.add.container(0, 0);
    ui.add(drawPanel(this.add.graphics(), 40, 16, 240, 150));
    ui.add(addText(this, 160, 26, '어떤 친구로 모험할까?', {}).setOrigin(0.5));
    this.boxes = this.add.graphics();
    ui.add(this.boxes);
    this.gSprites = GENDERS.map((g, i) => {
      const x = 110 + i * 100;
      const spr = this.add.sprite(x, 92, g.tex, 0).setScale(4);
      const t = addText(this, x, 132, g.label, {}).setOrigin(0.5);
      const zone = this.add.zone(x - 40, 44, 80, 104).setOrigin(0).setInteractive();
      zone.on('pointerdown', () => {
        if (this.mode !== 'gender') return;
        if (this.cursor === i) this.chooseGender(); else { this.cursor = i; this.paintGender(); sfx('cursor'); }
      });
      ui.add([spr, t, zone]);
      return spr;
    });
    ui.add(addText(this, 160, 152, TOUCH ? '눌러서 고르고, 한 번 더 누르면 정해져요' : '← → 로 고르고 Z로 정해요', { size: 12, color: '#6a6f88' }).setOrigin(0.5));
    this.paintGender();
  }

  paintGender() {
    const g = this.boxes.clear();
    GENDERS.forEach((_, i) => {
      const on = i === this.cursor;
      g.lineStyle(2, on ? 0xf0b040 : 0xc8cce0).fillStyle(on ? 0xfff0c0 : 0xfcfaf4);
      g.fillRoundedRect(110 + i * 100 - 40, 44, 80, 104, 6).strokeRoundedRect(110 + i * 100 - 40, 44, 80, 104, 6);
    });
    // 고른 쪽만 살짝 통통 뛰기
    this.gSprites.forEach((s, i) => {
      this.tweens.killTweensOf(s);
      s.y = 92;
      s.setFrame(i === this.cursor ? 1 : 0);
      if (i === this.cursor) this.tweens.add({ targets: s, y: 88, duration: 300, yoyo: true, repeat: -1 });
    });
  }

  chooseGender() {
    this.mode = 'busy';
    state.gender = GENDERS[this.cursor].id;
    sfx('select');
    this.genderUi.destroy();
    this.askName();
  }

  update() {
    if (this.mode !== 'gender') return;
    this.controls.update();
    const c = this.controls;
    const d = c.justDir;
    if (d === 'left' || d === 'right') { this.cursor ^= 1; this.paintGender(); sfx('cursor'); }
    if (c.justA) this.chooseGender();
  }

  // ---------- 2. 이름 정하기 ----------
  askName() {
    drawPanel(this.add.graphics(), 40, 24, 240, 112);
    const s = this.add.sprite(160, 76, playerTex(), 0).setScale(4);
    this.tweens.add({ targets: s, y: 72, duration: 500, yoyo: true, repeat: -1 });
    addText(this, 160, 118, '너의 이름은 뭐니?', {}).setOrigin(0.5);

    const overlay = document.getElementById('name-overlay');
    const form = document.getElementById('name-form');
    const input = document.getElementById('name-input');
    const msg = document.getElementById('name-msg');
    overlay.hidden = false;
    // 입력창을 게임 화면 안쪽(아래 빈 곳)에 맞춰 놓기
    const placeOverlay = () => {
      const r = this.game.canvas.getBoundingClientRect();
      overlay.style.top = Math.round(r.top + r.height * 0.62) + 'px';
    };
    placeOverlay();
    this.scale.on('resize', placeOverlay);
    this.events.once('shutdown', () => this.scale.off('resize', placeOverlay));
    input.value = '';
    msg.textContent = '';
    setTimeout(() => input.focus(), 50);

    const onSubmit = (e) => {
      e.preventDefault();
      const name = input.value.trim().replace(/\s+/g, '');
      if (!name) { msg.textContent = '이름을 한 글자 이상 적어 주세요.'; return; }
      if (name.length > 6) { msg.textContent = '이름은 6글자까지 쓸 수 있어요.'; return; }
      state.name = name;
      overlay.hidden = true;
      input.blur();
      form.removeEventListener('submit', onSubmit);
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Field', { map: 'dajeong' }));
    };
    form.addEventListener('submit', onSubmit);
    this.events.once('shutdown', () => {
      form.removeEventListener('submit', onSubmit);
      overlay.hidden = true;
    });
  }
}
