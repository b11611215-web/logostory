// 타이틀 배경: 밤하늘 아래 불 켜진 이응다리(금강보행교)와 세종시 아파트 불빛
import { makeCanvas, painter, rngFrom } from './util.js';

export function buildTitleBg(W = 320, H = 240) {
  const { c, x } = makeCanvas(W, H);
  const p = painter(x, 0, 0, W, H);
  const r = rngFrom(2026);

  // 하늘 (층마다 색을 바꾸고 경계는 바둑판 무늬로 섞기)
  const sky = ['#121634', '#181d44', '#1f2654', '#283064', '#323a74', '#3d4580'];
  const band = 22;
  sky.forEach((col, i) => {
    p(0, i * band, W, band, col);
    if (i > 0) for (let xx = 0; xx < W; xx += 2) p(xx + (i % 2), i * band, 1, 1, sky[i - 1]);
  });
  // 별
  for (let i = 0; i < 70; i++) {
    const sx = Math.floor(r() * W), sy = Math.floor(r() * 120);
    p(sx, sy, 1, 1, r() < 0.3 ? '#fff3b0' : '#dfe6ff');
    if (r() < 0.08) { p(sx - 1, sy, 3, 1, '#9aa8e0'); p(sx, sy - 1, 1, 3, '#9aa8e0'); p(sx, sy, 1, 1, '#ffffff'); }
  }
  // 달
  for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) {
    if (i * i + j * j <= 121) p(270 + i, 34 + j, 1, 1, (i + 4) * (i + 4) + (j - 3) * (j - 3) <= 25 ? '#efe2b0' : '#fff6d0');
  }
  // 멀리 보이는 아파트 숲
  let bx = 0;
  while (bx < W) {
    const bw = 14 + Math.floor(r() * 18), bh = 30 + Math.floor(r() * 46);
    const top = 170 - bh;
    p(bx, top, bw - 2, bh, '#1a1e3c');
    p(bx, top, bw - 2, 2, '#242a4e');
    for (let wy = top + 5; wy < 166; wy += 5) for (let wx = bx + 2; wx < bx + bw - 4; wx += 4) {
      if (r() < 0.32) p(wx, wy, 2, 2, r() < 0.8 ? '#ffd77a' : '#9ad0ff');
    }
    bx += bw;
  }
  // 강
  p(0, 168, W, H - 168, '#141c44');
  for (let i = 0; i < 40; i++) p(Math.floor(r() * W), 172 + Math.floor(r() * 66), 6 + Math.floor(r() * 12), 1, '#24306a');
  // 강변
  p(0, 166, W, 3, '#2a3a2a');

  // 이응다리: 큰 타원 고리 + 반짝이는 조명
  const cx = 160, cy = 176, rx = 128, ry = 24;
  const lights = ['#ffd36a', '#fff0b0', '#ffb0d0', '#a8e0ff'];
  for (let k = 0; k < 720; k++) {
    const t = (k / 720) * Math.PI * 2;
    const px = Math.round(cx + rx * Math.cos(t)), py = Math.round(cy + ry * Math.sin(t));
    const back = Math.sin(t) < 0;
    p(px - 1, py, 3, 3, back ? '#4a4a6a' : '#7a7a9a');
    p(px - 1, py, 3, 1, back ? '#8a8ab0' : '#c8c8e8');
    if (k % 12 === 0) {
      p(px, py - 1, 1, 1, lights[(k / 12) % 4]);
      // 강물에 비친 불빛
      const ry2 = Math.round(cy + 6 + (cy + 6 - py) * 0.3 + 26);
      if (!back && ry2 < H) p(px - 1, ry2, 3, 1, '#4a5a9a');
    }
  }
  return c;
}
