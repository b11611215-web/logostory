// 로고스 능력치 · 경험치 · 레벨업 · 진화 · 친구 추가
import { state, markCaught } from './state.js';

export const MAX_LEVEL = 30;
export const PARTY_MAX = 3;

// 내 로고스: 레벨이 오를수록 HP도 공격도 커짐 (한 마리 잡는 데 문제 4~5개쯤)
export const maxHp = (level) => 20 + level * 6;           // Lv.5 → 50, Lv.10 → 80, Lv.20 → 140
export const attack = (level) => 4 + level * 1.2;          // Lv.5 → 10, Lv.10 → 16, Lv.20 → 28
// 야생·상대 로고스
export const wildMaxHp = (level) => 16 + level * 6;        // Lv.5 → 46, Lv.10 → 76, Lv.20 → 136
export const wildAttack = (level) => 3 + level * 1.2;      // Lv.5 → 9, Lv.10 → 15, Lv.20 → 27

// 레벨 차이 보정: 내가 높을수록 세게 치고 덜 맞음, 낮을수록 약하게 치고 더 맞음
//   gap = 내 레벨 - 상대 레벨.  한 레벨 차이마다 주는 힘 ±8%, 받는 힘 ∓6%
export const gapAttack = (gap) => Math.min(2.0, Math.max(0.6, 1 + gap * 0.08));   // 내가 주는 데미지 배율
export const gapDefend = (gap) => Math.min(1.6, Math.max(0.4, 1 - gap * 0.06));   // 내가 받는 데미지 배율

export const DIFF_MUL = { 1: 1.0, 2: 1.15, 3: 1.3, 4: 1.45, 5: 1.6 };   // 어려운 문제(★가 많을수록)를 맞히면 더 세게

// 다음 레벨까지 필요한 경험치 (Lv.5 → 28, Lv.9 → 44)
export const expToNext = (level) => 8 + level * 4;
// 전투에서 얻는 경험치: 상대 레벨 + 맞힌 문제(어려울수록 더 많이)
export const battleExp = (foeLevel, quizBonus) => 6 + foeLevel * 3 + quizBonus;

const mons = () => window.GAME_DATA.monsters;

export function makePet(species, level) {
  return { species, level, exp: 0, hp: maxHp(level) };
}

export function petHp(p) {
  if (p.hp == null || p.hp > maxHp(p.level)) p.hp = maxHp(p.level);
  return p.hp;
}

export function healParty() {
  for (const p of [...state.party, ...state.box]) p.hp = maxHp(p.level);
}

// 첫 번째로 기운이 남은 로고스 (모두 쓰러졌으면 null)
export function firstAlive() {
  return state.party.find((p) => petHp(p) > 0) || null;
}

// 경험치 주기 → 오른 레벨 목록 [{ level, hpUp }]
export function gainExp(p, amount) {
  const ups = [];
  if (p.level >= MAX_LEVEL) return ups;
  p.exp = (p.exp || 0) + amount;
  while (p.level < MAX_LEVEL && p.exp >= expToNext(p.level)) {
    p.exp -= expToNext(p.level);
    const before = maxHp(p.level);
    p.level++;
    const hpUp = maxHp(p.level) - before;
    p.hp = Math.min(maxHp(p.level), petHp(p) + hpUp);
    ups.push({ level: p.level, hpUp });
  }
  if (p.level >= MAX_LEVEL) p.exp = 0;
  return ups;
}

// 진화할 수 있으면 다음 모습의 id
export function evolveTarget(p) {
  const m = mons()[p.species];
  return m && m.evolvesTo && p.level >= m.evolveLevel ? m.evolvesTo : null;
}

export function evolve(p) {
  const to = evolveTarget(p);
  if (!to) return null;
  p.species = to;
  markCaught(to);
  return to;
}

// 친구가 된 로고스 넣기 → 'party' 또는 'box'(쉼터)
export function addFriend(species, level) {
  markCaught(species);
  const pet = makePet(species, level);
  if (state.party.length < PARTY_MAX) { state.party.push(pet); return 'party'; }
  state.box.push(pet);
  return 'box';
}

export const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
export const jitter = () => 0.9 + Math.random() * 0.2;
