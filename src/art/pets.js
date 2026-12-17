// 로고스(펫) 필드용 16×16 그림
// 글자 뜻: k 외곽선, a 몸, b 몸 그림자, w 반짝임, e 눈, r 볼, l/L 잎, y 부리·발
// 프레임 순서: 아래(0,1) 위(2,3) 왼쪽(4,5). 두 번째 프레임은 살짝 통통 튀는 모습.
import { makeCanvas, drawRows, checkRows } from './util.js';
import { PETS2 } from './pets2.js';

const PETS = {
  // 겨자콩: 겨자씨 + 머리 위 'ㅅ' 새싹
  seed1: {
    pal: { k: '#2c3a1e', a: '#c8d85a', b: '#9ab040', l: '#6cc04a', L: '#3f8a35', e: '#22281a', w: '#f2f8c8', r: '#f0a0a0' },
    rows: [
      '................',
      '.....kk..kk.....',
      '....kllk.kllk...',
      '.....kLlkLlk....',
      '.......LL.......',
      '.....kkkkkk.....',
      '....kaaaaaak....',
      '...kawaaaaaak...',
      '...kaaaaaaaak...',
      '...kaeaaaaeak...',
      '...kaeaaaaeak...',
      '...kbraaaarbk...',
      '....kbbbbbbk....',
      '.....kkkkkk.....',
      '.....kk..kk.....',
      '................',
    ],
  },
  // 조약돌콩: 금강 조약돌 + 배의 'ㅁ' 무늬
  stone1: {
    pal: { k: '#2a2e3a', a: '#9aa8bc', b: '#6e7c92', w: '#d6deea', e: '#1c1f28', r: '#e8a0a0' },
    rows: [
      '................',
      '................',
      '................',
      '......kkkk......',
      '....kkaaaakk....',
      '...kaawwaaaak...',
      '..kaawaaaaaaak..',
      '..kaaaaaaaaaak..',
      '..kaaeaaaaeaak..',
      '..kaaeaaaaeaak..',
      '..karaabbaarak..',
      '..kaaabaabaaak..',
      '..kbaabbbbaabk..',
      '...kbbbbbbbbk...',
      '....kkkkkkkk....',
      '....kk....kk....',
    ],
  },
  // 올리브콩: 감람나무 잎을 단 아기 비둘기
  dove1: {
    pal: { k: '#3a3a48', a: '#fbfbff', b: '#c8d4e8', y: '#f0a040', l: '#7cb04a', L: '#4f8a35', e: '#22222c', r: '#f2a8b8' },
    rows: [
      '................',
      '.........ll.....',
      '........lLk.....',
      '......kkkk......',
      '....kkaaaakk....',
      '...kaaaaaaaak...',
      '..kaaaaaaaaaak..',
      '..kaeaaaaaaeak..',
      '..kaeaayyaaeak..',
      '..kraaayyaaark..',
      '..kbaaaaaaaabk..',
      '..kbbaaaaaabbk..',
      '...kbaaaaaabk...',
      '....kkkkkkkk....',
      '.....yk..ky.....',
      '................',
    ],
  },

  // ----- 야생 로고스 (2단계: 다정동 · 호수공원) -----
  // 털뭉양: 잃은 양 비유 (눅 15장) — 구름 같은 털뭉치
  sheep1: {
    pal: { k: '#3a3440', a: '#f8f6f0', w: '#ffffff', b: '#d6d0c8', f: '#8a7468', e: '#1e1a20', r: '#f0a0a8' },
    rows: [
      '................',
      '....kk.kk.kk....',
      '...kwwkwwkwwk...',
      '..kwaaaaaaaawk..',
      '.kwaakkkkkkaawk.',
      '.kaakffffffkaak.',
      '.kaakfeffefkaak.',
      '.kwakfrffrfkawk.',
      '..kakkffffkkak..',
      '.kwaaakkkkaaawk.',
      '.kaaaaaaaaaaaak.',
      '..kbaaaaaaaabk..',
      '...kbbbbbbbbk...',
      '....kkkkkkkk....',
      '....kk....kk....',
      '................',
    ],
  },
  // 참새짹: 참새 한 마리도 (마 10:29)
  sparrow1: {
    pal: { k: '#33241a', H: '#9a6438', a: '#f6e6c8', b: '#c8a47a', w: '#ffffff', e: '#1e1610', r: '#f0a088', y: '#f0b040' },
    rows: [
      '................',
      '................',
      '......kkkk......',
      '....kkHHHHkk....',
      '...kHHHHHHHHk...',
      '..kHHaaaaaaHHk..',
      '..kHaeaaaaeaHk..',
      '..kHaeayyaeaHk..',
      '..kHraayyaarHk..',
      '..kbHaaaaaaHbk..',
      '...kbaawwaabk...',
      '...kbbaaaabbk...',
      '....kkbbbbkk....',
      '.....kkkkkk.....',
      '......y..y......',
      '................',
    ],
  },
  // 방주콩: 노아의 방주 (창 6~8장)
  ark1: {
    pal: { k: '#3a2618', R: '#d8584a', w: '#fff4dc', a: '#d89a58', b: '#a86a38', e: '#24160c', r: '#f0a090', v: '#8cc8f0' },
    rows: [
      '................',
      '......kkkk......',
      '.....kRRRRk.....',
      '....kRRRRRRk....',
      '....kwwwwwwk....',
      '....kwkwwkwk....',
      '.kkkkkkkkkkkkkk.',
      '.kaaaaaaaaaaaak.',
      '.kaaeaaaaaaeaak.',
      '..kaeaaaaaaeak..',
      '..kraaabbaaark..',
      '...kbbbbbbbbk...',
      '....kkkkkkkk....',
      '..vv..vvvv..vv..',
      '................',
      '................',
    ],
  },
  // 별톨이: 아브라함에게 보여 주신 하늘의 별 (창 15:5)
  star1: {
    pal: { k: '#4a3410', a: '#ffd84a', w: '#fff8c8', b: '#e8a830', e: '#2a1e08', r: '#f89878' },
    rows: [
      '.......kk.......',
      '......kwak......',
      '......kaak......',
      '.....kaaaak.....',
      'kkkkkkaaaakkkkkk',
      '.kaaaaaaaaaaaak.',
      '..kaaeaaaaeaak..',
      '...kaeaaaaeak...',
      '...kraabbaark...',
      '...kaaaaaaaak...',
      '..kaaaaaaaaaak..',
      '..kaaabkkbaaak..',
      '.kaabk....kbaak.',
      '.kabk......kbak.',
      '.kkk........kkk.',
      '................',
    ],
  },
  // 무화과잎이: 무화과나무 잎 (창 3:7)
  fig1: {
    pal: { k: '#1e3418', L: '#4fa040', a: '#a8dc78', b: '#7a5030', e: '#14200e', r: '#f0a0a0' },
    rows: [
      '................',
      '.......kk.......',
      '..kk..kLLk..kk..',
      '.kLLk.kLLk.kLLk.',
      '.kLLLkkLLkkLLLk.',
      '..kLLLLLLLLLLk..',
      '.kkLLaaaaaaLLkk.',
      'kLLLaeaaaaeaLLLk',
      '.kLLaeaaaaeaLLk.',
      '..kLraaLLaarLk..',
      '...kLaaaaaaLk...',
      '....kLLLLLLk....',
      '.....kkLLkk.....',
      '.......kk.......',
      '.......bk.......',
      '.......kk.......',
    ],
  },
};

Object.assign(PETS, PETS2);
// half(왼쪽 8칸)로 그린 그림은 좌우를 뒤집어 붙여 16칸으로
for (const pet of Object.values(PETS)) {
  if (!pet.rows && pet.half) pet.rows = pet.half.map((h) => h + [...h].reverse().join(''));
}

export const PET_IDS = Object.keys(PETS);

// 뒷모습: 얼굴(눈·볼·부리)을 몸 색으로 덮기
function backView(rows) {
  return rows.map((r, y) => (y < 13 ? r.replace(/[ery]/g, 'a') : r));
}
// 옆모습: 오른쪽 눈과 볼을 지워 한쪽만 보이게
function sideView(rows) {
  return rows.map((r, y) => {
    if (y >= 13) return r;
    let s = r;
    for (const ch of ['e', 'r']) {
      const first = s.indexOf(ch), last = s.lastIndexOf(ch);
      if (first !== -1 && last !== first) s = s.slice(0, last) + 'a' + s.slice(last + 1);
    }
    return s;
  });
}

export function buildPetSheet(id) {
  const pet = PETS[id];
  checkRows(id, pet.rows, 16, 16);
  const views = [pet.rows, backView(pet.rows), sideView(pet.rows)];
  const { c, x } = makeCanvas(16 * 6, 16);
  views.forEach((rows, dir) => {
    drawRows(x, rows, pet.pal, dir * 32, 0);
    // 통통 튀는 프레임: 위쪽 절반을 1픽셀 내려 그림
    drawRows(x, [rows[0], ...rows.slice(0, 15)], pet.pal, dir * 32 + 16, 0);
  });
  return c;
}
