// 나무·가로등 같은 소품, 그리고 교회·아파트·상가 건물 그림
import { makeCanvas, painter } from './util.js';

// ---------- 소품 ----------
// 둥근 활엽수: 한 칸에 서 있지만 그림은 위로 크게 솟아서, 뒤로 지나가면 몸이 가려짐
function tree() {
  const W = 24, H = 30;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  // 바닥 그림자 (빛이 왼쪽 위에서 오므로 오른쪽 아래로)
  for (let j = 0; j < 4; j++) { const hw = [6, 9, 9, 6][j]; p(13 - hw + 2, 25 + j, hw * 2, 1, 'rgba(0,0,0,0.22)'); }
  p(10, 18, 4, 9, '#7a4a2a'); p(10, 18, 1, 9, '#5a3420'); p(13, 18, 1, 9, '#9a6438');
  p(9, 26, 6, 1, '#5a3420');
  const cx = 11.5, cy = 10.5;
  const rad = (i, j) => {                       // 울퉁불퉁한 잎 덩어리 가장자리
    const a = Math.atan2(j - cy, i - cx);
    return 10.6 + 0.9 * Math.sin(a * 5) + 0.5 * Math.cos(a * 3);
  };
  const inside = (i, j) => Math.hypot(i - cx, (j - cy) * 1.12) <= rad(i, j);
  for (let j = 0; j < 22; j++) {
    for (let i = 0; i < W; i++) {
      if (!inside(i, j)) continue;
      const edge = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1);
      let col;
      if (edge) col = '#1e4a26';
      else {
        const s = (j - cy) * 0.9 + (i - cx) * 0.55;          // 오른쪽 아래로 갈수록 어두움
        col = s < -5 ? '#9ad876' : s < -1.5 ? '#6cbc55' : s < 3 ? '#4c9a42' : s < 6 ? '#3a8038' : '#2c6630';
        // 잎 덩어리 경계(작은 호)
        const k = (i * 3 + j * 5) % 13;
        if (k === 0 && s > -4) col = '#2c6630';
        if (k === 7 && s < 1) col = '#9ad876';
      }
      p(i, j, 1, 1, col);
    }
  }
  return c;
}

// 사람·로고스 발밑 그림자
function shadow() {
  const { c, x } = makeCanvas(14, 5);
  const p = painter(x, 0, 0, 14, 5);
  const a = 'rgba(0,0,0,0.3)';
  p(4, 0, 6, 1, a); p(1, 1, 12, 3, a); p(4, 4, 6, 1, a);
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


// 쓰러진 나무 (말씀 장애물)
function log() {
  const { c, x } = makeCanvas(16, 20);
  const p = painter(x, 0, 0, 16, 20);
  p(1, 17, 15, 2, 'rgba(0,0,0,0.22)');
  p(0, 9, 16, 8, '#5a3420'); p(0, 10, 16, 6, '#8a5a32'); p(0, 10, 16, 2, '#a8703e');
  for (const xx of [3, 8, 12]) p(xx, 12, 2, 1, '#6a4226');
  p(11, 8, 5, 10, '#5a3420'); p(12, 9, 3, 8, '#d8b07a'); p(13, 11, 1, 4, '#b88c55');   // 잘린 단면(나이테)
  p(1, 3, 8, 7, '#2c6630'); p(2, 2, 6, 6, '#4c9a42'); p(3, 3, 3, 2, '#9ad876');      // 남은 잎
  p(0, 6, 3, 4, '#3a8038');
  return c;
}

// 큰 바위 (말씀 장애물)
function rock() {
  const { c, x } = makeCanvas(16, 18);
  const p = painter(x, 0, 0, 16, 18);
  p(2, 15, 14, 2, 'rgba(0,0,0,0.22)');
  p(2, 3, 12, 13, '#5a5a64'); p(1, 5, 14, 10, '#5a5a64');
  p(3, 4, 10, 11, '#9a9aa6'); p(2, 6, 12, 8, '#9a9aa6');
  p(3, 4, 5, 3, '#c4c4ce'); p(4, 5, 2, 1, '#e4e4ec');
  p(9, 9, 5, 5, '#7a7a86'); p(6, 12, 3, 1, '#7a7a86');
  return c;
}

// 선물 상자
function gift() {
  const { c, x } = makeCanvas(14, 14);
  const p = painter(x, 0, 0, 14, 14);
  p(1, 12, 13, 2, 'rgba(0,0,0,0.2)');
  p(1, 4, 12, 9, '#7a2a2a'); p(2, 5, 10, 7, '#d84848'); p(2, 5, 10, 2, '#f07070');
  p(6, 4, 2, 9, '#f2d040'); p(1, 7, 12, 2, '#f2d040');
  p(3, 1, 3, 3, '#f2d040'); p(8, 1, 3, 3, '#f2d040'); p(6, 3, 2, 2, '#c8a020');
  return c;
}

// 말씀 문: 나무 문에 자물쇠 대신 펼친 성경
function gate() {
  const { c, x } = makeCanvas(16, 24);
  const p = painter(x, 0, 0, 16, 24);
  p(0, 21, 16, 3, 'rgba(0,0,0,0.22)');
  p(0, 2, 16, 20, '#3a2414'); p(1, 3, 14, 18, '#9a6a3e');
  for (const xx of [4, 8, 12]) p(xx, 3, 1, 18, '#7a5030');
  p(1, 3, 14, 1, '#c8945a');
  p(1, 7, 14, 2, '#5a3820'); p(1, 15, 14, 2, '#5a3820');
  // 가운데 성경
  p(4, 9, 8, 6, '#3a2414'); p(5, 10, 3, 4, '#f4ecd8'); p(8, 10, 3, 4, '#f4ecd8'); p(7, 10, 2, 4, '#c8a020');
  p(7, 0, 2, 3, '#f2d040');
  return c;
}

// 동물 한 쌍 전시 (양 두 마리)
function animals() {
  const { c, x } = makeCanvas(16, 16);
  const p = painter(x, 0, 0, 16, 16);
  const sheep = (ox, oy) => {
    p(ox, oy + 7, 7, 1, 'rgba(0,0,0,0.2)');
    p(ox, oy + 1, 7, 5, '#5a5a5a'); p(ox + 1, oy, 5, 6, '#5a5a5a');
    p(ox + 1, oy + 1, 5, 4, '#f4f4ee'); p(ox + 2, oy + 1, 2, 1, '#ffffff');
    p(ox + 5, oy + 2, 3, 3, '#3a3a3a'); p(ox + 6, oy + 3, 1, 1, '#ffffff');
    p(ox + 1, oy + 6, 1, 1, '#3a3a3a'); p(ox + 4, oy + 6, 1, 1, '#3a3a3a');
  };
  sheep(0, 2); sheep(7, 7);
  return c;
}

// 비둘기 조각상 (올리브 잎을 문 비둘기, 받침대 위)
function dove() {
  const { c, x } = makeCanvas(16, 24);
  const p = painter(x, 0, 0, 16, 24);
  p(1, 21, 15, 3, 'rgba(0,0,0,0.22)');
  p(3, 14, 10, 8, '#3a2414'); p(4, 14, 8, 7, '#c8945a'); p(4, 14, 8, 1, '#e0b878');
  p(3, 6, 10, 6, '#5a5a6a'); p(4, 5, 7, 7, '#f4f4f8'); p(10, 4, 3, 3, '#f4f4f8');
  p(5, 7, 4, 2, '#d8d8e4'); p(11, 5, 1, 1, '#2a2a30'); p(13, 5, 2, 1, '#f0a040');
  p(14, 6, 2, 1, '#4c9a42'); p(15, 7, 1, 1, '#4c9a42');
  return c;
}

// 광야 천막
function tent() {
  const { c, x } = makeCanvas(16, 20);
  const p = painter(x, 0, 0, 16, 20);
  p(0, 17, 16, 3, 'rgba(0,0,0,0.2)');
  for (let i = 0; i < 12; i++) { const w = 2 + i; p(8 - Math.ceil(w / 2), 5 + i, w, 1, i % 4 === 0 ? '#8a5a32' : '#c8945a'); }
  p(7, 4, 2, 2, '#5a3420');
  p(6, 11, 4, 6, '#3a2414'); p(7, 12, 2, 5, '#5a3820');
  p(1, 16, 14, 1, '#8a5a32');
  return c;
}

export function buildDecor() {
  return { tree: tree(), shadow: shadow(), lamp: lamp(), bench: bench(), sign: sign(), canoe: canoe(), parasol: parasol(), pine: pine(), bus: bus(), log: log(), rock: rock(), gift: gift(), gate: gate(), animals: animals(), dove: dove(), tent: tent() };
}

// ---------- 건물 ----------
// 건물 정보: 크기(타일), 문 위치(타일), 글씨 간판 위치
export const BUILDINGS = {
  church: { w: 7, h: 7, door: [1, 6], doorRect: [17, 95, 15, 17], doorStyle: 'swing', labels: [{ x: 76, y: 99, text: '세종산성교회', color: '#2c2c34' }] },
  // rise: 땅 위 칸보다 그림이 위로 더 솟은 높이(픽셀). 지붕이 보여서 입체감이 생김
  // doorRect: 그림 속 문짝 자리 [x, y, 너비, 높이] (픽셀). 드나들 때 이 부분이 양쪽으로 열림
  // doorStyle: 'swing'이면 안쪽으로 젖혀 여는 여닫이문 (없으면 양옆으로 열리는 자동문)
  // roof: 그림 맨 위에서 몇 줄이 "위에서 본 지붕"인지 (3D에서 지붕 판으로 눕힘. 없으면 앞모습 윤곽으로 지붕을 만듦)
  apt: { w: 5, h: 8, rise: 20, roof: 21, door: [2, 7], doorRect: [32, 128, 16, 19], labels: [{ x: 40, y: 29, text: '{num}', color: '#ffffff' }] },
  gov: { w: 14, h: 5, door: null, doorRect: [97, 71, 30, 9], labels: [{ x: 112, y: 62, text: '정부세종청사', color: '#2c2c34' }] },
  greenhouse: { w: 9, h: 5, door: [4, 4], doorRect: [63, 67, 18, 13], labels: [{ x: 72, y: 56, text: '사계절 온실', color: '#2c4a34' }] },
  library: { w: 11, h: 6, door: [5, 5], doorRect: [77, 75, 22, 21], labels: [{ x: 88, y: 64, text: '국립세종도서관', color: '#2c2c34' }] },
  pavilion: { w: 4, h: 3, door: null },
  // 호수 무대섬 위의 방주 전시관 (첫 리더 건물)
  // 금강변 카누 체험관 (리더 도윤)
  canoe: { w: 8, h: 3, rise: 16, door: [3, 2], doorRect: [49, 45, 14, 19], labels: [{ x: 64, y: 32, text: '금강 카누 체험관', color: '#ffffff' }] },
  ark: { w: 6, h: 4, rise: 18, door: [2, 3], doorRect: [34, 59, 12, 23], labels: [{ x: 48, y: 46, text: '방주 전시관', color: '#fff4d8' }] },
  shop: {
    w: 10, h: 4, rise: 14, roof: 14, door: null,
    labels: [
      { x: 27, y: 44, text: '편의점', color: '#ffffff' },
      { x: 80, y: 44, text: '카페', color: '#ffffff' },
      { x: 133, y: 44, text: '학원', color: '#ffffff' },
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

// 아파트: 위에서 비스듬히 내려다본 모습 (옥상이 보이고, 오른쪽은 그늘)
function apartment(accent) {
  const RISE = 20, W = 80, H = 128 + RISE;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#3a3a44', WALL = '#eeeae2', WALLD = '#d8d2c6', WALLS = '#c9c2b4';
  const WIN = '#7fb0d8', WIND = '#5a8ab8', RAIL = '#aeb7c2';
  // 옥상 (위에서 보이는 면)
  p(0, 2, W, RISE, OUT);
  p(1, 3, W - 2, RISE - 2, '#b4b8c0');
  p(1, 3, W - 2, 2, '#d2d5db');                              // 난간 윗면 (밝음)
  p(4, 6, W - 8, RISE - 8, '#9ea3ad');                       // 옥상 바닥
  for (let gx = 8; gx < W - 6; gx += 8) p(gx, 6, 1, RISE - 8, '#949aa4');
  // 옥탑 (계단실)과 물탱크
  p(12, 0, 22, 14, OUT); p(13, 1, 20, 5, '#c8ccd4'); p(13, 6, 20, 7, '#e4e0d8'); p(30, 6, 3, 7, WALLS);
  p(20, 8, 6, 5, '#6a7080');
  p(50, 6, 16, 9, OUT); p(51, 7, 14, 3, '#7aa0c8'); p(51, 10, 14, 4, '#5a80a8');
  p(1, RISE, W - 2, 2, '#8c919c');                           // 옥상 끝 그늘
  // 정면
  p(0, RISE, W, 128, OUT);
  p(1, RISE + 1, W - 2, 126, WALL);
  p(1, RISE + 1, 9, 98, accent); p(10, RISE + 1, 1, 98, WALLD);
  p(66, RISE + 1, 13, 103, WALLD); p(72, RISE + 1, 7, 103, WALLS);  // 오른쪽 모서리 그늘
  // 동 번호판
  p(25, RISE + 3, 30, 12, OUT); p(26, RISE + 4, 28, 10, '#4a5468');
  for (let y = RISE + 18; y < RISE + 100; y += 12) {
    for (const wx of [16, 34, 52]) {
      p(wx, y, 14, 7, WIND); p(wx, y, 14, 6, WIN);
      p(wx + 1, y + 1, 3, 1, '#cfe6f8'); p(wx + 9, y + 3, 4, 1, '#a8cde8');
      p(wx - 1, y + 7, 16, 2, RAIL); p(wx - 1, y + 9, 16, 1, '#bdb6a8');   // 발코니 + 그 아래 그늘
    }
    p(11, y + 10, 55, 1, WALLD);
  }
  // 1층 필로티 + 입구
  p(1, RISE + 104, W - 2, 23, '#cfc8bc'); p(1, RISE + 104, W - 2, 2, '#a89f90');
  p(66, RISE + 104, 13, 23, '#bdb5a8');
  p(26, RISE + 102, 28, 4, '#5a6070'); p(26, RISE + 106, 28, 1, '#8a8478');
  p(31, RISE + 107, 18, 20, OUT);
  p(32, RISE + 108, 16, 19, '#6a9cc8'); p(39, RISE + 108, 2, 19, OUT);
  p(33, RISE + 109, 2, 6, '#a8d0f0'); p(42, RISE + 109, 2, 6, '#a8d0f0');
  return c;
}

// 상가: 지붕 위 실외기, 차양 아래 그늘
function shop() {
  const RISE = 14, W = 160, H = 64 + RISE;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#3a3a44';
  // 지붕
  p(0, 0, W, RISE + 1, OUT);
  p(1, 1, W - 2, RISE - 1, '#a2a6b0'); p(1, 1, W - 2, 2, '#c4c8d0');
  for (const ax of [14, 62, 118]) { p(ax, 4, 14, 8, OUT); p(ax + 1, 5, 12, 3, '#e0e2e6'); p(ax + 1, 8, 12, 3, '#c0c4cc'); p(ax + 4, 6, 6, 4, '#8a909c'); }
  p(1, RISE - 1, W - 2, 2, '#878c98');
  const Y = RISE;
  p(0, Y, 160, 64, OUT);
  p(1, Y + 1, 158, 62, '#e8dcc8');
  p(146, Y + 1, 13, 62, '#d6c8b0');
  for (let wx = 6; wx < 150; wx += 16) { p(wx, Y + 8, 12, 12, '#5a8ab8'); p(wx, Y + 8, 12, 11, '#7fb0d8'); p(wx + 1, Y + 9, 3, 1, '#cfe6f8'); }
  p(1, Y + 23, 158, 15, OUT);
  p(2, Y + 24, 50, 13, '#2f9a5a'); p(54, Y + 24, 51, 13, '#b8763a'); p(107, Y + 24, 51, 13, '#3a6ab8');
  for (let gx = 2; gx < 158; gx += 6) p(gx, Y + 38, 3, 3, gx % 12 ? '#d85a5a' : '#f4f4f4');
  p(1, Y + 41, 158, 22, '#cfc6b6');
  p(1, Y + 41, 158, 4, '#a89e8e');                           // 차양 그늘
  for (let gx = 3; gx < 156; gx += 17) { p(gx, Y + 45, 15, 16, '#5a7a98'); p(gx + 1, Y + 46, 13, 15, '#8fc0e0'); p(gx + 2, Y + 47, 2, 6, '#cfe6f8'); }
  for (const dx of [16, 64, 128]) { p(dx, Y + 45, 16, 19, OUT); p(dx + 1, Y + 46, 14, 18, '#6a9cc8'); p(dx + 7, Y + 46, 2, 18, OUT); }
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

// 방주 전시관: 커다란 나무 배 위에 지붕 덮인 집, 옆구리에 둥근 창
function ark() {
  const W = 96, H = 82;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const L = '#3a2414';
  // 지붕 (위층 집)
  for (let i = 0; i < 14; i++) p(14 + i, 14 - i, W - 28 - i * 2, 1, i === 13 ? L : i % 3 === 0 ? '#7a3a2a' : '#a84a34');
  p(12, 14, W - 24, 2, L);
  p(20, 16, W - 40, 20, L); p(21, 16, W - 42, 19, '#c8945a');
  for (let xx = 24; xx < W - 22; xx += 8) p(xx, 16, 1, 19, '#a87444');
  for (const wx of [28, 44, 60]) { p(wx, 21, 8, 7, L); p(wx + 1, 22, 6, 5, '#ffe8a0'); p(wx + 4, 22, 1, 5, L); }
  // 배 몸통 (아래로 갈수록 좁아짐)
  for (let yy = 36; yy < H; yy++) {
    const t = (yy - 36) / (H - 36), inset = Math.round(t * t * 10);
    p(inset, yy, W - inset * 2, 1, L);
    p(inset + 1, yy, W - inset * 2 - 2, 1, (yy - 36) % 6 === 0 ? '#6a4226' : yy < 40 ? '#b8844e' : '#9a6a3e');
  }
  p(0, 36, W, 2, L); p(0, 38, W, 1, '#d4a468');
  // 이름판
  p(22, 40, 52, 12, L); p(23, 41, 50, 10, '#5a3820');
  // 둥근 창들
  for (const wx of [8, 82]) { p(wx - 1, 42, 8, 7, L); p(wx, 43, 6, 5, '#8ccaf0'); p(wx + 1, 43, 2, 1, '#e8f6ff'); }
  // 문 (아래 가운데) + 물에 비친 그림자
  p(33, 58, 14, 24, L); p(34, 59, 12, 23, '#6a4226'); p(39, 59, 2, 23, L); p(36, 70, 2, 2, '#f2d040'); p(42, 70, 2, 2, '#f2d040');
  return c;
}

// 금강 카누 체험관: 물결 모양 파란 지붕, 유리 정면, 벽에 걸린 카누
function canoeHall() {
  const W = 128, H = 64;
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const OUT = '#2a3a4a';
  for (let i = 0; i < W; i++) {
    const top = Math.round(8 + 4 * Math.sin(i / 10));
    p(i, top, 1, 1, OUT); p(i, top + 1, 1, 10 - (top - 8), i % 2 ? '#3a7ac0' : '#4a8ad0');
    p(i, top + 1, 1, 1, '#8ac4f0');
  }
  p(0, 20, W, 44, OUT); p(1, 20, W - 2, 43, '#e8ecee');
  p(1, 20, W - 2, 2, '#c4ccd2');
  p(8, 26, 112, 10, OUT); p(9, 27, 110, 8, '#2a5a8a');      // 이름판
  // 유리 정면
  p(8, 40, 112, 22, OUT); p(9, 41, 110, 21, '#8fc4e0');
  for (let gx = 9; gx < 120; gx += 14) p(gx, 41, 1, 21, '#5a8aa8');
  p(10, 42, 30, 3, '#d4ecf8');
  // 벽에 건 빨간 카누
  p(88, 46, 26, 4, '#a83228'); p(90, 45, 22, 1, '#e85a48'); p(86, 47, 2, 2, '#a83228'); p(114, 47, 2, 2, '#a83228');
  // 문 (문 칸 = 가로 3번째 칸: 48~64)
  p(48, 44, 16, 20, OUT); p(49, 45, 14, 19, '#5a8aa8'); p(55, 45, 2, 19, OUT);
  return c;
}

export function buildBuildings() {
  return {
    canoe: canoeHall(),
    ark: ark(),
    gov: gov(), greenhouse: greenhouse(), library: library(), pavilion: pavilion(),
    church: church(),
    apt_orange: apartment('#e8a04a'),
    apt_blue: apartment('#5aa0c8'),
    apt_green: apartment('#7ab862'),
    shop: shop(),
  };
}
