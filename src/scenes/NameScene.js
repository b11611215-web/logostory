// 이름 입력 화면 (스마트폰에서는 폰 키보드가 올라옴)
import { addText, drawPanel } from '../systems/ui.js';
import { state } from '../systems/state.js';

export class NameScene extends Phaser.Scene {
  constructor() { super('Name'); }

  create() {
    this.cameras.main.setBackgroundColor('#2a3060');
    drawPanel(this.add.graphics(), 40, 24, 240, 112);
    const s = this.add.sprite(160, 76, 'chr_player', 0).setScale(4);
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
    this.cameras.main.fadeIn(300);
  }
}
