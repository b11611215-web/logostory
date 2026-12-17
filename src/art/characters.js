// 사람 캐릭터(주인공·NPC) 걷기 그림
// 글자 뜻: k 외곽선, h 머리카락, H 머리 밝은 부분, s 피부, e 눈, c 옷, C 옷 어두운 부분, p 바지, o 신발, r 머리핀
// 프레임 순서: 아래(0 서기,1 걷기A,2 걷기B), 위(3,4,5), 왼쪽(6,7,8). 오른쪽은 왼쪽을 뒤집어 씀.
import { makeCanvas, drawRows, checkRows } from './util.js';

const HEAD_TOP = [
  '................',
  '.....kkkkkk.....',
  '....khhhhhhk....',
  '...khhhhhhhhk...',
  '...khHHhhhhhk...',
];
const HEAD_DOWN = [
  ...HEAD_TOP,
  '...khhhhhhhhk...',
  '...khsshhsshk...',
  '...kssessessk...',
  '...kssssssssk...',
  '.....kssssk.....',
];
const HEAD_UP = [
  ...HEAD_TOP,
  '...khhhhhhhhk...',
  '...khhhhhhhhk...',
  '...khhhhhhhhk...',
  '...kshhhhhhsk...',
  '.....kssssk.....',
];
const HEAD_LEFT = [
  ...HEAD_TOP,
  '...khhhhhhhhk...',
  '...ksshhhhhhk...',
  '...ksesshhhhk...',
  '...kssssshhk....',
  '....kssssk......',
];
const BODY_FRONT = [
  '....kcccccck....',
  '...kcccccccck...',
  '...ksccccccsk...',
];
const BODY_SIDE = [
  '.....kcccck.....',
  '....kcccccck....',
  '....kcsccCck....',
];
const LEGS_FRONT = [
  ['....kppppppk....', '....kppkkppk....', '....koo..ook....'],
  ['....kppppppk....', '....kppkkook....', '....koo.........'],
  ['....kppppppk....', '....kookkppk....', '.........ook....'],
];
const LEGS_SIDE = [
  ['.....kppppk.....', '.....kppppk.....', '.....koook......'],
  ['....kppppppk....', '...kpk....kpk...', '...ok......ok...'],
  ['.....kppppk.....', '.....kppk.......', '.....kok........'],
];

function frameRows(dir, f, long, skirt, ribbon) {
  const head = dir === 0 ? HEAD_DOWN : dir === 1 ? HEAD_UP : HEAD_LEFT;
  const body = dir === 2 ? BODY_SIDE : BODY_FRONT;
  const legs = dir === 2 ? LEGS_SIDE[f] : LEGS_FRONT[f];
  let rows = [...head, ...body, ...legs];
  if (long) {
    rows = rows.map((r, y) => {
      if (y < 7 || y > 10) return r;
      const a = r.split('');
      if (dir === 2) { a[10] = 'h'; a[11] = 'h'; a[12] = 'k'; }
      else { a[2] = 'k'; a[3] = 'h'; a[12] = 'h'; a[13] = 'k'; }
      return a.join('');
    });
  }
  // 치마: 허리 아래 첫 줄을 옷 색으로 넓게
  if (skirt) {
    rows[13] = dir === 2 ? '....kCCCCCCk....' : '...kCCCCCCCCk...';
  }
  // 머리핀: 머리 위쪽 한쪽에 빨간 점 두 개 (옆모습은 뒤통수 쪽)
  if (ribbon) {
    const a = rows[2].split('');
    if (dir === 2) { a[9] = 'r'; a[10] = 'r'; } else { a[9] = 'r'; a[10] = 'r'; }
    rows[2] = a.join('');
  }
  return rows;
}

// 등장인물 생김새 (머리색·옷색 등)
export const LOOKS = {
  player: { h: '#3a2a22', H: '#5c4434', c: '#3d7ad6', C: '#2c5ca8', p: '#3a3f58', o: '#d94c3d' },
  // 여자 주인공: 같은 파란 옷에 긴 머리·치마·빨간 머리핀
  player_f: { h: '#4a2c1e', H: '#6e4632', c: '#3d7ad6', C: '#2c5ca8', p: '#3a3f58', o: '#d94c3d', r: '#e8485a', long: true, skirt: true, ribbon: true },
  pastor: { h: '#2a2a2a', H: '#4a4a4a', c: '#f4f4f4', C: '#c8d0dc', p: '#2e3440', o: '#3b2a20' },
  grandma: { h: '#c9c9c9', H: '#ececec', c: '#a05a8c', C: '#7a4068', p: '#5a4a6a', o: '#4a3a3a' },
  kid: { h: '#4a3020', H: '#6a4a30', c: '#f2c230', C: '#c89a1a', p: '#3060a0', o: '#f4f4f4' },
  worker: { h: '#f2c230', H: '#ffe070', c: '#f08a24', C: '#c86a14', p: '#3a4a6a', o: '#3a2a20' },
  yejun: { h: '#1e1e28', H: '#3a3a4a', c: '#3aa36a', C: '#2a7a4e', p: '#2a2a3a', o: '#f4f4f4' },
  jia: { h: '#5a3020', H: '#7a4a30', c: '#e86a8a', C: '#c04a6a', p: '#3a3f58', o: '#f4f4f4', long: true },
  student: { h: '#2a2a2a', H: '#4a4a4a', c: '#2c3e70', C: '#1e2c54', p: '#2c3e70', o: '#3a2a20' },
  // 4단계: 지역 리더 (모두 가상의 인물)
  hanbyeol: { h: '#4a2a1a', H: '#6a4030', c: '#5aa04a', C: '#3a7a34', p: '#5a4a3a', o: '#3a2a20', long: true },
  doyun: { h: '#2a2a2a', H: '#4a4a4a', c: '#f07a20', C: '#c05a10', p: '#2a4a7a', o: '#f4f4f4' },
  jung: { h: '#1e1e24', H: '#3a3a44', c: '#2a3450', C: '#1a2238', p: '#2a3450', o: '#1a1a1a' },
  sol: { h: '#6a4a2a', H: '#8a6a40', c: '#8aa050', C: '#6a7a38', p: '#7a5a3a', o: '#3a2a20', long: true },
  haram: { h: '#3a2a2a', H: '#5a4040', c: '#8a5ab0', C: '#6a3a90', p: '#3a3a4a', o: '#3a2a20', long: true },
  helper: { h: '#3a2a1a', H: '#5a4430', c: '#f0d030', C: '#c0a018', p: '#3a4a6a', o: '#f4f4f4' },
  guard: { h: '#1e1e1e', H: '#3a3a3a', c: '#3a5a8a', C: '#2a4068', p: '#2a2a3a', o: '#1a1a1a' },
};

export function buildCharacterSheet(lookId) {
  const look = LOOKS[lookId];
  const pal = { k: '#241a1a', e: '#241a1a', s: '#f4c9a0', ...look };
  delete pal.long; delete pal.skirt; delete pal.ribbon;
  const { c, x } = makeCanvas(16 * 9, 16);
  for (let dir = 0; dir < 3; dir++) {
    for (let f = 0; f < 3; f++) {
      const rows = frameRows(dir, f, look.long, look.skirt, look.ribbon);
      checkRows(`${lookId} ${dir}-${f}`, rows, 16, 16);
      drawRows(x, rows, pal, (dir * 3 + f) * 16, 0);
    }
  }
  return c;
}
