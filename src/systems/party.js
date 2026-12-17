// 로고스 능력치 · 경험치 · 레벨업 · 진화 · 친구 추가
import { state, markCaught } from './state.js';

export const MAX_LEVEL = 30;
export const PARTY_MAX = 3;

// 내 로고스
export const maxHp = (level) => 18 + level * 4;           // Lv.5 → 38
export const attack = (level) => 6 + level * 1.5;          // Lv.5 → 13.5
// 야생 로고스
export const wildMaxHp = (level) => 12 + level * 4;        // Lv.3 → 24
export const wildAttack = (level) => 4 + level * 1.5;      // Lv.3 → 8.5

export const DIFF_MUL = { 1: 1.0, 2: 1.3, 3: 1.6 };       // 난이도 배율
export function comboMul(streak) {                          // 연속 정답 배율
  if (streak >= 4) return 2.0;
  if (streak === 3) return 1.5;
  if (streak === 2) return 1.25;
  return 1.0;
}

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
