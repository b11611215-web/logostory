// 필드 메뉴: 로고스 · 도감 · 가방 · 저장
//   방향키로 고르고 Z로 결정, X(또는 M/Esc)로 돌아가기. 마우스·터치로 눌러도 돼요.
import { WIDTH, HEIGHT } from '../config.js';
import { Controls } from '../systems/controls.js';
import { DialogBox } from '../systems/dialog.js';
import { addText, drawPanel } from '../systems/ui.js';
import { state } from '../systems/state.js';
import { josa } from '../systems/text.js';
import { maxHp, petHp, expToNext, MAX_LEVEL, PARTY_MAX } from '../systems/party.js';
import { ITEMS, ITEM_ORDER, count, useBread, useOil } from '../systems/items.js';
import { saveGame } from '../systems/save.js';
import { KEY } from '../systems/touch.js';
import { BADGES, hasBadge, badgeCount } from '../systems/story.js';
import { SETTINGS, saveSettings } from '../systems/settings.js';
import { loadThree } from '../world/view3d.js';
import { sfx, playMusic, applyVolume } from '../systems/audio.js';

const j = (w, pair) => w + josa(w, pair);
const MAIN = ['로고스', '도감', '가방', '배지', '저장', '설정', '닫기'];

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  init(data) {
    this.pos = data.pos;
    this.inChurch = !!data.inChurch;
    this.closing = false; // 메뉴를 다시 열 때마다 초기화
  }

  create() {
    this.mons = window.GAME_DATA.monsters;
    this.dexIds = Object.keys(this.mons);
    this.add.rectangle(0, 0, WIDTH, HEIGHT, 0x101428, 0.45).setOrigin(0);
    this.controls = new Controls(this);
    this.dialog = new DialogBox(this);
    this.layer = null;
    this.popup = null;
    this.showMain(0);
  }

  // ---------- 공통 ----------
  newLayer() {
    if (this.layer) this.layer.destroy();
    this.closePopup();
    this.layer = this.add.container(0, 0);
    return this.layer;
  }
  t(x, y, str, opts) { const o = addText(this, x, y, str, opts); this.layer.add(o); return o; }
  panel(x, y, w, h, opts) { const g = drawPanel(this.add.graphics(), x, y, w, h, opts); this.layer.add(g); return g; }
  say(lines, next) { this.dialog.show(lines, next); }
  name(id) { return this.mons[id].name; }

  // 목록 조작 설정: n개, sel 바뀔 때 onMove, Z: onA, X: onB, (←→: onLR)
  setNav(n, sel, { onMove, onA, onB, onLR, grid }) {
    this.nav = { n, onMove, onA, onB, onLR, grid };
    this.sel = Math.min(sel, Math.max(0, n - 1));
    onMove && onMove(this.sel);
  }

  // 작은 고르기 창 (오른쪽 아래)
  openPopup(labels, onPick, onCancel) {
    this.closePopup();
    const w = 116, h = labels.length * 18 + 14, x = WIDTH - w - 8, y = HEIGHT - h - 8;
    const c = this.add.container(0, 0).setDepth(1000);
    c.add(drawPanel(this.add.graphics(), x, y, w, h));
    const texts = labels.map((l, i) => {
      const t = addText(this, x + 20, y + 8 + i * 18, l).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { this.popup.sel = i; this.popup.arrow.setY(t.y); this.pickPopup(); });
      c.add(t);
      return t;
    });
    const arrow = addText(this, x + 8, texts[0].y, '▶', { color: '#e07a30' });
    c.add(arrow);
    this.popup = { c, texts, arrow, sel: 0, onPick, onCancel };
  }
  closePopup() { if (this.popup) { this.popup.c.destroy(); this.popup = null; } }
  pickPopup() {
    const p = this.popup;
    this.closePopup();
    p.onPick(p.sel);
  }

  close() {
    if (this.closing) return;
    this.closing = true;
    this.scene.stop();
    this.scene.resume('Field', { menu: true });
  }

  // ---------- 첫 메뉴 ----------
  showMain(sel = 0) {
    this.newLayer();
    const x = WIDTH - 100, y = 6;
    this.panel(x, y, 94, MAIN.length * 20 + 14);
    const items = MAIN.map((l, i) => {
      const t = this.t(x + 22, y + 9 + i * 20, l).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { this.sel = i; this.nav.onA(i); });
      return t;
    });
    const arrow = this.t(0, 0, '▶', { color: '#e07a30' });

    // 왼쪽 위: 이름과 기록
    const caught = Object.keys(state.dex.caught).length;
    this.panel(6, 6, 150, 50);
    this.t(14, 12, `${state.name || '나'}의 모험`);
    this.t(14, 30, `도감 ${caught}/${this.dexIds.length} · 배지 ${badgeCount()}/5`, { color: '#6a6f8a' });

    const hints = ['함께 다니는 로고스를 봐요', '만난 로고스와 친구가 된 로고스', '가지고 있는 아이템', '리더에게 받은 말씀 배지', '지금까지의 모험을 저장해요', '소리 · 글자 속도 · 제한 시간', '메뉴를 닫아요'];
    const hint = this.t(x + 47, y + MAIN.length * 20 + 26, '', { color: '#ffffff', stroke: '#101428', strokeThickness: 3, align: 'right' }).setOrigin(1, 0);
    this.setNav(MAIN.length, sel, {
      onMove: (i) => { arrow.setPosition(items[i].x - 13, items[i].y); hint.setText(hints[i]).setX(WIDTH - 8); },
      onA: (i) => [() => this.showParty(0), () => this.showDex(0), () => this.showBag(0), () => this.showBadges(0), () => this.askSave(), () => this.showSettings(0), () => this.close()][i](),
      onB: () => this.close(),
    });
  }

  askSave() {
    this.openPopup(['저장하기', '그만두기'], (i) => {
      if (i !== 0) return;
      const ok = saveGame(this.pos);
      if (ok) sfx('save');
      this.say(ok ? ['저장했어요!', '다음에 타이틀 화면의 「이어하기」로 여기서부터 할 수 있어요.']
                  : ['저장하지 못했어요. (브라우저의 비공개 모드에서는 저장이 안 될 수 있어요.)']);
    });
  }

  // ---------- 로고스 (함께 다니는 친구 / 교회 쉼터) ----------
  showParty(sel = 0, box = false) {
    this.newLayer();
    const list = box ? state.box : state.party;
    this.panel(4, 4, WIDTH - 8, HEIGHT - 8);
    this.t(14, 10, box ? `로고스 쉼터 (${list.length}마리)` : `함께 다니는 로고스 (${list.length}/${PARTY_MAX})`);
    if (this.inChurch) this.t(WIDTH - 14, 10, box ? '← 함께 다니는 로고스' : '쉼터 보기 →', { color: '#5a8ad8' }).setOrigin(1, 0);

    const ROWS = 4, rowH = 36, top = 28;
    const hl = this.add.graphics(); this.layer.add(hl);
    const rows = this.add.container(0, 0); this.layer.add(rows);
    const info = this.t(14, 158, '', { wrap: WIDTH - 30, lineSpacing: 3, color: '#4a4f6a' });
    const help = this.t(14, 212, '', { color: '#9aa0b8' });

    const drawRows = (off) => {
      rows.removeAll(true);
      list.slice(off, off + ROWS).forEach((p, k) => {
        const i = off + k, y = top + k * rowH, m = this.mons[p.species];
        const hp = petHp(p), max = maxHp(p.level);
        rows.add(this.add.sprite(30, y + 30, 'pet_' + p.species, 0).setOrigin(0.5, 1).setScale(2).setAlpha(hp > 0 ? 1 : 0.4));
        rows.add(addText(this, 52, y + 2, m.name + (i === 0 && !box ? '  (앞장)' : '')));
        rows.add(addText(this, 200, y + 2, 'Lv.' + p.level, { color: '#6a6f8a' }));
        rows.add(addText(this, 52, y + 18, hp > 0 ? `HP ${hp}/${max}` : '지쳐 쓰러짐', { color: hp > 0 ? '#3a8a4a' : '#d04848' }));
        const toNext = p.level >= MAX_LEVEL ? '최고 레벨' : `다음 레벨까지 EXP ${expToNext(p.level) - (p.exp || 0)}`;
        rows.add(addText(this, 150, y + 18, toNext, { color: '#5a8ad8' }));
        const z = this.add.zone(10, y, WIDTH - 20, rowH - 2).setOrigin(0).setInteractive({ useHandCursor: true });
        z.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); this.nav.onA(i); });
        rows.add(z);
      });
    };
    let off = -1;
    const describe = (p) => {
      const m = this.mons[p.species];
      let grow = '더 이상 모습이 바뀌지 않아요.';
      if (m.evolvesTo) grow = `Lv.${m.evolveLevel}이 되면 ${j(this.name(m.evolvesTo), '으로/로')} 자라요.`;
      return `${m.desc}\n${grow}`;
    };

    if (!list.length) {
      this.t(WIDTH / 2, 90, box ? '쉼터에서 기다리는 로고스가 없어요.' : '아직 함께 다니는 로고스가 없어요.', { color: '#7a80a0' }).setOrigin(0.5);
    }
    help.setText(box ? `${KEY.a}: 데려오기 · ${KEY.b}: 돌아가기` : `${KEY.a}: 할 일 고르기 · ${KEY.b}: 돌아가기`);

    this.setNav(list.length, sel, {
      onMove: (i) => {
        const want = Math.max(0, Math.min(i - 1, list.length - ROWS));
        if (want !== off) { off = want; drawRows(off); }
        hl.clear();
        if (!list.length) return;
        hl.fillStyle(0xfff0c0).fillRect(9, top + (i - off) * rowH - 2, WIDTH - 18, rowH - 2);
        info.setText(describe(list[i]));
      },
      onA: (i) => (box ? this.boxAction(i) : this.partyAction(i)),
      onB: () => this.showMain(0),
      onLR: () => { if (this.inChurch) this.showParty(0, !box); },
    });
    if (!list.length) drawRows(0);
  }

  partyAction(i) {
    const p = state.party[i];
    if (!p) return;
    const opts = [], acts = [];
    if (i > 0) { opts.push('앞장세우기'); acts.push(() => {
      state.party.splice(i, 1); state.party.unshift(p);
      this.say([`${j(this.name(p.species), '이/가')} 앞장서서 함께 걷게 되었다!`], () => this.showParty(0));
    }); }
    if (this.inChurch) { opts.push('쉼터에 맡기기'); acts.push(() => {
      if (state.party.length <= 1) return this.say(['적어도 한 마리는 함께 다녀야 해요.']);
      state.party.splice(i, 1); state.box.push(p);
      this.say([`${j(this.name(p.species), '은/는')} 쉼터에서 쉬기로 했다.`], () => this.showParty(Math.max(0, i - 1)));
    }); }
    opts.push('그만두기'); acts.push(() => {});
    if (opts.length === 1) { this.say([this.inChurch ? '이미 앞장서 있어요!' : '이미 앞장서 있어요! (쉼터는 교회 안에서 쓸 수 있어요.)']); return; }
    this.openPopup(opts, (k) => acts[k]());
  }

  boxAction(i) {
    const p = state.box[i];
    if (!p) return;
    this.openPopup(['데려오기', '그만두기'], (k) => {
      if (k !== 0) return;
      if (state.party.length >= PARTY_MAX) {
        this.say([`함께 다닐 수 있는 로고스는 ${PARTY_MAX}마리까지예요.`, '먼저 한 마리를 쉼터에 맡겨 주세요.']);
        return;
      }
      state.box.splice(i, 1); state.party.push(p);
      this.say([`${j(this.name(p.species), '이/가')} 함께 다니게 되었다!`], () => this.showParty(Math.max(0, i - 1), true));
    });
  }

  // ---------- 도감 ----------
  showDex(sel = 0) {
    this.newLayer();
    const ids = this.dexIds;
    const seen = ids.filter((id) => state.dex.seen[id]).length;
    const caught = ids.filter((id) => state.dex.caught[id]).length;
    this.panel(4, 4, WIDTH - 8, HEIGHT - 8);
    this.t(14, 9, '로고스 도감');
    this.t(WIDTH - 14, 9, `본 로고스 ${seen} · 친구 ${caught}/${ids.length} (${Math.round((caught / ids.length) * 100)}%)`, { color: '#6a6f8a' }).setOrigin(1, 0);

    const COLS = 8, CW = 38, CH = 30, X0 = 8, Y0 = 27;
    const hl = this.add.graphics(); this.layer.add(hl);
    ids.forEach((id, i) => {
      const cx = X0 + (i % COLS) * CW, cy = Y0 + Math.floor(i / COLS) * CH;
      const cell = this.add.graphics(); this.layer.add(cell);
      cell.fillStyle(0xe8ebf4).fillRect(cx + 1, cy + 1, CW - 2, CH - 2);
      if (state.dex.caught[id]) this.layer.add(this.add.sprite(cx + CW / 2, cy + CH - 1, 'pet_' + id, 0).setOrigin(0.5, 1).setScale(2));
      else if (state.dex.seen[id]) this.layer.add(this.add.sprite(cx + CW / 2, cy + CH - 1, 'pet_' + id, 0).setOrigin(0.5, 1).setScale(2).setTintFill(0x3a3f5a));
      else this.t(cx + CW / 2, cy + CH / 2, '?', { color: '#b8bcd0', size: 16 }).setOrigin(0.5);
      const z = this.add.zone(cx, cy, CW, CH).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); });
      this.layer.add(z);
    });

    this.panel(8, 150, WIDTH - 16, 84, { fill: 0xfcfaf4 });
    const head = this.t(16, 156, '');
    const body = this.t(16, 173, '', { wrap: WIDTH - 34, lineSpacing: 2, color: '#4a4f6a' });

    this.setNav(ids.length, sel, {
      grid: COLS,
      onMove: (i) => {
        const cx = X0 + (i % COLS) * CW, cy = Y0 + Math.floor(i / COLS) * CH;
        hl.clear().lineStyle(2, 0xf0a030).strokeRect(cx + 1, cy + 1, CW - 2, CH - 2);
        const id = ids[i], m = this.mons[id], no = 'No.' + String(i + 1).padStart(3, '0');
        if (state.dex.caught[id]) {
          head.setText(`${no} ${m.name}  ·  ${m.ref}`);
          body.setText(`${m.desc}\n사는 곳: ${m.where || '?'}`);
        } else if (state.dex.seen[id]) {
          head.setText(`${no} ${m.name}`);
          body.setText(`사는 곳: ${m.where || '?'}\n친구가 되면 자세한 이야기를 볼 수 있어요.`);
        } else {
          head.setText(`${no} ???`);
          body.setText('아직 만나지 못한 로고스예요.');
        }
      },
      onA: () => {},
      onB: () => this.showMain(1),
    });
  }

  // ---------- 가방 ----------
  showBag(sel = 0) {
    this.newLayer();
    this.panel(4, 4, WIDTH - 8, HEIGHT - 8);
    this.t(14, 10, '가방');
    const items = ITEM_ORDER.map((id, i) => {
      const y = 32 + i * 22;
      const t = this.t(34, y, ITEMS[id].name).setInteractive({ useHandCursor: true });
      this.t(WIDTH - 24, y, '×' + count(id), { color: count(id) ? '#2a2a3a' : '#b0b4c4' }).setOrigin(1, 0);
      t.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); this.nav.onA(i); });
      return t;
    });
    const arrow = this.t(0, 0, '▶', { color: '#e07a30' });
    this.panel(8, 150, WIDTH - 16, 56);
    const info = this.t(16, 158, '', { wrap: WIDTH - 34, lineSpacing: 3, color: '#4a4f6a' });
    this.t(14, 212, `${KEY.a}: 쓰기 · ${KEY.b}: 돌아가기`, { color: '#9aa0b8' });

    this.setNav(ITEM_ORDER.length, sel, {
      onMove: (i) => { arrow.setPosition(items[i].x - 14, items[i].y); info.setText(ITEMS[ITEM_ORDER[i]].desc); },
      onA: (i) => this.useItem(ITEM_ORDER[i], i),
      onB: () => this.showMain(2),
    });
  }

  useItem(id, idx) {
    const nm = ITEMS[id].name;
    if (!count(id)) return this.say([`${j(nm, "이/가")} 없어요.`]);
    if (id === 'card' || id === 'lamp') return this.say([`${j(nm, "은/는")} 전투 중에 쓸 수 있어요.`]);
    if (!state.party.length) return this.say(['함께 다니는 로고스가 없어요.']);
    const labels = state.party.map((p) => `${this.name(p.species)} ${petHp(p)}/${maxHp(p.level)}`).concat('그만두기');
    this.openPopupWide(labels, (k) => {
      const p = state.party[k];
      if (!p) return;
      const n = this.name(p.species);
      if (id === 'bread') {
        const healed = useBread(p);
        this.say([healed ? `${j(n, '이/가')} 보리떡을 먹고 HP를 ${healed} 회복했다!`
          : petHp(p) <= 0 ? `${j(n, '은/는')} 쓰러져 있어요. 감람유가 필요해요.` : `${j(n, '은/는')} 이미 기운이 넘쳐요!`], () => this.showBag(idx));
      } else if (id === 'oil') {
        const ok = useOil(p);
        this.say([ok ? `감람유를 발라 주자 ${j(n, '이/가')} 다시 일어났다!` : `${j(n, '은/는')} 쓰러지지 않았어요.`], () => this.showBag(idx));
      }
    });
  }

  // 로고스 고르기 창 (이름과 HP가 들어가서 조금 넓게)
  openPopupWide(labels, onPick) {
    this.openPopup(labels, onPick);
    const p = this.popup, w = 170, h = labels.length * 18 + 14, x = WIDTH - w - 8, y = HEIGHT - h - 8;
    p.c.removeAll(true);
    p.c.add(drawPanel(this.add.graphics(), x, y, w, h));
    p.texts = labels.map((l, i) => {
      const t = addText(this, x + 20, y + 8 + i * 18, l).setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { p.sel = i; p.arrow.setY(t.y); this.pickPopup(); });
      p.c.add(t);
      return t;
    });
    p.arrow = addText(this, x + 8, p.texts[0].y, '▶', { color: '#e07a30' });
    p.c.add(p.arrow);
  }

  // ---------- 매 프레임 ----------
  // ---------- 말씀 배지 ----------
  showBadges(sel = 0) {
    this.newLayer();
    this.panel(4, 4, WIDTH - 8, HEIGHT - 8);
    this.t(14, 9, `말씀 배지 (${badgeCount()}/5)`);
    this.t(WIDTH - 14, 9, '이응다리의 다섯 등불', { color: '#6a6f8a' }).setOrigin(1, 0);
    const X0 = 36, GAP = 62, Y = 62;
    const hl = this.add.graphics(); this.layer.add(hl);
    // 다리 모양 줄 (배지를 다 모으면 불이 켜짐)
    const g = this.add.graphics(); this.layer.add(g);
    g.lineStyle(3, badgeCount() >= 5 ? 0xffd860 : 0xc8ccd8).strokeEllipse(160, Y, 270, 56);
    BADGES.forEach((b, i) => {
      const x = X0 + i * GAP + 0;
      const got = hasBadge(b.id);
      g.fillStyle(0x2a2a3a).fillCircle(x, Y, 20);
      g.fillStyle(got ? b.color : 0xd8dbe6).fillCircle(x, Y, 18);
      if (got) { g.fillStyle(0xffffff, 0.45).fillCircle(x - 6, Y - 7, 5); }
      this.t(x, Y, got ? b.mark : '?', { size: 16, color: got ? '#ffffff' : '#a8acbc', stroke: got ? '#2a2a3a' : undefined, strokeThickness: got ? 3 : 0 }).setOrigin(0.5);
      const z = this.add.zone(x - 22, Y - 22, 44, 44).setOrigin(0).setInteractive({ useHandCursor: true });
      z.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); });
      this.layer.add(z);
    });
    this.panel(8, 112, WIDTH - 16, 120, { fill: 0xfcfaf4 });
    const head = this.t(16, 118, '');
    const body = this.t(16, 138, '', { wrap: WIDTH - 34, lineSpacing: 3, color: '#4a4f6a' });
    this.setNav(BADGES.length, sel, {
      grid: BADGES.length,
      onMove: (i) => {
        const b = BADGES[i], x = X0 + i * GAP;
        hl.clear().lineStyle(2, 0xf0a030).strokeCircle(x, Y, 23);
        if (hasBadge(b.id)) {
          head.setText(`${b.name}  ·  ${b.region}`);
          body.setText(`리더 「${b.leader}」에게 받았어요.\n\n${b.verse}`);
        } else {
          head.setText(`??? 배지  ·  ${b.region}`);
          body.setText(`${b.region}의 리더 「${b.leader}」에게 이기면 받을 수 있어요.`);
        }
      },
      onA: () => {},
      onB: () => this.showMain(3),
    });
  }

  // ---------- 설정 ----------
  showSettings(sel = 0) {
    this.newLayer();
    this.panel(4, 4, WIDTH - 8, HEIGHT - 8);
    this.t(14, 10, '설정');
    const ROWS = [
      { label: '배경음', key: 'music', vals: [0, 1, 2, 3], names: ['끄기', '작게', '보통', '크게'] },
      { label: '효과음', key: 'sfx', vals: [true, false], names: ['켜기', '끄기'] },
      { label: '글자 속도', key: 'textSpeed', vals: [0, 1, 2], names: ['보통', '빠르게', '아주 빠르게'] },
      { label: '걷는 화면', key: 'view3d', vals: [false, true], names: ['2D', '3D (시험)'] },
      { label: '돌아가기' },
    ];
    const notes = [
      '전투와 마을에서 나오는 음악의 크기예요.',
      '글자가 나올 때, 정답·오답일 때 나는 소리예요.',
      '대화창의 글자가 나오는 빠르기예요.',
      '마을과 길을 비스듬히 내려다보는 3D로 바꿔요. 아직 시험판이라, 휴대폰이 느려지면 2D로 돌려 주세요.',
      '',
    ];
    const Y0 = 32, RH = 22;
    const arrow = this.t(0, 0, '▶', { color: '#e07a30' });
    const vals = [];
    ROWS.forEach((r, i) => {
      const y = Y0 + i * RH;
      const lt = this.t(26, y, r.label).setInteractive({ useHandCursor: true });
      lt.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); this.nav.onA(i); });
      if (!r.key) return;
      const l = this.t(150, y, '◀', { color: '#9aa0b8' }).setInteractive({ useHandCursor: true });
      const v = this.t(222, y, '').setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
      const rr = this.t(294, y, '▶', { color: '#9aa0b8' }).setInteractive({ useHandCursor: true });
      l.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); change(i, -1); });
      v.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); change(i, 1); });
      rr.on('pointerdown', () => { this.sel = i; this.nav.onMove(i); change(i, 1); });
      vals[i] = v;
    });
    this.panel(8, 166, WIDTH - 16, 66, { fill: 0xfcfaf4 });
    const note = this.t(16, 174, '', { wrap: WIDTH - 34, lineSpacing: 3, color: '#4a4f6a' });
    const paint = () => ROWS.forEach((r, i) => {
      if (!r.key) return;
      const k = Math.max(0, r.vals.indexOf(SETTINGS[r.key]));
      vals[i].setText(r.names[k]);
    });
    const change = (i, d) => {
      const r = ROWS[i];
      if (!r.key) return;
      const k = Math.max(0, r.vals.indexOf(SETTINGS[r.key]));
      SETTINGS[r.key] = r.vals[(k + d + r.vals.length) % r.vals.length];
      saveSettings();
      applyVolume();
      if (r.key === 'music') playMusic(this.scene.get('Field')?.musicKey?.() || 'field');
      if (r.key === 'view3d' && SETTINGS.view3d) loadThree();   // 3D 도구는 처음 켤 때 불러옴
      paint();
      sfx('select');
    };
    paint();
    this.setNav(ROWS.length, sel, {
      onMove: (i) => { arrow.setPosition(12, Y0 + i * RH); note.setText(notes[i]); },
      onA: (i) => (ROWS[i].key ? change(i, 1) : this.showMain(5)),
      onLR: (d) => change(this.sel, d === 'left' ? -1 : 1),
      onB: () => this.showMain(5),
    });
  }

  update(time, delta) {
    this.controls.update();
    const c = this.controls;
    if (this.dialog.open) { this.dialog.update(c, delta); return; }

    if (this.popup) {
      const p = this.popup;
      if (c.justDir === 'up' || c.justDir === 'down') {
        p.sel = (p.sel + (c.justDir === 'down' ? 1 : -1) + p.texts.length) % p.texts.length;
        p.arrow.setY(p.texts[p.sel].y);
        sfx('cursor');
      }
      if (c.justA) this.pickPopup();
      else if (c.justB || c.justMenu) { const cb = p.onCancel; this.closePopup(); cb && cb(); }
      return;
    }

    const nav = this.nav;
    if (!nav) return;
    const d = c.justDir;
    if (d && nav.n > 0) {
      let s = this.sel;
      if (nav.grid) {
        if (d === 'left') s = Math.max(0, s - 1);
        if (d === 'right') s = Math.min(nav.n - 1, s + 1);
        if (d === 'up' && s - nav.grid >= 0) s -= nav.grid;
        if (d === 'down' && s + nav.grid < nav.n) s += nav.grid;
      } else if (d === 'up' || d === 'down') {
        s = (s + (d === 'down' ? 1 : -1) + nav.n) % nav.n;
      } else if (nav.onLR) { nav.onLR(d); return; }
      if (s !== this.sel) { this.sel = s; nav.onMove && nav.onMove(s); sfx('cursor'); }
    } else if (d && nav.onLR && (d === 'left' || d === 'right')) { nav.onLR(d); return; }
    if (c.justA && nav.n > 0) { sfx('select'); nav.onA(this.sel); }
    else if (c.justB || c.justMenu) { sfx('cancel'); nav.onB(); }
  }
}
