// 가방 아이템
import { state } from './state.js';
import { maxHp, petHp } from './party.js';

export const ITEMS = {
  card:  { name: '초대 카드',   desc: '야생 로고스를 친구로 초대해요. 상대가 지쳐 있을수록 잘 받아 줘요.' },
  bread: { name: '보리떡',     desc: '로고스의 HP를 최대 HP의 40%만큼 회복해요. (오병이어 이야기)' },
  lamp:  { name: '지혜의 등불', desc: '전투에서 4지선다·빈칸 문제의 틀린 보기 2개를 지워 줘요.' },
  oil:   { name: '감람유',     desc: '쓰러진 로고스를 HP 절반으로 일으켜 세워요.' },
};
export const ITEM_ORDER = ['card', 'bread', 'lamp', 'oil'];
export const CARD_REFILL = 5;   // 교회에서 채워 주는 초대 카드 수

export const count = (id) => state.bag[id] || 0;
export function addItem(id, n = 1) { state.bag[id] = count(id) + n; }
export function takeItem(id) {
  if (count(id) <= 0) return false;
  state.bag[id]--;
  return true;
}

// 보리떡: 회복한 양 (0이면 쓸 필요 없음)
export function useBread(p) {
  const hp = petHp(p);
  if (hp <= 0 || hp >= maxHp(p.level) || !takeItem('bread')) return 0;
  p.hp = Math.min(maxHp(p.level), hp + Math.max(25, Math.round(maxHp(p.level) * 0.4)));   // 레벨이 높아 HP가 커져도 쓸모 있게
  return p.hp - hp;
}
// 감람유: 쓰러진 로고스 일으키기
export function useOil(p) {
  if (petHp(p) > 0 || !takeItem('oil')) return false;
  p.hp = Math.ceil(maxHp(p.level) / 2);
  return true;
}
