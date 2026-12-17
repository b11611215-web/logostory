// 이야기 진행: 말씀 배지, 맵 파일 속 조건("badge:creation", "badges>=5" 등), 라이벌 로고스
import { state } from './state.js';

// 말씀 배지 5개 (이응다리의 다섯 등불)
export const BADGES = [
  { id: 'creation', name: '창조 배지', region: '세종호수공원', leader: '한별', color: 0x58b0e8, mark: '빛',
    verse: '하나님이 지으신 모든 것이 보시기에 좋았어요. (창세기 1:31)' },
  { id: 'exodus', name: '출애굽 배지', region: '금강변 · 이응다리', leader: '도윤', color: 0xe0804a, mark: '길',
    verse: '하나님은 바다 가운데에도 길을 내셨어요. (출애굽기 14:21-22)' },
  { id: 'kingdom', name: '왕국 배지', region: '정부세종청사', leader: '정 주무관', color: 0xd0a840, mark: '왕',
    verse: '사람은 겉모습을 보지만 하나님은 마음을 보세요. (사무엘상 16:7)' },
  { id: 'praise', name: '찬양 배지', region: '국립세종수목원', leader: '솔', color: 0x6cc070, mark: '찬',
    verse: '하나님은 나를 돌보시는 목자이셔서 부족함이 없어요. (시편 23:1)' },
  { id: 'gospel', name: '복음 배지', region: '국립세종도서관', leader: '하람', color: 0xe86a8a, mark: '복',
    verse: '예수님은 세상의 빛이에요. (요한복음 8:12)' },
];

export function hasBadge(id) { return !!state.flags['badge_' + id]; }
export function badgeCount() { return BADGES.filter((b) => hasBadge(b.id)).length; }
export function giveBadge(id) { state.flags['badge_' + id] = true; }

// 조건 글자 해석. 여러 조건은 & 로 잇기. 앞에 ! 를 붙이면 "아닐 때".
//   badge:creation   그 배지가 있을 때
//   badges>=3        배지가 3개 이상일 때
//   flag:rival1      그 표시가 있을 때 (대결에서 이기면 생김)
//   pet              로고스를 데리고 있을 때
export function cond(str) {
  if (!str) return true;
  return str.split('&').every((part) => {
    let s = part.trim();
    const neg = s.startsWith('!');
    if (neg) s = s.slice(1);
    let ok;
    let m;
    if ((m = s.match(/^badges\s*>=\s*(\d+)$/))) ok = badgeCount() >= +m[1];
    else if (s.startsWith('badge:')) ok = hasBadge(s.slice(6));
    else if (s.startsWith('flag:')) ok = !!state.flags[s.slice(5)];
    else if (s === 'pet') ok = state.party.length > 0;
    else { console.warn('[조건] 모르는 조건이에요:', s); ok = false; }
    return neg ? !ok : ok;
  });
}

// 라이벌 예준의 로고스: 내가 고르지 않은 스타터 중 하나 ("@rival:1" = 1단계, ":2" = 2단계 …)
export function resolveSpecies(id) {
  if (!id.startsWith('@rival')) return id;
  const stage = +(id.split(':')[1] || 1);
  const { starters, monsters } = window.GAME_DATA;
  const mine = state.flags.starter || state.party[0]?.species || starters[0];
  const myBase = starters.find((s) => mine.startsWith(s.replace(/\d+$/, ''))) || starters[0];
  let sp = starters[(starters.indexOf(myBase) + 1) % starters.length];
  for (let i = 1; i < stage && monsters[sp].evolvesTo; i++) sp = monsters[sp].evolvesTo;
  return sp;
}
