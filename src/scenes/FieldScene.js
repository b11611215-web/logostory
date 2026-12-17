// 필드: 맵 그리기, 주인공 이동, 따라오는 로고스, NPC 대화, 건물 출입
import { TILE, WALK_MS, RUN_MS, WIDTH, HEIGHT } from '../config.js';
import { LEGEND } from '../world/legend.js';
import { T } from '../art/tiles.js';
import { BUILDINGS } from '../art/structures.js';
import { Controls } from '../systems/controls.js';
import { DialogBox } from '../systems/dialog.js';
import { addText, drawPanel } from '../systems/ui.js';
import { state, leadPet, markSeen, markCaught } from '../systems/state.js';
import { healParty, rand } from '../systems/party.js';
import { count, addItem, CARD_REFILL } from '../systems/items.js';
import { saveGame } from '../systems/save.js';
import { KEY } from '../systems/touch.js';
import { josa } from '../systems/text.js';
import { cond, giveBadge, BADGES } from '../systems/story.js';
import { playMusic, stopMusic, playJingle, sfx } from '../systems/audio.js';

const VEC = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const OPP = { down: 'up', up: 'down', left: 'right', right: 'left' };
const ROW = { down: 0, up: 1, left: 2, right: 2 };
const key = (x, y) => x + ',' + y;
const dirOf = (dx, dy) => (dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : dy < 0 ? 'up' : null);

export class FieldScene extends Phaser.Scene {
  constructor() { super('Field'); }

  init(data) {
    this.mapId = data.map || 'dajeong';
    this.spawn = data;
  }

  create() {
    this.md = this.cache.json.get('map_' + this.mapId);
    this.W = this.md.ground[0].length;
    this.H = this.md.ground.length;
    this.solid = Array.from({ length: this.H }, () => Array(this.W).fill(false));
    this.grass = Array.from({ length: this.H }, () => Array(this.W).fill(false));
    this.interact = new Map();
    this.warps = new Map();
    this.npcs = [];
    this.move = null;
    this.locked = false;
    this.wasMoving = false;
    this.turnTimer = 0;

    this.buildGround();
    this.buildBuildings();
    for (const s of this.md.signs || []) this.interact.set(key(s.x, s.y), { lines: s.lines });
    for (const w of this.md.warps || []) this.warps.set(key(w.x, w.y), w);
    for (const n of this.md.npcs || []) if (cond(n.showIf)) this.addNpc(n);

    // 주인공
    const sp = this.spawn.x !== undefined ? this.spawn : (this.md.start || { x: 1, y: 1, dir: 'down' });
    this.player = this.makeWalker('chr_player', 'chr', sp.x, sp.y, sp.dir || 'down');
    this.player.spr.setDepth(this.player.spr.y + 0.5);

    // 따라오는 로고스
    this.follower = null;
    if (leadPet()) this.spawnFollower();

    // 카메라
    const cam = this.cameras.main;
    cam.setBackgroundColor('#14141c');
    const mw = this.W * TILE, mh = this.H * TILE;
    if (mw <= WIDTH && mh <= HEIGHT) cam.centerOn(mw / 2, mh / 2);
    else {
      cam.setBounds(0, 0, mw, mh);
      cam.startFollow(this.player.spr, true);
      cam.setFollowOffset(0, 8);
    }

    this.controls = new Controls(this);
    this.dialog = new DialogBox(this);

    const onResume = (sys, data) => {
      this.controls.reset();
      if (data && data.starter) this.onStarterChosen();
      if (data && data.battle) this.onBattleEnd(data.battle);
      if (data && data.menu) { this.refreshFollower(); this.locked = false; }
    };
    this.events.on('resume', onResume);
    this.events.once('shutdown', () => this.events.off('resume', onResume));

    this.applyNight();
    playMusic(this.musicKey());
    cam.fadeIn(250);
    this.showBanner(this.md.name);
    this.runMapIntro();
    this.region = window.GAME_DATA.regions?.[this.mapId] || null;
    this.grassGrace = 0;
    if (this.spawn.fainted) this.afterFaint();
  }

  // ---------- 맵 만들기 ----------
  buildGround() {
    const data = [];
    for (let y = 0; y < this.H; y++) {
      const row = [];
      for (let x = 0; x < this.W; x++) {
        const ch = this.md.ground[y][x];
        let L = LEGEND[ch];
        if (!L) { console.warn(`[맵] ${this.mapId} (${x},${y})의 '${ch}'는 모르는 글자예요.`); L = LEGEND['.']; }
        let tile = L.tile;
        if (L.variant && ((x * 73856093) ^ (y * 19349663)) % 7 === 0) tile = T.GRASS2;
        row.push(tile);
        this.solid[y][x] = !!L.solid;
        this.grass[y][x] = !!L.grass;
        if (L.deco) {
          this.add.image(x * TILE + 8, (y + 1) * TILE, 'deco_' + L.deco).setOrigin(0.5, 1).setDepth((y + 1) * TILE);
        }
      }
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const ts = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0);
    map.createLayer(0, ts, 0, 0).setDepth(-1);
  }

  buildBuildings() {
    for (const b of this.md.buildings || []) {
      const def = BUILDINGS[b.type];
      const bottom = (b.y + def.h) * TILE;
      this.add.image(b.x * TILE, b.y * TILE, 'bld_' + (b.texture || b.type)).setOrigin(0).setDepth(bottom);
      for (const lb of def.labels || []) {
        addText(this, b.x * TILE + lb.x, b.y * TILE + lb.y, lb.text.replace('{num}', b.num || ''), { color: lb.color })
          .setOrigin(0.5).setDepth(bottom + 0.1);
      }
      for (let y = b.y; y < b.y + def.h; y++) for (let x = b.x; x < b.x + def.w; x++) this.solid[y][x] = true;

      if (def.door) {
        const dx = b.x + def.door[0], dy = b.y + def.door[1];
        if (b.warp) {
          this.solid[dy][dx] = false;
          this.warps.set(key(dx, dy), { to: b.warp.to, tx: b.warp.x, ty: b.warp.y, dir: b.warp.dir });
        } else if (b.doorLines) this.interact.set(key(dx, dy), { lines: b.doorLines });
      } else if (b.doorLines) {
        for (let x = b.x; x < b.x + def.w; x++) this.interact.set(key(x, b.y + def.h - 1), { lines: b.doorLines });
      }
    }
  }

  // ---------- 걷는 캐릭터 ----------
  makeWalker(tex, kind, tx, ty, dir) {
    const w = { spr: this.add.sprite(0, 0, tex, 0).setOrigin(0.5, 1), kind, tx, ty, dir, step: 0 };
    this.place(w, tx, ty);
    this.setFrame(w, 0);
    return w;
  }

  place(w, fx, fy) {
    w.spr.setPosition(Math.round(fx * TILE + 8), Math.round(fy * TILE + TILE));
    w.spr.setDepth(w.spr.y + (w === this.player ? 0.5 : w.kind === 'pet' ? 0.2 : 0));
  }

  setFrame(w, f) {
    if (w.kind === 'pet') w.spr.setFrame(ROW[w.dir] * 2 + (f ? 1 : 0));
    else w.spr.setFrame(ROW[w.dir] * 3 + f);
    w.spr.setFlipX(w.dir === 'right');
  }

  addNpc(n) {
    // 길을 막고 있던 사람은 조건(배지 등)이 되면 옆으로 비켜서 있음
    const open = n.gate && cond(n.gate.open);
    const [x, y, dir] = open ? n.gate.to : [n.x, n.y, n.dir];
    const w = this.makeWalker('chr_' + n.look, 'chr', x, y, dir || 'down');
    w.data = n;
    this.npcs.push(w);
  }

  npcAt(x, y) { return this.npcs.find((n) => n.tx === x && n.ty === y); }

  isBlocked(x, y) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return true;
    return this.solid[y][x] || !!this.npcAt(x, y);
  }

  spawnFollower() {
    const p = this.player;
    const [dx, dy] = VEC[p.dir];
    let fx = p.tx - dx, fy = p.ty - dy;
    if (fx < 0 || fy < 0 || fx >= this.W || fy >= this.H || this.solid[fy][fx] || this.npcAt(fx, fy)) { fx = p.tx; fy = p.ty; }
    this.follower = this.makeWalker('pet_' + leadPet().species, 'pet', fx, fy, p.dir);
  }

  // ---------- 매 프레임 ----------
  update(time, delta) {
    this.controls.update();
    const c = this.controls;
    if (this.dialog.open) { this.dialog.update(c, delta); return; }
    if (this.locked) return;
    if (this.move) { this.stepMove(delta); return; }

    if (c.justA) { this.tryInteract(); return; }
    if (c.justMenu) { this.openMenu(); return; }

    const p = this.player;
    if (c.dir) {
      if (p.dir !== c.dir && !this.wasMoving) {
        // 멈춰 있을 때 다른 방향을 짧게 누르면 제자리에서 돌아보기
        p.dir = c.dir; this.setFrame(p, 0); this.turnTimer = 90; return;
      }
      if (this.turnTimer > 0) { this.turnTimer -= delta; return; }
      if (!this.startMove(c.dir)) this.wasMoving = false;
    } else {
      this.wasMoving = false;
      this.turnTimer = 0;
      this.setFrame(p, 0);
      if (this.follower) this.setFrame(this.follower, 0);
    }
  }

  startMove(dir) {
    const p = this.player;
    p.dir = dir;
    const [dx, dy] = VEC[dir];
    const nx = p.tx + dx, ny = p.ty + dy;
    if (this.isBlocked(nx, ny)) { this.setFrame(p, 0); return false; }

    this.move = { fx: p.tx, fy: p.ty, t: 0, dur: this.controls.holdB ? RUN_MS : WALK_MS };
    p.tx = nx; p.ty = ny; p.step ^= 1;

    const f = this.follower;
    if (f) {
      if (f.tx !== this.move.fx || f.ty !== this.move.fy) {
        f.fx = f.tx; f.fy = f.ty;
        f.dir = dirOf(this.move.fx - f.tx, this.move.fy - f.ty) || f.dir;
        f.tx = this.move.fx; f.ty = this.move.fy;
        f.moving = true;
      } else f.moving = false;
    }
    return true;
  }

  stepMove(delta) {
    const m = this.move, p = this.player, f = this.follower;
    m.t += delta;
    const k = Math.min(1, m.t / m.dur);
    this.place(p, m.fx + (p.tx - m.fx) * k, m.fy + (p.ty - m.fy) * k);
    this.setFrame(p, k < 0.5 ? (p.step ? 1 : 2) : 0);
    if (f && f.moving) {
      this.place(f, f.fx + (f.tx - f.fx) * k, f.fy + (f.ty - f.fy) * k);
      this.setFrame(f, k < 0.5 ? 1 : 0);
    }
    if (k >= 1) {
      this.move = null;
      this.wasMoving = true;
      if (f) f.moving = false;
      this.onArrive();
    }
  }

  onArrive() {
    const p = this.player;
    const w = this.warps.get(key(p.tx, p.ty));
    if (w) { this.doWarp(w); return; }
    if (this.grass[p.ty][p.tx]) this.onGrassStep();
  }

  // ---------- 수풀에서 야생 로고스 만나기 ----------
  onGrassStep() {
    this.rustle(this.player.tx, this.player.ty);
    if (!leadPet()) {
      if (!this.warnedNoPet) {
        this.warnedNoPet = true;
        this.dialog.show(['수풀 속에서 무언가 바스락거린다…', '혼자서는 무서워. 먼저 교회에 가 보자!']);
      }
      return;
    }
    const r = this.region;
    if (!r || !r.wild?.length) return;
    if (this.grassGrace > 0) { this.grassGrace--; return; }
    if (Math.random() >= (r.rate ?? 0.12)) return;

    // 나올 로고스 고르기 (weight가 클수록 자주)
    const total = r.wild.reduce((s, w) => s + (w.weight || 1), 0);
    let roll = Math.random() * total, pick = r.wild[0];
    for (const w of r.wild) { roll -= w.weight || 1; if (roll < 0) { pick = w; break; } }
    this.startBattle({
      wild: pick.id, level: rand(pick.min, pick.max),
      scope: r.scope, fallback: r.fallback || 'genesis', bg: r.battleBg,
    });
  }

  rustle(tx, ty) {
    for (let i = 0; i < 4; i++) {
      const s = this.add.rectangle(tx * TILE + 4 + i * 3, ty * TILE + 12, 2, 3, 0x3f8a35).setDepth(ty * TILE + 20);
      this.tweens.add({ targets: s, y: s.y - 4 - (i % 2) * 2, alpha: 0, duration: 260, onComplete: () => s.destroy() });
    }
  }

  startBattle(opts) {
    this.locked = true;
    const cam = this.cameras.main;
    const mark = addText(this, this.player.spr.x, this.player.spr.y - 22, '!', { size: 16, color: '#e04848', stroke: '#ffffff', strokeThickness: 3 })
      .setOrigin(0.5).setDepth(4500);
    sfx('encounter');
    this.time.delayedCall(350, () => {
      mark.destroy();
      cam.flash(120, 255, 255, 255);
      this.time.delayedCall(200, () => cam.flash(120, 255, 255, 255));
      this.time.delayedCall(420, () => this.battleWipe(() => {
        this.scene.launch('Battle', opts);
        this.scene.pause();
      }));
    });
  }

  // 전투 시작 화면 전환: 검은 띠가 양쪽에서 번갈아 닫힘
  battleWipe(done) {
    const N = 8, h = HEIGHT / N;
    this.wipe = [];
    for (let i = 0; i < N; i++) {
      const fromLeft = i % 2 === 0;
      const r = this.add.rectangle(fromLeft ? -WIDTH : WIDTH * 2, i * h, WIDTH, h + 1, 0x101018)
        .setOrigin(fromLeft ? 0 : 1, 0).setScrollFactor(0).setDepth(9000);
      this.tweens.add({ targets: r, x: fromLeft ? 0 : WIDTH, duration: 320, delay: i * 25, ease: 'Quad.in' });
      this.wipe.push(r);
    }
    this.time.delayedCall(320 + N * 25 + 60, done);
  }

  onBattleEnd(result) {
    const cam = this.cameras.main;
    (this.wipe || []).forEach((r) => r.destroy());
    this.wipe = null;
    const fight = this.fight;
    this.fight = null;
    if (result === 'lose') {
      // 마지막으로 쉬었던 곳(처음엔 교회)으로 돌아가서 회복
      const h = state.flags.lastHeal || { map: 'church', x: 6, y: 4, dir: 'up' };
      this.scene.restart({ ...h, fainted: true });
      return;
    }
    cam.resetFX();
    cam.fadeIn(250);
    playMusic(this.musicKey());
    this.refreshFollower();
    this.grassGrace = 1; // 끝나자마자 또 만나지 않도록 한 걸음 쉬기
    this.locked = false;
    if (fight && result === 'win') this.afterFight(fight);
  }

  // 리더·라이벌에게 이긴 뒤: 배지, 선물, 길 열림, (마지막이면) 엔딩
  afterFight({ npc, b }) {
    state.flags[b.flag] = true;
    const lines = [...(b.win || [])];
    if (b.badge) playJingle('badge', this.musicKey());
    if (b.badge) {
      const badge = BADGES.find((x) => x.id === b.badge);
      giveBadge(b.badge);
      const me = state.name || '나';
      lines.push(`${me}${josa(me, '은/는')} ${b.name}에게 「${badge.name}」를 받았다!`, `(${badge.verse})`);
    }
    const r = b.reward || {};
    const names = { card: '초대 카드', bread: '보리떡', lamp: '지혜의 등불', oil: '감람유' };
    const got = Object.entries(r).filter(([, n]) => n > 0).map(([k, n]) => { addItem(k, n); return `${names[k]} ${n}개`; });
    if (got.length) lines.push(`선물로 ${got.join(', ')}를 받았다!`);
    if (b.badge) {
      const n = BADGES.filter((x) => state.flags['badge_' + x.id]).length;
      lines.push(n < 5 ? `이응다리의 다섯 등불 중 ${n}개에 불이 켜졌다!` : '다섯 개의 말씀 배지를 모두 모았다! 이응다리의 등불이 모두 준비됐다!');
    }
    npc.dir = OPP[this.player.dir]; this.setFrame(npc, 0);
    this.dialog.show(lines, () => {
      if (b.ending) { this.startEnding(); return; }
      if (b.leave) this.walkAway(npc);
      this.openGates();
    });
  }

  // 대결이 끝난 라이벌이 자리를 떠남
  walkAway(npc) {
    this.npcs = this.npcs.filter((w) => w !== npc);
    this.tweens.add({ targets: npc.spr, alpha: 0, y: npc.spr.y - 8, duration: 500, onComplete: () => npc.spr.destroy() });
  }

  // 조건이 된 문지기들이 옆으로 비켜섬
  openGates() {
    for (const w of this.npcs) {
      const g = w.data.gate;
      if (!g || !cond(g.open) || (w.tx === g.to[0] && w.ty === g.to[1])) continue;
      w.tx = g.to[0]; w.ty = g.to[1]; w.dir = g.to[2] || w.dir;
      this.tweens.add({ targets: w.spr, x: w.tx * TILE + 8, y: (w.ty + 1) * TILE, duration: 300,
        onComplete: () => { this.place(w, w.tx, w.ty); this.setFrame(w, 0); } });
    }
  }

  startEnding() {
    this.locked = true;
    stopMusic();
    this.cameras.main.fadeOut(800, 255, 240, 200);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Ending'));
  }

  // 이 맵의 배경음 (맵 파일에 "music"이 있으면 그 곡)
  musicKey() {
    if (this.isNight) return 'night';
    if (this.md.music) return this.md.music;
    return { church: 'church', library_in: 'church', dajeong: 'town' }[this.mapId] || 'field';
  }

  // 밤이 된 맵: 어둡게 덮고 가로등에 불빛
  applyNight() {
    this.isNight = !!(this.md.night && cond(this.md.night));
    if (!this.isNight) return;
    const mw = this.W * TILE, mh = this.H * TILE;
    this.add.rectangle(0, 0, mw, mh, 0x0c1638, 0.55).setOrigin(0).setDepth(3000);
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const ch = this.md.ground[y][x];
      if (ch === 'L' || ch === 'J') this.add.circle(x * TILE + 8, y * TILE - 6, 9, 0xffd860, 0.28).setDepth(3001);
      if (ch === 'k' && (x + y) % 3 === 0) this.add.circle(x * TILE + 8, y * TILE + 8, 4, 0xffe08a, 0.5).setDepth(3001);
    }
  }

  afterFaint() {
    playJingle('heal', this.musicKey());
    healParty();
    this.refillCards();
    const pastor = this.npcs.find((n) => n.data.heal);
    if (pastor) { pastor.dir = 'down'; this.setFrame(pastor, 0); }
    this.time.delayedCall(400, () => this.dialog.show(pastor?.data.fainted || ['{pet|이/가} 기운을 되찾았다!']));
  }

  doWarp(w) {
    this.locked = true;
    sfx('door');
    this.cameras.main.fadeOut(220);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.restart({ map: w.to, x: w.tx, y: w.ty, dir: w.dir });
    });
  }

  // ---------- 말 걸기·조사하기 ----------
  tryInteract() {
    const p = this.player;
    const [dx, dy] = VEC[p.dir];
    const x = p.tx + dx, y = p.ty + dy;

    const npc = this.npcAt(x, y);
    if (npc) { npc.dir = OPP[p.dir]; this.setFrame(npc, 0); this.talkTo(npc); return; }

    const f = this.follower;
    if (f && f.tx === x && f.ty === y) {
      f.dir = OPP[p.dir]; this.setFrame(f, 0);
      this.tweens.add({ targets: f.spr, y: f.spr.y - 4, duration: 120, yoyo: true, repeat: 1 });
      this.dialog.show(['{pet|이/가} 신이 나서 폴짝 뛰었다!']);
      return;
    }

    const it = this.interact.get(key(x, y));
    if (it) this.dialog.show(it.lines);
  }

  talkTo(npc) {
    const d = npc.data;
    const hasPet = !!leadPet();
    // 상황에 따라 다른 말 (맵 파일의 "say": [{ "if": 조건, "lines": [...] }] 중 처음 맞는 것)
    const special = (d.say || []).find((e) => cond(e.if));
    if (d.action === 'starter' && !hasPet) {
      this.dialog.show(d.lines, () => {
        this.scene.launch('Starter');
        this.scene.pause();
      });
      return;
    }
    if (d.heal && hasPet) {
      this.dialog.show(special ? special.lines : d.after || [], () => {
        healParty();
        playJingle('heal', this.musicKey());
        const got = this.refillCards();
        state.flags.lastHeal = this.here();
        const saved = saveGame(this.here());
        this.cameras.main.flash(300, 255, 250, 220);
        const lines = [...(d.healed || ['{pet|이/가} 기운을 되찾았다!'])];
        if (got) lines.push(`초대 카드를 ${CARD_REFILL}장이 되도록 채워 주셨다! (+${got}장)`);
        if (saved) lines.push('(지금까지의 모험을 자동으로 저장했어요.)');
        this.dialog.show(lines);
      });
      return;
    }
    // 길을 지키는 사람
    if (d.gate) {
      this.dialog.show(cond(d.gate.open) ? d.gate.openLines || d.lines : d.lines);
      return;
    }
    // 리더·라이벌 대결
    const b = d.battle;
    if (b && (!b.if || cond(b.if))) {
      if (state.flags[b.flag]) { this.dialog.show(special ? special.lines : b.beaten || d.lines); return; }
      if (!hasPet) { this.dialog.show(['로고스가 없으면 대결할 수 없어요. 먼저 교회에 가 보세요!']); return; }
      this.dialog.show(state.flags[b.flag + '_tried'] && b.retry ? b.retry : d.lines, () => {
        state.flags[b.flag + '_tried'] = true;
        this.fight = { npc, b };
        this.startBattle({ trainer: b, scope: b.scope, fallback: b.fallback || 'genesis', bg: b.bg || this.region?.battleBg });
      });
      return;
    }
    // 다른 곳으로 데려다주는 사람 (버스 기사 등)
    if (d.ride && cond(d.ride.if)) {
      this.dialog.show(d.ride.lines, () => this.doWarp(d.ride));
      return;
    }
    if (special) { this.dialog.show(special.lines); return; }
    this.dialog.show(hasPet && d.after ? d.after : d.lines);
  }

  onStarterChosen() {
    state.flags.gotStarter = true;
    state.flags.starter = leadPet().species;
    for (const id of window.GAME_DATA.starters) markSeen(id);
    markCaught(leadPet().species);
    addItem('card', CARD_REFILL); addItem('bread', 3); addItem('lamp', 1);
    this.spawnFollower();
    const f = this.follower;
    f.spr.setAlpha(0);
    this.tweens.add({ targets: f.spr, alpha: 1, duration: 400 });
    const pastor = this.npcs.find((n) => n.data.action === 'starter');
    this.dialog.show([...(pastor?.data.afterChoose || ['로고스가 함께하게 되었다!']),
      '전도사님께 초대 카드 5장, 보리떡 3개, 지혜의 등불 1개를 받았다!',
      `(${KEY.menu}${josa(KEY.menu, '을/를')} 누르면 메뉴가 열려요. 로고스 · 도감 · 가방 · 저장)`]);
  }

  // 초대 카드를 CARD_REFILL장까지 채우기 → 채운 수
  refillCards() {
    const n = Math.max(0, CARD_REFILL - count('card'));
    if (n) addItem('card', n);
    return n;
  }

  here() {
    const p = this.player;
    return { map: this.mapId, x: p.tx, y: p.ty, dir: p.dir };
  }

  openMenu() {
    this.locked = true;
    sfx('select');
    this.setFrame(this.player, 0);
    this.scene.launch('Menu', { pos: this.here(), inChurch: this.mapId === 'church' });
    this.scene.pause();
  }

  // 앞장선 로고스가 바뀌었거나(메뉴) 진화했을 때 따라오는 그림 바꾸기
  refreshFollower() {
    const lead = leadPet();
    if (!lead) return;
    if (!this.follower) { this.spawnFollower(); return; }
    this.follower.spr.setTexture('pet_' + lead.species, this.follower.spr.frame.name);
  }

  // ---------- 연출 ----------
  showBanner(name) {
    if (!name) return;
    const w = Math.max(80, name.length * 12 + 24);
    const g = drawPanel(this.add.graphics(), 0, 0, w, 24);
    const t = addText(this, w / 2, 12, name).setOrigin(0.5);
    const box = this.add.container(6, -30, [g, t]).setScrollFactor(0).setDepth(4000);
    this.tweens.chain({
      targets: box,
      tweens: [
        { y: 6, duration: 300, ease: 'Quad.out' },
        { y: -30, duration: 300, ease: 'Quad.in', delay: 1600 },
      ],
      onComplete: () => box.destroy(),
    });
  }

  runMapIntro() {
    if (this.spawn.afterEnding) {
      this.time.delayedCall(500, () => this.dialog.show([
        '다음 날, 성탄절 아침.',
        '세종산성교회에 모두 모여 이응다리 이야기를 나누었다.',
        '(이야기는 끝났어요! 하지만 도감 채우기, 리더와 다시 겨루기, 퀴즈 연습은 언제든 계속할 수 있어요.)',
      ]));
      return;
    }
    if (this.mapId === 'dajeong' && !state.flags.introDone) {
      state.flags.introDone = true;
      this.time.delayedCall(450, () => this.dialog.show([
        '주일 아침이다.',
        '오늘은 전도사님이 일찍 오라고 하셨지.',
        '세종산성교회는 집에서 오른쪽, 십자가가 있는 건물이야.',
        `(${KEY.move}${josa(KEY.move, '으로/로')} 걷고, ${KEY.a}로 말을 걸어요. ${KEY.b}를 누른 채 걸으면 달려요.)`,
      ]));
    }
  }
}
