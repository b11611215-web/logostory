// 나무·가로등 같은 소품, 그리고 교회·아파트·상가 건물 그림
import { makeCanvas, painter } from './util.js';

// ---------- 소품 ----------
function tree() {
  const { c, x } = makeCanvas(16, 24);
  const p = painter(x, 0, 0, 16, 24);
  p(3, 21, 10, 2, 'rgba(0,0,0,0.18)');
  p(6, 15, 4, 7, '#7a4a2a'); p(6, 15, 1, 7, '#5a3420'); p(9, 15, 1, 7, '#9a6438');
  const cx = 7.5, cy = 8.5, rx = 7.6, ry = 8.6;
  const inside = (i, j) => ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1;
  for (let j = 0; j < 18; j++) {
    for (let i = 0; i < 16; i++) {
      if (!inside(i, j)) continue;
      const edge = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1);
      let col;
      if (edge) col = '#2a5a2a';
      else {
        const s = (j - cy) + (i - cx) * 0.45;
        col = s < -3.5 ? '#7cc85e' : s > 2.5 ? '#3a7d38' : '#52a246';
        if ((i * 7 + j * 13) % 11 === 0) col = '#3a7d38';
        if ((i * 5 + j * 3) % 17 === 0 && s < 0) col = '#94d872';
      }
      p(i, j, 1, 1, col);
    }
  }
  return c;
}

function lamp() {
  const { c, x } = makeCanvas(16, 32);
  const p = painter(x, 0, 0, 16, 32);
  p(4, 29, 8, 2, 'rgba(0,0,0,0.18)');
  p(7, 8, 2, 22, '#5a5f6a'); p(7, 8, 1, 22, '#7a808c');
  p(5, 27, 6, 3, '#4a4e58');
  p(5, 2, 6, 1, '#3a3e48'); p(4, 3, 8, 4, '#3a3e48');
  p(5, 6, 6, 2, '#ffe58a'); p(6, 7, 4, 1, '#fff6c8');
  return c;
}

function bench() {
  const { c, x } = makeCanvas(16, 16);
  const p = painter(x, 0, 0, 16, 16);
  p(1, 13, 14, 2, 'rgba(0,0,0,0.15)');
  p(2, 11, 2, 3, '#3a3a3a'); p(12, 11, 2, 3, '#3a3a3a');
  p(1, 3, 14, 2, '#8a5a32'); p(1, 6, 14, 2, '#a8703e'); p(1, 9, 14, 2, '#a8703e');
  p(1, 6, 14, 1, '#c48b55'); p(1, 9, 14, 1, '#c48b55');
  return c;
}

function sign() {
  const { c, x } = makeCanvas(16, 16);
  const p = painter(x, 0, 0, 16, 16);
  p(2, 14, 12, 1, 'rgba(0,0,0,0.15)');
  p(4, 9, 2, 6, '#6b4426'); p(10, 9, 2, 6, '#6b4426');
  p(1, 2, 14, 8, '#7d4f2a'); p(2, 3, 12, 6, '#c8925a');
  p(3, 4, 10, 1, '#7d4f2a'); p(3, 6, 7, 1, '#7d4f2a');
  return c;
}

// 카누 (물 위)
function canoe() {
  const { c, x } = makeCanvas(16, 16);
  const p = painter(x, 0, 0, 16, 16);
  p(1, 9, 14, 1, '#3d7cc2');
  p(2, 7, 12, 3, '#d8602e'); p(1, 7, 1, 2, '#d8602e'); p(14, 7, 1, 2, '#d8602e');
  p(3, 7, 10, 1, '#f08a50'); p(4, 8, 8, 1, '#7a3a1a');
  p(7, 3, 1, 6, '#6b4426'); p(5, 3, 5, 1, '#6b4426');
  return c;
}

// 파라솔 (물놀이섬 모래밭)
function parasol() {
  const { c, x } = makeCanvas(16, 24);
  const p = painter(x, 0, 0, 16, 24);
  p(4, 22, 8, 1, 'rgba(0,0,0,0.18)');
  p(7, 6, 2, 17, '#e8e8e8');
  p(1, 4, 14, 3, '#f05a5a'); p(3, 2, 10, 2, '#f05a5a'); p(5, 1, 6, 1, '#f05a5a');
  for (const xx of [3, 7, 11]) p(xx, 2, 2, 5, '#ffffff');
  return c;
}

// 소나무 (전통정원)
function pine() {
  const { c, x } = makeCanvas(16, 28);
  const p = painter(x, 0, 0, 16, 28);
  p(3, 26, 10, 2, 'rgba(0,0,0,0.18)');
  p(7, 12, 2, 15, '#7a4a2a'); p(6, 18, 1, 3, '#7a4a2a'); p(9, 15, 2, 1, '#7a4a2a');
  for (const [xx, yy, w] of [[3, 2, 8], [1, 6, 9], [7, 9, 8], [0, 13, 7], [8, 14, 7]]) {
    p(xx, yy, w, 3, '#2f6a3a'); p(xx + 1, yy, w - 2, 1, '#4a8a4a');
  }
  return c;
}

// 버스 정류장 표지
function bus() {
  const { c, x } = makeCanvas(16, 28);
  const p = painter(x, 0, 0, 16, 28);
  p(4, 26, 8, 2, 'rgba(0,0,0,0.18)');
  p(7, 8, 2, 19, '#5a5f6a');
  p(2, 1, 12, 9, '#2a6ad0'); p(3, 2, 10, 7, '#4a8af0');
  p(4, 4, 8, 3, '#ffffff'); p(5, 5, 1, 1, '#2a6ad0'); p(10, 5, 1, 1, '#2a6ad0');
  return c;
}

export function buildDecor() {
  return { tree: tree(), lamp: lamp(), bench: bench(), sign: sign(), canoe: canoe(), parasol: parasol(), pine: pine(), bus: bus() };
}

// ---------- 건물 ----------
// 건물 정보: 크기(타일), 문 위치(타일), 글씨 간판 위치
export const BUILDINGS = {
  church: { w: 7, h: 7, door: [1, 6], labels: [{ x: 76, y: 99, text: '세종산성교회', color: '#2c2c34' }] },
  apt: { w: 5, h: 8, door: [2, 7], labels: [{ x: 40, y: 11, text: '{num}', color: '#ffffff' }] },
  gov: { w: 14, h: 5, door: null, labels: [{ x: 112, y: 62, text: '정부세종청사', color: '#2c2c34' }] },
  greenhouse: { w: 9, h: 5, door: [4, 4], labels: [{ x: 72, y: 56, text: '사계절 온실', color: '#2c4a34' }] },
  library: { w: 11, h: 6, door: [5, 5], labels: [{ x: 88, y: 64, text: '국립세종도서관', color: '#2c2c34' }] },
  pavilion: { w: 4, h: 3, door: null },
  shop: {
    w: 10, h: 4, door: null,
    labels: [
      { x: 27, y: 30, text: '편의점', color: '#ffffff' },
      { x: 80, y: 30, text: '카페', color: '#ffffff' },
      { x: 133, y: 30, text: '학원', color: '#ffffff' },
    ],
  },
};

// 세종산성교회 외관: 밝은 회색 콘크리트, 바깥으로 펼쳐진 두 날개 벽(책을 펼친 모양),
// 가운데 높은 유리블록 창, 왼쪽 아래 유리 입구, 오른쪽 검은 틀 돌출 창
function church() {
  const W = 112, H = 112;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#4a4a52', CON = '#d6d6d0', CONL = '#e9e9e4', COND = '#bcbcb6', CONDD = '#9e9e98';
  const LOUV = '#34343a', LOUVL = '#70707a';
  const GL = '#7aa6c4', GLL = '#b4d6ea', GLD = '#46708e';

  // 뒤쪽 본당 지붕 (날개 사이로 살짝 보임)
  p(30, 14, 52, 22, OUT); p(31, 15, 50, 20, CONL); p(31, 33, 50, 2, COND);
  // 정면 몸체
  p(3, 40, 106, 72, OUT); p(4, 40, 104, 71, CON);
  for (let y = 48; y < 110; y += 8) p(4, y, 104, 1, COND);

  // 날개 벽 하나 그리기 (side: -1 왼쪽, 1 오른쪽). 바깥쪽이 높고 안쪽으로 낮아지는 곡선
  const wing = (side) => {
    for (let i = 0; i <= 46; i++) {
      const t = i / 46;                        // 0 = 바깥 끝, 1 = 안쪽
      const top = Math.round(3 + 25 * Math.pow(t, 1.6));
      const xx = side < 0 ? i : W - 1 - i;
      const shade = t < 0.25 ? CONL : t < 0.7 ? CON : COND;
      p(xx, top, 1, H - top, shade);
      p(xx, top, 1, 5, LOUV);                  // 위쪽 검은 루버
      if (i % 3 === 1) p(xx, top + 1, 1, 3, LOUVL);
      p(xx, top + 5, 1, 1, OUT);
    }
    // 바깥 모서리 선 + 안쪽 모서리 그림자
    const ox = side < 0 ? 0 : W - 1, ix = side < 0 ? 46 : W - 47;
    p(ox, 3, 1, H - 3, OUT);
    p(ix, 28, 1, H - 28, CONDD);
    // 작은 네모 창 격자
    const gx = side < 0 ? 8 : W - 8 - 28;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) {
      p(gx + k * 6, 44 + r * 6, 3, 3, OUT);
      p(gx + k * 6, 44 + r * 6, 1, 1, '#6a6a74');
    }
  };
  wing(-1); wing(1);

  // 가운데 높은 유리블록 창
  p(47, 24, 18, 70, OUT);
  for (let yy = 25; yy < 93; yy += 4) for (let xx = 48; xx < 64; xx += 4) {
    const k = ((xx + yy) / 4) % 3;
    p(xx, yy, 3, 3, k === 0 ? GLL : k === 1 ? GL : '#93bcd6');
  }
  // 하얀 십자가
  p(55, 30, 2, 18, '#ffffff'); p(51, 35, 10, 2, '#ffffff');

  // 오른쪽 검은 틀 돌출 창
  p(76, 64, 28, 22, '#2a2a30'); p(76, 86, 28, 2, CONDD);
  p(79, 67, 22, 16, GLD); p(79, 67, 22, 8, GL); p(80, 68, 6, 2, GLL);
  p(89, 67, 1, 16, '#2a2a30');

  // 왼쪽 아래 유리 입구 + 차양
  p(6, 84, 38, 4, OUT); p(7, 85, 36, 2, CONL);
  p(8, 88, 34, 24, OUT);
  p(9, 89, 32, 23, GL);
  for (const mx of [16, 32]) p(mx, 89, 1, 23, OUT);
  p(9, 89, 32, 5, GLL);
  p(17, 95, 15, 17, GLD); p(24, 95, 1, 17, OUT);       // 출입문 (가운데 두 짝)
  p(22, 102, 1, 4, '#e0e0e0'); p(26, 102, 1, 4, '#e0e0e0');

  // 이름 간판 + 바닥 띠
  p(39, 92, 73, 14, OUT); p(40, 93, 71, 12, '#f4f4ef');
  p(0, 110, W, 2, CONDD);
  return c;
}

function apartment(accent) {
  const W = 80, H = 128;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#3a3a44', WALL = '#eeeae2', WALLD = '#d8d2c6', WIN = '#7fb0d8', WIND = '#5a8ab8', RAIL = '#aeb7c2';
  p(0, 0, 80, 128, OUT);
  p(1, 1, 78, 126, WALL);
  p(1, 1, 78, 4, '#6c7384'); p(1, 5, 78, 1, '#5a6070');
  p(1, 6, 9, 98, accent); p(10, 6, 1, 98, WALLD);
  for (let y = 18; y < 100; y += 12) {
    for (const wx of [16, 34, 52]) {
      p(wx, y, 14, 7, WIND); p(wx, y, 14, 6, WIN);
      p(wx + 1, y + 1, 3, 1, '#cfe6f8');
      p(wx - 1, y + 7, 16, 2, RAIL);
    }
    p(11, y + 10, 68, 1, WALLD);
  }
  p(1, 104, 78, 23, '#cfc8bc'); p(1, 104, 78, 1, '#b0a898');
  p(26, 102, 28, 4, '#5a6070');
  p(31, 107, 18, 20, OUT);
  p(32, 108, 16, 19, '#6a9cc8'); p(39, 108, 2, 19, OUT);
  p(33, 109, 2, 6, '#a8d0f0'); p(42, 109, 2, 6, '#a8d0f0');
  return c;
}

function shop() {
  const W = 160, H = 64;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#3a3a44';
  p(0, 0, 160, 64, OUT);
  p(1, 1, 158, 62, '#e8dcc8');
  p(1, 1, 158, 4, '#6a6f7c');
  for (let wx = 6; wx < 150; wx += 16) { p(wx, 8, 12, 12, '#5a8ab8'); p(wx, 8, 12, 11, '#7fb0d8'); p(wx + 1, 9, 3, 1, '#cfe6f8'); }
  p(1, 23, 158, 15, OUT);
  p(2, 24, 50, 13, '#2f9a5a'); p(54, 24, 51, 13, '#b8763a'); p(107, 24, 51, 13, '#3a6ab8');
  for (let gx = 2; gx < 158; gx += 6) p(gx, 38, 3, 3, gx % 12 ? '#d85a5a' : '#f4f4f4');
  p(1, 41, 158, 22, '#cfc6b6');
  for (let gx = 3; gx < 156; gx += 17) { p(gx, 43, 15, 18, '#5a7a98'); p(gx + 1, 44, 13, 17, '#8fc0e0'); p(gx + 2, 45, 2, 6, '#cfe6f8'); }
  for (const dx of [16, 64, 128]) { p(dx, 44, 16, 20, OUT); p(dx + 1, 45, 14, 19, '#6a9cc8'); p(dx + 7, 45, 2, 19, OUT); }
  return c;
}

// 정부세종청사: 길게 이어진 낮은 건물, 지붕 위 옥상정원
function gov() {
  const W = 224, H = 80;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#3a3e48';
  p(0, 8, W, 72, OUT); p(1, 9, W - 2, 70, '#e4e6ea');
  // 옥상정원 (나무가 줄지어 있음)
  p(0, 2, W, 9, '#4a8a44'); p(0, 2, W, 2, '#6aae58');
  for (let tx = 4; tx < W; tx += 12) { p(tx, 0, 7, 6, '#3a7a3a'); p(tx + 1, 0, 4, 2, '#7cc85e'); }
  // 층마다 긴 창 띠
  for (const y of [18, 32, 46]) {
    p(1, y, W - 2, 8, '#5a7a98'); p(1, y, W - 2, 6, '#8fb8d8');
    for (let wx = 6; wx < W; wx += 14) p(wx, y, 1, 8, '#4a5a70');
    p(1, y + 8, W - 2, 2, '#c8ccd4');
  }
  // 1층 기둥과 입구, 이름판
  p(1, 58, W - 2, 21, '#d4d6dc');
  for (let px = 8; px < W; px += 24) p(px, 58, 4, 21, '#b4b8c2');
  p(70, 55, 84, 14, OUT); p(71, 56, 82, 12, '#f8f8f4');
  p(96, 70, 32, 10, OUT); p(97, 71, 30, 9, '#7aa6c4'); p(111, 71, 2, 9, OUT);
  return c;
}

// 사계절 온실: 유리 돔 두 개
function greenhouse() {
  const W = 144, H = 80;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const GL = '#cfe8f0', GLD = '#9cc4d4', FR = '#6a8a96';
  const dome = (cx, r, top) => {
    for (let yy = top; yy < 64; yy++) {
      const dy = (64 - yy) / (64 - top);
      const half = Math.round(r * Math.sqrt(Math.max(0, 1 - dy * dy * 0.85)));
      p(cx - half, yy, half * 2, 1, (yy - top) % 8 === 0 ? FR : yy < top + 10 ? '#e8f6fa' : GL);
      p(cx - half, yy, 1, 1, FR); p(cx + half - 1, yy, 1, 1, FR);
    }
    for (let k = -r + 8; k < r; k += 10) p(cx + k, top + 6, 1, 64 - top - 6, GLD);
  };
  dome(44, 42, 4); dome(108, 34, 16);
  // 안에 보이는 나무들
  for (const [tx, ty] of [[22, 40], [40, 34], [58, 42], [96, 44], [116, 40]]) { p(tx, ty, 10, 10, '#5aa050'); p(tx + 2, ty + 1, 4, 3, '#8cd070'); }
  p(0, 62, W, 18, '#3a4a44'); p(1, 63, W - 2, 16, '#e8ece4');
  p(30, 50, 84, 14, '#3a4a44'); p(31, 51, 82, 12, '#f4f8ec');
  p(62, 66, 20, 14, '#3a4a44'); p(63, 67, 18, 13, '#9ac8d8'); p(72, 67, 1, 13, '#3a4a44');
  return c;
}

// 국립세종도서관: 책을 펼친 듯 가운데가 낮고 양옆이 휘어 올라간 하얀 지붕
function library() {
  const W = 176, H = 96;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#3a3e48';
  for (let i = 0; i < W; i++) {
    const t = Math.abs(i - W / 2) / (W / 2);          // 0 가운데 → 1 양끝
    const top = Math.round(26 - 22 * t * t);
    p(i, top, 1, 6, i % 2 ? '#f4f4f0' : '#e6e6e0');      // 하얀 지붕 (책장)
    p(i, top, 1, 1, OUT);
    p(i, top + 6, 1, 60 - top, '#8fb8d8');               // 유리벽
    if (i % 11 === 0) p(i, top + 6, 1, 60 - top, '#5a7a98');
  }
  p(W / 2 - 1, 22, 2, 44, OUT);                          // 책 가운데 접힌 곳
  for (let yy = 34; yy < 66; yy += 9) p(0, yy, W, 1, '#6a90b0');
  p(0, 66, W, 30, OUT); p(1, 67, W - 2, 28, '#e8e6e0');
  p(48, 57, 80, 14, OUT); p(49, 58, 78, 12, '#fbfaf6');
  p(76, 74, 24, 22, OUT); p(77, 75, 22, 21, '#7aa6c4'); p(87, 75, 2, 21, OUT);
  return c;
}

// 전통정원 정자
function pavilion() {
  const W = 64, H = 48;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  p(4, 44, 56, 3, 'rgba(0,0,0,0.2)');
  p(6, 34, 52, 10, '#8a5a32'); p(6, 34, 52, 2, '#b07a48');                // 마루
  for (const px of [9, 29, 33, 53]) p(px, 16, 3, 18, '#a8382a');           // 붉은 기둥
  p(0, 12, 64, 6, '#3a3e48'); p(2, 6, 60, 6, '#4a5060'); p(10, 2, 44, 5, '#4a5060');
  p(0, 10, 4, 3, '#3a3e48'); p(60, 10, 4, 3, '#3a3e48');                  // 처마 끝이 살짝 올라감
  p(0, 8, 2, 2, '#3a3e48'); p(62, 8, 2, 2, '#3a3e48');
  for (let i = 4; i < 60; i += 4) p(i, 16, 2, 2, '#5aa070');               // 단청 무늬
  return c;
}

export function buildBuildings() {
  return {
    gov: gov(), greenhouse: greenhouse(), library: library(), pavilion: pavilion(),
    church: church(),
    apt_orange: apartment('#e8a04a'),
    apt_blue: apartment('#5aa0c8'),
    apt_green: apartment('#7ab862'),
    shop: shop(),
  };
}
