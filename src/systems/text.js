// 대사 속 {name}, {pet}, {elder} 바꾸기 + 받침에 맞는 조사 고르기
//   {elder}: 어린아이가 주인공을 부르는 말 (여자 주인공 → 언니, 남자 → 형)
//   "{name|이/가}" → 이름 뒤에 받침이 있으면 '이', 없으면 '가'
import { state, leadPet } from './state.js';

function hasBatchim(word) {
  const ch = word.charCodeAt(word.length - 1);
  if (ch < 0xac00 || ch > 0xd7a3) return false;
  return (ch - 0xac00) % 28 !== 0;
}
function batchimIsRieul(word) {
  const ch = word.charCodeAt(word.length - 1);
  return ch >= 0xac00 && ch <= 0xd7a3 && (ch - 0xac00) % 28 === 8;
}

export function josa(word, pair) {
  const [withB, withoutB] = pair.split('/');
  if (pair === '으로/로') return hasBatchim(word) && !batchimIsRieul(word) ? withB : withoutB;
  return hasBatchim(word) ? withB : withoutB;
}

export function petName() {
  const p = leadPet();
  if (!p) return '로고스';
  return window.GAME_DATA?.monsters?.[p.species]?.name || '로고스';
}

export function format(str) {
  const vars = { name: state.name || '친구', pet: petName(), elder: state.gender === 'f' ? '언니' : '형' };
  return str.replace(/\{(\w+)(?:\|([^}]+))?\}/g, (m, key, pair) => {
    const w = vars[key];
    if (w === undefined) return m;
    return pair ? w + josa(w, pair) : w;
  });
}
