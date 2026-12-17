// 3D 화면용 땅 높이 계산 (2D 게임 규칙에는 쓰지 않음)
// 맵 글자만 보고 정함:
//   절벽(^)·계단(/)이 세로로 이어진 줄 → 위쪽 땅이 그 줄 수만큼 높음 (한 줄에 LEVEL)
//   턱(_) → 위쪽 땅이 조금(LEDGE) 높음
//   물(~) → 조금 낮음, 생울타리(h)·화단(f) → 조금 솟음
// 같은 땅덩어리(이어진 걸을 수 있는 칸)는 같은 높이. 여러 절벽이 서로 안 맞으면 고르게 맞춤.
import { LEGEND } from './legend.js';

export const LEVEL = 16;   // 절벽 한 줄의 높이
const LEDGE = 8;           // 턱 높이
const WATER = 4;           // 물이 낮은 만큼
const RAISE = { h: 7, f: 4 };   // 솟은 칸
const RUN = { '^': LEVEL, '/': LEVEL, '_': LEDGE };
const isWater = (c) => c === '~' || c === 'K';
const WALLS = 'WwH+lOVIsv';   // 실내 벽 글자 (벽, 창, 십자가 벽, 조명 벽, 화면, 이끼 벽, 배 벽·창, 무지개, 유리)
const WALL_MIN = 40;           // 실내 벽 최소 높이 (위쪽 벽 줄이 한 줄뿐이어도 방처럼 보이게)
const SILL = 8;                // 아래쪽 벽(카메라 쪽) 높이: 낮게 해서 방 안을 가리지 않음

export function computeHeights(ground) {
  const H = ground.length, W = ground[0].length;
  const ch = (x, y) => ground[y][x];
  const walk = (x, y) => !(LEGEND[ch(x, y)] || LEGEND['.']).solid;
  const idx = (x, y) => y * W + x;

  // 1) 비탈 칸: 절벽·계단·턱, 그리고 같은 줄에서 그 옆에 붙은 막힌 칸(나무 등)도 같이 비탈로
  const run = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (RUN[ch(x, y)]) run[idx(x, y)] = 1;
  const canJoin = (x, y) => !walk(x, y) && !isWater(ch(x, y)) && !RUN[ch(x, y)] && !'()'.includes(ch(x, y));
  for (let y = 0; y < H; y++) {
    for (let x = 1; x < W; x++) if (!run[idx(x, y)] && run[idx(x - 1, y)] && canJoin(x, y)) run[idx(x, y)] = 2;
    for (let x = W - 2; x >= 0; x--) if (!run[idx(x, y)] && run[idx(x + 1, y)] && canJoin(x, y)) run[idx(x, y)] = 2;
  }

  // 2) 땅덩어리 나누기 (걸을 수 있고 비탈이 아닌 칸끼리 이어진 것)
  const reg = new Int32Array(W * H).fill(-1);
  const size = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (reg[idx(x, y)] >= 0 || run[idx(x, y)] || !walk(x, y)) continue;
    const id = size.length; let n = 0;
    const q = [[x, y]]; reg[idx(x, y)] = id;
    while (q.length) {
      const [cx, cy] = q.pop(); n++;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const k = idx(nx, ny);
        if (reg[k] >= 0 || run[k] || !walk(nx, ny)) continue;
        reg[k] = id; q.push([nx, ny]);
      }
    }
    size.push(n);
  }

  // 3) 세로 비탈 줄마다 "위 땅 = 아래 땅 + 높이" 조건 모으기
  const runs = [];   // {x, y0, y1}
  const pair = new Map();   // "a,b" → {a, b, diff 합, 개수}
  for (let x = 0; x < W; x++) {
    let y = 0;
    while (y < H) {
      if (!run[idx(x, y)]) { y++; continue; }
      const y0 = y; let diff = 0, real = false;
      while (y < H && run[idx(x, y)]) { const d = RUN[ch(x, y)]; if (d) { diff += d; real = true; } y++; }
      const y1 = y - 1;
      runs.push({ x, y0, y1 });
      if (!real || y0 === 0 || y1 === H - 1) continue;
      const a = reg[idx(x, y0 - 1)], b = reg[idx(x, y1 + 1)];
      if (a < 0 || b < 0 || a === b) continue;
      const k = a + ',' + b;
      const p = pair.get(k) || { a, b, sum: 0, n: 0 };
      p.sum += diff; p.n++; pair.set(k, p);
    }
  }

  // 4) 땅덩어리 높이 정하기: 먼저 이어 가며 대충 정하고, 서로 안 맞는 것은 여러 번 고르게 맞춤
  const R = size.length, h = new Float64Array(R), known = new Uint8Array(R);
  const edges = [...pair.values()].map((p) => ({ a: p.a, b: p.b, d: p.sum / p.n, w: p.n }));
  const adj = Array.from({ length: R }, () => []);
  for (const e of edges) { adj[e.a].push([e.b, e.d, e.w]); adj[e.b].push([e.a, -e.d, e.w]); }
  const order = [...Array(R).keys()].sort((i, j) => size[j] - size[i]);
  for (const r0 of order) {
    if (known[r0]) continue;
    known[r0] = 1; h[r0] = 0;
    const q = [r0];
    while (q.length) {
      const r = q.shift();
      for (const [o, d] of adj[r]) if (!known[o]) { known[o] = 1; h[o] = h[r] - d; q.push(o); }
    }
  }
  for (let it = 0; it < 200; it++) {
    for (let r = 0; r < R; r++) {
      if (!adj[r].length) continue;
      let s = 0, ws = 0;
      for (const [o, d, w] of adj[r]) { s += (h[o] + d) * w; ws += w; }
      h[r] = s / ws;
    }
  }
  // 가장 낮은 곳이 0이 되게 (이어진 덩어리마다)
  let min = Infinity;
  for (let r = 0; r < R; r++) if (adj[r].length) min = Math.min(min, h[r]);
  if (min !== Infinity) for (let r = 0; r < R; r++) if (adj[r].length) h[r] -= min;

  // 5) 칸마다 높이: 땅덩어리 칸 → 그 높이, 나머지 막힌 칸 → 가장 가까운 땅 높이
  const L = new Float64Array(W * H).fill(NaN);
  const q = [];
  for (let k = 0; k < W * H; k++) if (reg[k] >= 0) { L[k] = h[reg[k]]; q.push(k); }
  for (let i = 0; i < q.length; i++) {
    const k = q[i], x = k % W, y = (k / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = idx(nx, ny);
      if (!Number.isNaN(L[n]) || run[n]) continue;
      L[n] = L[k]; q.push(n);
    }
  }
  for (let k = 0; k < W * H; k++) if (Number.isNaN(L[k])) L[k] = 0;
  // 단(platform) 옆벽: '('는 오른쪽, ')'는 왼쪽 땅 높이
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (ch(x, y) === '(' && x + 1 < W) L[idx(x, y)] = L[idx(x + 1, y)];
    if (ch(x, y) === ')' && x > 0) L[idx(x, y)] = L[idx(x - 1, y)];
  }

  // 6) 칸의 위쪽 모서리(hN)·아래쪽 모서리(hS) 높이
  const hN = new Float32Array(W * H), hS = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = idx(x, y), c = ch(x, y);
    let v = L[k];
    if (isWater(c)) v -= WATER;
    if (RAISE[c]) v += RAISE[c];
    hN[k] = hS[k] = v;
  }
  for (const { x, y0, y1 } of runs) {
    const top = y0 > 0 ? L[idx(x, y0 - 1)] : (y1 < H - 1 ? L[idx(x, y1 + 1)] : 0);
    const bot = y1 < H - 1 ? L[idx(x, y1 + 1)] : top;
    const n = y1 - y0 + 1;
    for (let y = y0; y <= y1; y++) {
      hN[idx(x, y)] = top + (bot - top) * ((y - y0) / n);
      hS[idx(x, y)] = top + (bot - top) * ((y - y0 + 1) / n);
    }
  }

  // 7) 실내: 바깥 테두리가 거의 다 벽이면 방으로 봄
  //    위쪽 벽 줄(band) → 3D에서 세운 벽(view3d가 따로 그림), 양옆 벽 → 벽 높이, 아래 벽 → 낮은 턱
  //    role: 1 위쪽 벽, 2 옆 벽, 3 아래 벽
  const isWall = (c) => WALLS.includes(c);
  let per = 0, perW = 0;
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { per++; if (isWall(ch(x, y))) perW++; }
  for (let y = 1; y < H - 1; y++) for (const x of [0, W - 1]) { per++; if (isWall(ch(x, y))) perW++; }
  const interior = perW / per > 0.8;
  const role = new Uint8Array(W * H);
  let band = 0, wallH = 0;
  if (interior) {
    band = H;
    for (let x = 1; x < W - 1; x++) { let y = 0; while (y < H && isWall(ch(x, y))) y++; band = Math.min(band, y); }
    band = Math.max(1, Math.min(band, H - 2));
    wallH = Math.max(band * LEVEL, WALL_MIN);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = idx(x, y);
      let r = 0;
      if (y < band) r = 1;
      else if (y === H - 1 && isWall(ch(x, y))) r = 3;
      else if ((x === 0 || x === W - 1) && isWall(ch(x, y))) r = 2;
      if (!r) continue;
      role[k] = r;
      hN[k] = hS[k] = r === 3 ? SILL : wallH;
    }
  }

  // 그 자리 땅 높이 (px 좌표)
  const at = (px, pz) => {
    const x = Math.max(0, Math.min(W - 1, Math.floor(px / 16)));
    const fz = (pz - 0.01) / 16;
    const y = Math.max(0, Math.min(H - 1, Math.floor(fz)));
    const k = idx(x, y), t = Math.max(0, Math.min(1, fz - y));
    const c = ground[y][x];
    // 사람은 솟은 칸(생울타리 등) 위에 서지 않음
    const base = RAISE[c] ? hN[k] - RAISE[c] : isWater(c) ? hN[k] + WATER : null;
    return base ?? hN[k] + (hS[k] - hN[k]) * t;
  };
  return { W, H, hN, hS, at, interior, band, wallH, role };
}
