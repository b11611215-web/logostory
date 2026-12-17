// 퀴즈 전투: 정답 → 상대에게 데미지, 오답·시간 초과 → 내 로고스가 데미지 + 정답·근거 보여 주기
// 데미지는 레벨과 레벨 차이로 정해짐 (연속 정답 보너스 없음). 문제마다 10초 제한
import { WIDTH } from '../config.js';
import { Controls } from '../systems/controls.js';
import { DialogBox } from '../systems/dialog.js';
import { addText, drawPanel } from '../systems/ui.js';
import { state, markSeen } from '../systems/state.js';
import { josa } from '../systems/text.js';
import { pickQuestion, scopeLabel, answerText, DIFF, STARS, QUIZ_SECONDS } from '../systems/quiz.js';
import { maxHp, attack, wildMaxHp, wildAttack, gapAttack, gapDefend, DIFF_MUL, petHp, jitter,
  firstAlive, battleExp, gainExp, expToNext, evolveTarget, evolve, addFriend, MAX_LEVEL } from '../systems/party.js';
import { count, takeItem, useBread, useOil, addItem, ITEMS } from '../systems/items.js';
import { TOUCH } from '../systems/touch.js';
import { resolveSpecies } from '../systems/story.js';
import { playMusic, stopMusic, playJingle, sfx } from '../systems/audio.js';

const MENU = ['퀴즈 풀기', '가방', '초대하기', '도망가기'];
const BTN = { w: 154, h: 22, x: [4, 162], y: [190, 213] };
const FOE_MOVES = ['통통 부딪쳐 왔다!', '빙글빙글 돌며 달려들었다!', '깜짝 놀라게 했다!', '데굴데굴 굴러 왔다!'];

const j = (w, pair) => w + josa(w, pair);
const josaTo = (w) => w + josa(w, '으로/로');

export class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }

  init(data) { this.opts = data; }

  create() {
    const mons = window.GAME_DATA.monsters;
    const o = this.opts;
    this.pet = firstAlive() || state.party[0];
    petHp(this.pet);
    this.petName = mons[this.pet.species].name;
    // 리더·라이벌 대결이면 로고스 여러 마리가 차례로 나옴
    this.trainer = o.trainer || null;
    this.team = this.trainer
      ? this.trainer.team.map((t) => ({ id: resolveSpecies(t.id), level: t.level }))
      : [{ id: o.wild, level: o.level }];
    this.teamIdx = 0;
    this.setFoe(this.team[0]);
    this.used = new Set();
    this.streak = 0;
    this.bestStreak = 0;
    this.lampOn = false;       // 지혜의 등불 켜짐
    this.hidden = new Set();   // 등불로 지운 보기
    this.score = { right: 0, wrong: 0, bonus: 0 };
    this.mode = 'busy';

    this.drawBackground(o.bg);
    playMusic(this.trainer && !this.trainer.minor ? 'leader' : 'battle'); // 길 위의 상대(minor)는 보통 전투 음악

    // 로고스들 (전투에서는 16px 그림을 3배로 크게)
    this.foeSpr = this.add.sprite(WIDTH + 40, 74, 'pet_' + this.foe.id, 0).setOrigin(0.5, 1).setScale(3);
    this.petSpr = this.add.sprite(-40, 116, 'pet_' + this.pet.species, 2).setOrigin(0.5, 1).setScale(3);
    this.tweens.add({ targets: this.foeSpr, x: 240, duration: 500, ease: 'Quad.out' });
    this.tweens.add({ targets: this.petSpr, x: 80, duration: 500, ease: 'Quad.out' });

    // 상태 상자
    drawPanel(this.add.graphics(), 6, 6, 150, 36);
    this.foeNameText = addText(this, 14, 11, this.foe.name);
    this.foeLvText = addText(this, 148, 11, 'Lv.' + this.foe.level, { color: '#6a6f8a' }).setOrigin(1, 0);
    this.foeBar = this.add.graphics();
    this.teamDots = this.add.graphics();
    this.drawTeamDots();
    this.foeShown = this.foe.hp;

    drawPanel(this.add.graphics(), 164, 72, 150, 44);
    this.petNameText = addText(this, 172, 77, this.petName);
    this.petLvText = addText(this, 306, 77, 'Lv.' + this.pet.level, { color: '#6a6f8a' }).setOrigin(1, 0);
    this.petBar = this.add.graphics();
    this.expBar = this.add.graphics();
    this.petHpText = addText(this, 238, 99, '', { color: '#4a4f6a' }).setOrigin(1, 0);
    addText(this, 248, 99, 'EXP', { color: '#5a8ad8', size: 12 });
    this.petShown = this.pet.hp;
    this.drawBars();

    this.buildQuestionUi();
    this.buildMenu();
    this.dialog = new DialogBox(this);
    this.controls = new Controls(this);

    // 숫자 1~4, O/X 키로 바로 답하기
    this.input.keyboard.on('keydown', (e) => {
      if (this.mode !== 'question') return;
      const k = e.key.toLowerCase();
      if (this.q.type === 'ox') {
        if (k === 'o' || k === '1') this.answer(0);
        else if (k === 'x' || k === '2') this.answer(1);
      } else if (/^[1-4]$/.test(k) && +k <= this.q.choices.length) this.answer(+k - 1);
    });

    this.cameras.main.fadeIn(300);
    const scope = scopeLabel(o.scope) + ' 말씀';
    const tr = this.trainer;
    const intro = tr
      ? [`${tr.title ? tr.title + ' ' : ''}${j(tr.name, '이/가')} 말씀 대결을 걸어 왔다!`,
        `${j(tr.name, '은/는')} ${j(this.foe.name, '을/를')} 내보냈다!${this.firstMeet ? ' (도감에 새로 기록!)' : ''}`,
        `(문제 범위: ${scope} · 로고스 ${this.team.length}마리)`]
      : [`앗! 야생 ${j(this.foe.name, '이/가')} 나타났다!${this.firstMeet ? ' (도감에 새로 기록!)' : ''}`,
        `${j(this.foe.name, '은/는')} ${scope}을 좋아하는 것 같다.`];
    if (this.pet !== state.party[0]) intro.push(`가라, ${this.petName}!`);
    if (!state.flags.battleTutorial) {
      state.flags.battleTutorial = true;
      intro.push('(퀴즈를 맞히면 상대에게, 틀리면 내 로고스에게 데미지가 가요.)',
        TOUCH ? '(답 칸을 손가락으로 바로 눌러도 돼요.)' : '(숫자 키 1~4나 마우스로도 답할 수 있어요.)');
    }
    if (!state.flags.timerTutorial) {   // 예전 저장으로 하던 사람도 한 번은 보게
      state.flags.timerTutorial = true;
      intro.push(`(문제마다 ${QUIZ_SECONDS}초 안에 답해야 해요. 시간이 지나면 틀린 것으로 쳐서 HP가 깎여요!)`);
    }
    this.time.delayedCall(550, () => this.say(intro, () => this.openMenu()));
  }

  // ---------- 그리기 ----------
  // 지역마다 다른 전투 배경: town(다정동) lake(호수) river(금강) city(청사) garden(수목원) indoor(도서관) night(이응다리 밤)
  drawBackground(kind) {
    const g = this.add.graphics();
    const C = Phaser.Display.Color;
    const SKY = { night: [0x101838, 0x2a3466], indoor: [0xe8dcc4, 0xf4ecd8], lake: [0xa8dcff, 0xd8f0ff], river: [0xb8d8f8, 0xf0e8d8] };
    const sky = SKY[kind] || [0xbfe4ff, 0xeef8ff];
    for (let i = 0; i < 6; i++) {
      const c = C.Interpolate.ColorWithColor(C.ValueToColor(sky[0]), C.ValueToColor(sky[1]), 5, i);
      g.fillStyle(C.GetColor(c.r, c.g, c.b)).fillRect(0, i * 10, WIDTH, 10);
    }
    let ground = 0xa8d878, groundY = 60, tuft = 0x98cc6a, pad = [0x86bb5c, 0x9ccc70];
    if (kind === 'lake' || kind === 'river') {
      const river = kind === 'river';
      g.fillStyle(river ? 0xc8b890 : 0x7ab87a).fillRect(0, 54, WIDTH, 6);      // 건너편 기슭
      g.fillStyle(river ? 0x5aa0d8 : 0x6cb8e8).fillRect(0, 60, WIDTH, 30);     // 물
      g.fillStyle(0x9cd4f4);
      for (let x = 6; x < WIDTH; x += 28) g.fillRect(x, 66 + (x % 3) * 6, 12, 1);
      if (river) {
        // 멀리 보이는 둥근 이응다리
        g.lineStyle(3, 0xf4f0e8).strokeEllipse(160, 60, 120, 22);
        g.fillStyle(0xd8c890);
        for (let x = 4; x < WIDTH; x += 11) g.fillRect(x, 84 - (x % 4), 1, 6);   // 억새
      }
      groundY = 90;
      if (river) { ground = 0xd8d098; tuft = 0xc0b47a; pad = [0xb8ac78, 0xcfc48c]; }
    } else if (kind === 'city') {
      g.fillStyle(0xc8ccd8);
      [[0, 26, 70], [74, 18, 60], [140, 30, 50], [196, 16, 70], [270, 24, 50]].forEach(([x, y, w]) => {
        g.fillRect(x, y, w, 60 - y);
        g.fillStyle(0x7ab070).fillRect(x, y - 3, w, 3).fillStyle(0xc8ccd8);  // 옥상정원
      });
      g.fillStyle(0xb0b6c6);
      for (let x = 6; x < WIDTH; x += 10) g.fillRect(x, 36, 5, 3);
      ground = 0xb8d888;
    } else if (kind === 'garden') {
      g.fillStyle(0x5a9a58);
      for (let x = -10; x < WIDTH; x += 34) g.fillEllipse(x + 17, 50, 46, 34);
      g.fillStyle(0xe8f4f8).fillEllipse(250, 46, 90, 40).fillRect(205, 46, 90, 14);  // 온실 유리 지붕
      g.lineStyle(1, 0xa8c8d8);
      for (let x = 215; x < 295; x += 12) g.lineBetween(x, 30, x, 60);
      ground = 0x9cd070;
    } else if (kind === 'indoor') {
      g.fillStyle(0x9a6a40).fillRect(0, 0, WIDTH, 56);
      const books = [0xd05a4a, 0x4a7ad0, 0xe0b040, 0x5aa060, 0x8a5ab0];
      for (let r = 0; r < 3; r++) for (let x = 4; x < WIDTH; x += 5) {
        g.fillStyle(books[(x + r * 3) % 5]).fillRect(x, 6 + r * 17, 4, 13 - ((x * 7) % 4));
      }
      g.fillStyle(0x6a4428);
      for (let r = 0; r < 4; r++) g.fillRect(0, 19 + r * 17 - 2, WIDTH, 2);
      ground = 0xd8c4a0; tuft = 0xc8b08a; pad = [0xb89a70, 0xcab088];
    } else if (kind === 'night') {
      g.fillStyle(0xffffff);
      for (let i = 0; i < 40; i++) g.fillRect((i * 83) % WIDTH, (i * 37) % 50, 1, 1);
      g.fillStyle(0x1a2a50).fillRect(0, 52, WIDTH, 38);
      // 불 켜진 이응다리
      g.lineStyle(3, 0xffe08a).strokeEllipse(160, 60, 140, 24);
      g.fillStyle(0xffe08a);
      for (let i = 0; i < 5; i++) g.fillCircle(100 + i * 30, 50 + (i % 2) * 18, 2);
      groundY = 90; ground = 0x3a5a48; tuft = 0x2e4a3a; pad = [0x2a4436, 0x355446];
    } else {
      // 멀리 보이는 아파트
      g.fillStyle(0xd4e4f4);
      [[10, 22, 26], [44, 14, 22], [210, 18, 26], [244, 10, 30], [286, 24, 24]].forEach(([x, y, w]) => g.fillRect(x, y, w, 60 - y));
    }
    g.fillStyle(ground).fillRect(0, groundY, WIDTH, 240 - groundY);
    g.fillStyle(tuft);
    for (let y = groundY + 6; y < 240; y += 9) for (let x = (y * 7) % 23; x < WIDTH; x += 23) g.fillRect(x, y, 3, 1);
    // 발판
    g.fillStyle(pad[0]).fillEllipse(240, 72, 92, 20);
    g.fillStyle(pad[1]).fillEllipse(240, 70, 80, 14);
    g.fillStyle(pad[0]).fillEllipse(80, 114, 104, 22);
    g.fillStyle(pad[1]).fillEllipse(80, 112, 90, 16);
  }

  drawBars() {
    const bar = (g, x, y, w, ratio) => {
      g.clear();
      g.fillStyle(0x2a2a3a).fillRect(x - 1, y - 1, w + 2, 6);
      g.fillStyle(0x50506a).fillRect(x, y, w, 4);
      const col = ratio > 0.5 ? 0x58d068 : ratio > 0.2 ? 0xf0c040 : 0xe85050;
      g.fillStyle(col).fillRect(x, y, Math.round(w * Math.max(0, ratio)), 4);
    };
    bar(this.foeBar, 30, 30, 118, this.foeShown / this.foe.max);
    bar(this.petBar, 188, 94, 118, this.petShown / maxHp(this.pet.level));
    this.petHpText.setText(`${Math.max(0, Math.ceil(this.petShown))}/${maxHp(this.pet.level)}`);
    // 경험치 막대 (파란색)
    const e = this.expBar, ratio = this.pet.level >= MAX_LEVEL ? 1 : (this.pet.exp || 0) / expToNext(this.pet.level);
    e.clear();
    e.fillStyle(0x2a2a3a).fillRect(275, 103, 33, 6);
    e.fillStyle(0x50506a).fillRect(276, 104, 31, 4);
    e.fillStyle(0x58a0f0).fillRect(276, 104, Math.round(31 * Math.min(1, ratio)), 4);
    if (!this.hpLabels) {
      this.hpLabels = [addText(this, 12, 26, 'HP', { color: '#e07a30' }), addText(this, 170, 90, 'HP', { color: '#e07a30' })];
    }
  }

  tweenHp(who, to, done) {
    const key = who === 'foe' ? 'foeShown' : 'petShown';
    this.tweens.addCounter({
      from: this[key], to, duration: 450,
      onUpdate: (tw) => { this[key] = tw.getValue(); this.drawBars(); },
      onComplete: () => { this[key] = to; this.drawBars(); done && done(); },
    });
  }

  // ---------- 문제 화면 ----------
  buildQuestionUi() {
    const c = this.add.container(0, 0).setDepth(100).setVisible(false);
    c.add(drawPanel(this.add.graphics(), 4, 120, WIDTH - 8, 66));
    this.qTag = addText(this, 12, 124, '', { color: '#7a80a0' });
    this.qCombo = addText(this, WIDTH - 12, 124, '', { color: '#e07a30' }).setOrigin(1, 0);
    this.qText = addText(this, 12, 139, '', { wrap: WIDTH - 26, lineSpacing: 3 });
    this.qTimeBar = this.add.graphics();   // 제한 시간 막대 (설정에서 켰을 때만)
    c.add([this.qTag, this.qCombo, this.qText, this.qTimeBar]);

    // 4지선다·빈칸 버튼 4개
    this.btns = [];
    for (let i = 0; i < 4; i++) {
      const x = BTN.x[i % 2], y = BTN.y[Math.floor(i / 2)];
      const g = this.add.graphics();
      const num = addText(this, x + 7, y + 5, String(i + 1), { color: '#9aa0b8' });
      const t = addText(this, x + 20, y + 5, '');
      const zone = this.add.zone(x, y, BTN.w, BTN.h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => { if (this.mode === 'question' && this.q.type !== 'ox' && i < this.q.choices.length) this.answer(i); });
      c.add([g, num, t, zone]);
      this.btns.push({ x, y, w: BTN.w, h: BTN.h, g, num, t, zone });
    }
    // OX 버튼 2개
    this.oxBtns = ['O', 'X'].map((label, i) => {
      const x = BTN.x[i], y = BTN.y[0], h = BTN.y[1] + BTN.h - BTN.y[0];
      const g = this.add.graphics();
      // O · X 표시는 글씨 대신 직접 그림 (픽셀이 깔끔하게)
      const t = this.add.graphics();
      const cx = x + BTN.w / 2, cy = y + 17;
      if (i === 0) t.lineStyle(4, 0x3a78d0).strokeCircle(cx, cy, 9);
      else t.lineStyle(4, 0xd04848).lineBetween(cx - 8, cy - 8, cx + 8, cy + 8).lineBetween(cx + 8, cy - 8, cx - 8, cy + 8);
      const sub = addText(this, x + BTN.w / 2, y + 34, i ? '틀리다' : '맞다', { color: '#9aa0b8' }).setOrigin(0.5);
      const zone = this.add.zone(x, y, BTN.w, h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => { if (this.mode === 'question' && this.q.type === 'ox') this.answer(i); });
      c.add([g, t, sub, zone]);
      return { x, y, w: BTN.w, h, g, t, sub, zone };
    });
    this.qUi = c;
  }

  paintBtn(b, look) {
    const styles = {
      normal: { fill: 0xfcfaf4, accent: 0xc8cce0 },
      sel: { fill: 0xfff0c0, accent: 0xf0b040 },
      right: { fill: 0xc8f0c0, accent: 0x40a050 },
      wrong: { fill: 0xf8c8c8, accent: 0xd05050 },
      dim: { fill: 0xe4e6ee, accent: 0xc8cce0 },
    };
    b.g.clear();
    drawPanel(b.g, b.x, b.y, b.w, b.h, styles[look]);
  }

  showQuestion() {
    // 리더와의 대결은 조금 더 어려운 문제가 나옴
    const q = pickQuestion(this.opts.scope, this.used, this.difficulty(), this.opts.fallback);
    if (!q) { this.say(['퀴즈 문항을 찾지 못했어요. 퀴즈 파일을 확인해 주세요.'], () => this.end('run')); return; }
    this.q = q;
    this.cursor = 0;
    const typeName = { choice: '4지선다', ox: 'OX', blank: '빈칸' }[q.type];
    this.qTag.setText(`${scopeLabel(q.scope)} · ${STARS(q.difficulty)} · ${typeName}`);
    this.qCombo.setText(`${QUIZ_SECONDS}초`).setColor('#3a8a50');
    this.qText.setText(q.question);

    const ox = q.type === 'ox';
    this.btns.forEach((b, i) => {
      const on = !ox && i < q.choices.length;
      [b.g, b.num, b.t].forEach((o) => o.setVisible(on));
      b.zone.input.enabled = on;
      if (on) {
        b.t.setText(q.choices[i]).setScale(1);
        const maxW = b.w - 26;
        if (b.t.width > maxW) b.t.setScale(maxW / b.t.width, 1); // 너무 긴 보기는 살짝 좁혀서
      }
    });
    this.oxBtns.forEach((b) => { [b.g, b.t, b.sub].forEach((o) => o.setVisible(ox)); b.zone.input.enabled = ox; });
    this.hidden = new Set();
    if (this.lampOn && !ox) {
      this.lampOn = false;
      const wrong = q.choices.map((_, i) => i).filter((i) => i !== q.answer);
      Phaser.Utils.Array.Shuffle(wrong).slice(0, 2).forEach((i) => this.hidden.add(i));
      this.hidden.forEach((i) => { this.btns[i].t.setText('—'); this.btns[i].zone.input.enabled = false; });
      this.cursor = q.answer === 0 || !this.hidden.has(0) ? 0 : [0, 1, 2, 3].find((i) => !this.hidden.has(i));
      this.popText('지혜의 등불!', 160, 112, '#e0a020');
    }
    this.qUi.setVisible(true);
    this.mode = 'question';
    // 실제 시계로 잼: 다른 창(검색·AI)으로 넘어가면 게임은 멈춰도 시간은 계속 흐름
    this.deadline = performance.now() + QUIZ_SECONDS * 1000;
    this.timeLeft = QUIZ_SECONDS * 1000;
    this.lastTick = 0;
    this.drawTimeBar();
    this.paintChoices();
  }

  // 이 전투의 문제 난이도 (★1~5, src/systems/quiz.js 표 참고)
  //   관장 ★5, 길 위의 상대·라이벌·관장 도우미 ★4, 야생은 레벨로 ★1~3
  //   맵 파일의 대결에 "difficulty": 숫자 를 적으면 그 대결만 따로 정할 수 있음
  difficulty() {
    const t = this.trainer;
    if (t) return t.difficulty ?? (t.badge ? DIFF.veryHard : DIFF.hard);
    return this.opts.diff ?? DIFF.veryEasy;
  }

  // 제한 시간 막대: 초록 → 노랑 → 빨강
  drawTimeBar() {
    const g = this.qTimeBar;
    g.clear();
    const k = Math.max(0, this.timeLeft / (QUIZ_SECONDS * 1000));
    const col = k > 0.5 ? 0x58c070 : k > 0.25 ? 0xf0c040 : 0xe05050;
    g.fillStyle(0xd8d8e4).fillRect(10, 182, WIDTH - 20, 3);
    g.fillStyle(col).fillRect(10, 182, Math.round((WIDTH - 20) * k), 3);
  }

  activeBtns() { return this.q.type === 'ox' ? this.oxBtns : this.btns.slice(0, this.q.choices.length); }

  paintChoices(result) {
    this.activeBtns().forEach((b, i) => {
      let look = this.hidden.has(i) ? 'dim' : i === this.cursor ? 'sel' : 'normal';
      if (result) {
        look = i === result.correctIdx ? 'right' : i === result.picked ? 'wrong' : 'dim';
      }
      this.paintBtn(b, look);
    });
  }

  // i = -1 이면 시간이 다 됨
  answer(i) {
    if (this.mode !== 'question' || this.hidden.has(i)) return;
    this.mode = 'busy';
    const q = this.q;
    const correctIdx = q.type === 'ox' ? (q.answer ? 0 : 1) : q.answer;
    const ok = i === correctIdx;
    this.timeUp = i < 0;
    if (i >= 0) this.cursor = i;
    this.paintChoices({ correctIdx, picked: i });
    sfx(ok ? 'correct' : 'wrong');
    this.popText(ok ? '정답!' : this.timeUp ? '시간 끝!' : '땡!', 160, 104, ok ? '#2f9a4a' : '#d04848');
    this.time.delayedCall(800, () => {
      this.qUi.setVisible(false);
      if (ok) this.onRight(q); else this.onWrong(q);
    });
  }

  onRight(q) {
    this.score.right++;
    this.score.bonus += q.difficulty * 2;
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const gap = this.pet.level - this.foe.level;
    const dmg = Math.max(1, Math.round(attack(this.pet.level) * DIFF_MUL[q.difficulty] * gapAttack(gap) * jitter()));
    const lines = [`딩동댕! 정답이에요! (${q.ref})`];
    this.say(lines, () => {
      this.mode = 'busy';
      this.tweens.add({ targets: this.petSpr, x: 96, y: 108, duration: 120, yoyo: true, ease: 'Quad.out' });
      this.time.delayedCall(140, () => {
        sfx('hit');
        this.hitFlash(this.foeSpr);
        this.popText('-' + dmg, 262, 40, '#d04848');
        this.foe.hp = Math.max(0, this.foe.hp - dmg);
        this.tweenHp('foe', this.foe.hp, () => {
          const msg = [`${this.petName}의 말씀 공격! ${j(this.foe.name, '에게')} ${dmg} 데미지!`];
          if (gap >= 5 && this.foe.hp > 0) msg.push('레벨 차이가 커서 아주 잘 통했다!');
          else if (gap <= -5 && this.foe.hp > 0) msg.push('상대 레벨이 훨씬 높아서 잘 안 통한다…');
          this.say(msg, () => (this.foe.hp <= 0 ? this.win() : this.openMenu()));
        });
      });
    });
  }

  onWrong(q) {
    this.score.wrong++;
    this.streak = 0;
    const ans = answerText(q);
    const lines = [`${this.timeUp ? '시간이 다 됐어요! ' : '아쉬워요! '}정답은 「${ans}」${josa(ans, '이에요/예요')}.`];
    lines.push(q.explain ? `${q.explain} (${q.ref})` : `근거 말씀: ${q.ref}`);
    this.say(lines, () => {
      this.mode = 'busy';
      const dmg = Math.max(1, Math.round(wildAttack(this.foe.level) * gapDefend(this.pet.level - this.foe.level) * jitter()));
      this.tweens.add({ targets: this.foeSpr, x: 222, y: 80, duration: 120, yoyo: true, ease: 'Quad.out' });
      this.time.delayedCall(140, () => {
        sfx('hit');
        this.hitFlash(this.petSpr);
        this.cameras.main.shake(120, 0.006);
        this.popText('-' + dmg, 104, 70, '#d04848');
        this.pet.hp = Math.max(0, this.pet.hp - dmg);
        this.tweenHp('pet', this.pet.hp, () => {
          const move = FOE_MOVES[Math.floor(Math.random() * FOE_MOVES.length)];
          this.say([`${this.foe.name}의 반격! ${move}`, `${j(this.petName, '이/가')} ${dmg} 데미지를 입었다.`],
            () => (this.pet.hp <= 0 ? this.petDown() : this.openMenu()));
        });
      });
    });
  }

  // ---------- 행동 메뉴 (가방 고르기에도 같은 칸을 씀) ----------
  buildMenu() {
    const c = this.add.container(0, 0).setDepth(100).setVisible(false);
    c.add(drawPanel(this.add.graphics(), 4, 186, WIDTH - 8, 50));
    this.menuPrompt = addText(this, 14, 196, '', { lineSpacing: 6 });
    c.add(this.menuPrompt);
    this.menuItems = [0, 1, 2, 3].map((i) => {
      const x = (i % 2 ? 248 : 158), y = 196 + Math.floor(i / 2) * 20;
      const t = addText(this, x, y, '').setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { if (this.mode === 'menu') { this.menuCursor = i; this.pickMenu(); } });
      c.add(t);
      return t;
    });
    this.menuArrow = addText(this, 0, 0, '▶', { color: '#e07a30' });
    c.add(this.menuArrow);
    this.menuUi = c;
    this.menuCursor = 0;
  }

  // labels 4개, onPick(번호), cancel: B를 눌렀을 때 갈 번호
  showGrid(prompt, labels, onPick, cancel = 3) {
    this.mode = 'menu';
    this.menuPrompt.setText(prompt);
    labels.forEach((l, i) => this.menuItems[i].setText(l));
    this.gridPick = onPick;
    this.gridCancel = cancel;
    this.menuUi.setVisible(true);
    this.placeMenuArrow();
  }

  openMenu() {
    this.showGrid(`${j(this.petName, '은/는')}\n무엇을 할까?`, MENU, (i) => this.chooseMenu(i));
  }

  placeMenuArrow() {
    const t = this.menuItems[this.menuCursor];
    this.menuArrow.setPosition(t.x - 12, t.y);
  }

  pickMenu() {
    sfx('select');
    this.menuUi.setVisible(false);
    this.mode = 'busy';
    this.gridPick(this.menuCursor);
  }

  chooseMenu(i) {
    switch (i) {
      case 0: this.showQuestion(); break;
      case 1: this.menuCursor = 0; this.openBag(); break;
      case 2:
        if (this.trainer) this.say([`${j(this.foe.name, '은/는')} 이미 ${this.trainer.name}의 친구예요.`, '(대결 상대의 로고스는 초대할 수 없어요.)'], () => this.openMenu());
        else this.tryInvite();
        break;
      case 3:
        if (this.trainer) this.say(['말씀 대결에서는 물러설 수 없어!', '(져도 괜찮아요. 쉼터에서 회복하고 다시 도전할 수 있어요.)'], () => this.openMenu());
        else { sfx('run'); this.say(['무사히 빠져나왔다!'], () => this.end('run')); }
        break;
    }
  }

  // ---------- 가방 ----------
  openBag() {
    const labels = [`보리떡 ×${count('bread')}`, `등불 ×${count('lamp')}`, `감람유 ×${count('oil')}`, '돌아가기'];
    this.showGrid('무엇을 쓸까?\n(초대 카드는 「초대하기」)', labels, (i) => {
      const back = () => { this.menuCursor = 1; this.openMenu(); };
      if (i === 3) return back();
      if (i === 0) {
        if (!count('bread')) return this.say(['보리떡이 없어요.'], back);
        const healed = useBread(this.pet);
        if (!healed) return this.say([`${j(this.petName, '은/는')} 이미 기운이 넘쳐요!`], back);
        this.sparkle(80, 90);
        return this.tweenHp('pet', this.pet.hp, () => this.say([`보리떡을 먹은 ${j(this.petName, '이/가')} HP를 ${healed} 회복했다!`], back));
      }
      if (i === 1) {
        if (!count('lamp')) return this.say(['지혜의 등불이 없어요.', '(리더를 이기거나 수풀의 로고스가 가끔 남기고 가요.)'], back);
        if (this.lampOn) return this.say(['등불은 이미 켜져 있어요!'], back);
        takeItem('lamp');
        this.lampOn = true;
        return this.say(['지혜의 등불을 켰다!', '다음 4지선다·빈칸 문제에서 틀린 보기 2개가 사라져요.'], back);
      }
      if (i === 2) {
        const down = state.party.find((p) => petHp(p) <= 0);
        if (!count('oil')) return this.say(['감람유가 없어요.'], back);
        if (!down) return this.say(['쓰러진 로고스가 없어요.'], back);
        useOil(down);
        const n = window.GAME_DATA.monsters[down.species].name;
        return this.say([`감람유를 발라 주자 ${j(n, '이/가')} 다시 일어났다!`], back);
      }
    }, 3);
  }

  // ---------- 초대하기 ----------
  inviteChance() {
    const ratio = this.foe.hp / this.foe.max;
    // HP 100% → 15%, 25% 이하 → 70%, 그 사이는 고르게
    let p = ratio <= 0.25 ? 0.7 : 0.15 + (0.55 * (1 - ratio)) / 0.75;
    if (this.streak >= 3) p += 0.15;   // 3연속 정답 직후 보너스
    return Math.min(0.9, p);
  }

  tryInvite() {
    if (!count('card')) {
      this.say(['초대 카드가 없어요!', '(교회에서 전도사님께 말을 걸면 채워 주세요.)'], () => this.openMenu());
      return;
    }
    takeItem('card');
    const ok = Math.random() < this.inviteChance();
    const wobbles = ok ? 3 : Phaser.Math.Between(0, 2);
    this.say([`${state.name || '나'}의 초대 카드! (남은 카드 ${count('card')}장)`, `「${this.foe.name}, 우리 친구가 되어 줄래?」`], () => {
      this.mode = 'busy';
      const card = this.add.rectangle(80, 100, 10, 14, 0xfff6d8).setStrokeStyle(2, 0xe0a030).setDepth(150);
      sfx('throw');
      this.tweens.add({
        targets: card, x: 240, y: 52, angle: 360, duration: 450, ease: 'Quad.out',
        onComplete: () => {
          this.foeSpr.setTintFill(0xfff3a0);
          this.tweens.add({ targets: this.foeSpr, scale: 0, duration: 250, onComplete: () => this.wobble(card, wobbles, ok) });
        },
      });
    });
  }

  wobble(card, n, ok) {
    const step = (k) => {
      if (k >= n) return ok ? this.inviteOk(card) : this.inviteFail(card);
      sfx('wobble');
      this.tweens.add({ targets: card, angle: { from: -20, to: 20 }, duration: 160, yoyo: true,
        onComplete: () => this.time.delayedCall(250, () => step(k + 1)) });
    };
    this.time.delayedCall(300, () => step(0));
  }

  inviteFail(card) {
    sfx('inviteFail');
    card.destroy();
    this.foeSpr.clearTint();
    this.sparkle(240, 52);
    this.tweens.add({ targets: this.foeSpr, scale: 3, duration: 200 });
    const lines = [`${j(this.foe.name, '은/는')} 아직 마음을 열지 않았다…`];
    if (this.foe.hp / this.foe.max > 0.5) lines.push('(퀴즈를 더 맞혀서 상대가 지쳤을 때 초대하면 잘 받아 줘요.)');
    this.say(lines, () => this.openMenu());
  }

  inviteOk(card) {
    playJingle('victory', false);
    this.sparkle(card.x, card.y);
    this.tweens.add({ targets: card, scale: 1.4, alpha: 0, duration: 400, onComplete: () => card.destroy() });
    const where = addFriend(this.foe.id, this.foe.level);
    const lines = [`축하해요! ${j(this.foe.name, '이/가')} 친구가 되었다!`, `${this.foe.name}의 정보가 도감에 기록되었다.`];
    if (where === 'box') lines.push(`함께 다니는 로고스가 가득해서 ${j(this.foe.name, '은/는')} 교회 「로고스 쉼터」에서 기다리기로 했다.`);
    this.time.delayedCall(450, () => this.say(lines, () => this.reward(true)));
  }

  // ---------- 끝 ----------
  win() {
    this.mode = 'busy';
    this.tweens.add({ targets: this.foeSpr, alpha: 0, y: 50, duration: 600 });
    this.sparkle(240, 50);
    const { right, wrong } = this.score;
    const tr = this.trainer;
    const more = tr && this.teamIdx < this.team.length - 1;
    if (more) sfx('faint'); else playJingle('victory', false);
    const lines = tr
      ? [`${j(this.foe.name, '은/는')} 지쳐서 ${tr.name}에게 돌아갔다!`]
      : [`${j(this.foe.name, '은/는')} 말씀을 듣고 만족한 듯 수풀로 돌아갔다!`];
    if (!more) lines.push(`맞힌 문제 ${right}개 · 틀린 문제 ${wrong}개${this.bestStreak >= 2 ? ` · 최고 ${this.bestStreak}연속` : ''}`);
    this.time.delayedCall(650, () => this.say(lines, () => this.reward(false, more ? () => this.nextFoe() : null)));
  }

  setFoe(t) {
    const mons = window.GAME_DATA.monsters;
    const hp = wildMaxHp(t.level);
    this.foe = { id: t.id, name: mons[t.id].name, level: t.level, hp, max: hp };
    this.firstMeet = !state.dex.seen[t.id];
    markSeen(t.id);
  }

  // 대결 상대가 다음 로고스를 내보냄
  nextFoe() {
    this.teamIdx++;
    this.setFoe(this.team[this.teamIdx]);
    this.foeNameText.setText(this.foe.name);
    this.foeLvText.setText('Lv.' + this.foe.level);
    this.foeShown = this.foe.hp;
    this.drawBars();
    this.drawTeamDots();
    this.foeSpr.setTexture('pet_' + this.foe.id, 0).clearTint().setAlpha(1).setScale(3).setPosition(WIDTH + 40, 74);
    this.tweens.add({ targets: this.foeSpr, x: 240, duration: 450, ease: 'Quad.out' });
    const left = this.team.length - this.teamIdx;
    this.time.delayedCall(500, () => this.say([
      `${j(this.trainer.name, '은/는')} ${j(this.foe.name, '을/를')} 내보냈다!${this.firstMeet ? ' (도감에 새로 기록!)' : ''}`,
      ...(left === 1 ? [`「${this.trainer.lastWords || '마지막 로고스야. 힘내!'}」`] : []),
    ], () => this.openMenu()));
  }

  // 대결 상대의 남은 로고스 표시 (● 남음, ○ 지침)
  drawTeamDots() {
    const g = this.teamDots;
    g.clear();
    if (!this.trainer) return;
    this.team.forEach((_, i) => {
      const x = 18 + i * 12, y = 48;
      g.fillStyle(0x2a2a3a).fillCircle(x, y, 4);
      g.fillStyle(i < this.teamIdx ? 0x8a8ea8 : 0xf0c040).fillCircle(x, y, 3);
    });
  }

  // 경험치 + 가끔 아이템 + 레벨업 + 진화
  reward(invited, next) {
    const p = this.pet;
    const exp = battleExp(this.foe.level, this.score.bonus);
    const before = p.level;
    const ups = gainExp(p, exp);
    const lines = [`${j(this.petName, '은/는')} 경험치를 ${exp} 얻었다!`];
    const drop = invited || this.trainer ? null : this.rollDrop();
    this.tweenExp(before, () => {
      if (ups.length) {
        this.petLvText.setText('Lv.' + p.level);
        this.petShown = p.hp;
        this.drawBars();
        this.popText('레벨 업!', 240, 92, '#e07a30', 16);
        playJingle('levelup');
        const last = ups[ups.length - 1];
        lines.push(`${j(this.petName, '은/는')} 레벨 ${last.level}이 되었다! (최대 HP +${ups.reduce((s, u) => s + u.hpUp, 0)})`);
      }
      if (drop) { addItem(drop); lines.push(`${j(this.foe.name, '이/가')} ${ITEMS[drop].name}을 남기고 갔다!`); }
      if (next) return this.say(lines, next);
      this.say(lines, () => (evolveTarget(p) ? this.playEvolution() : this.end('win')));
    });
  }

  rollDrop() {
    const r = Math.random();
    if (r < 0.2) return 'bread';
    if (r < 0.26) return 'lamp';
    if (r < 0.3) return 'oil';
    return null;
  }

  tweenExp(beforeLevel, done) {
    // 레벨이 올랐으면 막대를 한 번 꽉 채웠다가 새로 시작
    if (this.pet.level > beforeLevel) {
      const e = this.expBar;
      e.fillStyle(0x58a0f0).fillRect(276, 104, 31, 4);
      this.time.delayedCall(350, () => { this.drawBars(); done(); });
    } else { this.drawBars(); this.time.delayedCall(250, done); }
  }

  // ---------- 진화 연출 ----------
  playEvolution() {
    const p = this.pet;
    const mons = window.GAME_DATA.monsters;
    const from = p.species, to = evolveTarget(p);
    const oldName = mons[from].name, newName = mons[to].name;
    this.say([`어라…? ${oldName}의 모습이…!`], () => {
      this.mode = 'busy';
      playMusic('evolve');
      const shade = this.add.rectangle(0, 0, WIDTH, 240, 0x101428, 0.85).setOrigin(0).setDepth(400).setAlpha(0);
      const spr = this.add.sprite(160, 120, 'pet_' + from, 0).setScale(4).setDepth(401);
      this.petSpr.setVisible(false);
      this.tweens.add({ targets: shade, alpha: 1, duration: 400 });
      // 옛 모습 ↔ 새 모습이 점점 빠르게 바뀜
      const gaps = [500, 420, 340, 280, 220, 170, 130, 100, 80, 60, 50, 40];
      let t = 600;
      gaps.forEach((g, i) => {
        t += g;
        this.time.delayedCall(t, () => {
          // 새 모습은 하얀 빛으로, 옛 모습은 원래 색으로 번갈아
          spr.setTexture('pet_' + (i % 2 ? from : to), 0);
          if (i % 2) spr.clearTint(); else spr.setTintFill(0xffffff);
        });
      });
      this.time.delayedCall(t + 200, () => {
        evolve(p);
        playJingle('evolved');
        spr.setTexture('pet_' + to, 0).clearTint();
        this.cameras.main.flash(500, 255, 255, 255);
        for (let k = 0; k < 3; k++) this.time.delayedCall(k * 180, () => this.sparkle(160, 100));
        this.tweens.add({ targets: spr, y: 112, duration: 300, yoyo: true, repeat: 1 });
        this.petName = newName;
        this.time.delayedCall(900, () => this.say([
          `축하해요! ${j(oldName, '은/는')} ${josaTo(newName)} 자랐다!`,
          `${newName}의 정보가 도감에 기록되었다.`,
        ], () => this.end('win')));
      });
    });
  }

  // 지친 로고스 대신 다음 친구가 나서기 (모두 지치면 교회로)
  petDown() {
    this.mode = 'busy';
    sfx('faint');
    this.tweens.add({ targets: this.petSpr, alpha: 0, y: 130, duration: 600 });
    const next = firstAlive();
    if (!next) { this.time.delayedCall(650, () => this.lose()); return; }
    const mons = window.GAME_DATA.monsters;
    this.time.delayedCall(650, () => this.say([`${j(this.petName, '이/가')} 지쳐 쓰러졌다…`], () => {
      this.pet = next;
      this.petName = mons[next.species].name;
      this.streak = 0;
      this.petNameText.setText(this.petName);
      this.petLvText.setText('Lv.' + next.level);
      this.petShown = next.hp;
      this.drawBars();
      this.petSpr.setTexture('pet_' + next.species, 2).setAlpha(1).setPosition(-40, 116);
      this.tweens.add({ targets: this.petSpr, x: 80, duration: 400, ease: 'Quad.out' });
      this.time.delayedCall(450, () => this.say([`가라, ${this.petName}!`], () => this.openMenu()));
    }));
  }

  lose() {
    this.mode = 'busy';
    stopMusic();
    this.say([
      `${j(this.petName, '이/가')} 지쳐 쓰러졌다…`,
      `${j(state.name || '나', '은/는')} 로고스들을 안고 서둘러 쉴 곳으로 돌아갔다!`,
    ], () => this.end('lose'));
  }

  end(result) {
    if (this.mode === 'end') return;
    this.mode = 'end';
    this.cameras.main.fadeOut(300);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.stop();
      this.scene.resume('Field', { battle: result });
    });
  }

  // ---------- 효과 ----------
  say(lines, next) {
    this.mode = 'msg';
    this.dialog.show(lines, next);
  }

  hitFlash(spr) {
    let n = 0;
    this.time.addEvent({
      delay: 70, repeat: 3,
      callback: () => { (n++ % 2 === 0) ? spr.setTintFill(0xffffff) : spr.clearTint(); },
    });
    this.time.delayedCall(320, () => spr.clearTint());
    this.tweens.add({ targets: spr, x: spr.x + 4, duration: 50, yoyo: true, repeat: 2 });
  }

  popText(str, x, y, color, size = 14) {
    const t = addText(this, x, y, str, { size, color, stroke: '#ffffff', strokeThickness: 3 }).setOrigin(0.5).setDepth(300);
    this.tweens.add({ targets: t, y: y - 14, alpha: 0, delay: 500, duration: 500, onComplete: () => t.destroy() });
  }

  sparkle(x, y) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = this.add.rectangle(x, y, 3, 3, i % 2 ? 0xfff3a0 : 0xffffff).setDepth(200);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 24, alpha: 0, duration: 600, onComplete: () => s.destroy() });
    }
  }

  // ---------- 매 프레임 ----------
  update(time, delta) {
    this.controls.update();
    const c = this.controls;
    if (this.mode === 'msg') { this.dialog.update(c, delta); if (!this.dialog.open && this.mode === 'msg') this.mode = 'busy'; return; }

    if (this.mode === 'menu') {
      const d = c.justDir;
      if (d === 'left' || d === 'right') this.menuCursor ^= 1;
      if (d === 'up' || d === 'down') this.menuCursor ^= 2;
      if (d) { this.placeMenuArrow(); sfx('cursor'); }
      if (c.justA) this.pickMenu();
      else if (c.justB) { this.menuCursor = this.gridCancel; this.placeMenuArrow(); }
      return;
    }

    if (this.mode === 'question') {
      const n = this.activeBtns().length;
      const d = c.justDir;
      if (d && this.hidden.size) {
        // 등불로 보기가 2개만 남았을 때는 남은 둘 사이를 오감
        const vis = [0, 1, 2, 3].filter((i) => i < n && !this.hidden.has(i));
        this.cursor = vis[(vis.indexOf(this.cursor) + 1) % vis.length];
        this.paintChoices();
      } else if (d) {
        if (this.q.type === 'ox') { if (d === 'left' || d === 'right') this.cursor ^= 1; }
        else {
          if (d === 'left' || d === 'right') this.cursor ^= 1;
          if (d === 'up' || d === 'down') this.cursor ^= 2;
          if (this.cursor >= n) this.cursor = n - 1;
        }
        this.paintChoices();
        sfx('cursor');
      }
      if (c.justA) { this.answer(this.cursor); return; }
      // 제한 시간
      this.timeLeft = this.deadline - performance.now();
      const sec = Math.max(0, Math.ceil(this.timeLeft / 1000));
      if (sec !== this.lastTick) {
        this.lastTick = sec;
        this.qCombo.setText(`${sec}초`).setColor(sec <= 3 ? '#d04848' : sec <= 5 ? '#d08a20' : '#3a8a50');
        if (sec <= 5 && sec > 0) sfx('cursor');
      }
      this.drawTimeBar();
      if (this.timeLeft <= 0) this.answer(-1);
    }
  }
}
