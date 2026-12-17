// 픽셀아트를 그리는 데 쓰는 작은 도구 모음
// 외부 이미지 파일 없이, 코드로 캔버스에 점을 찍어 그림을 만듭니다.

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return { c, x };
}

// 같은 seed면 항상 같은 무늬가 나오는 난수
export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// (ox, oy) 위치의 w×h 칸 안에서만 칠하는 붓. 칸 밖으로 번지지 않음.
export function painter(ctx, ox = 0, oy = 0, w = 16, h = 16) {
  return (x, y, rw, rh, col) => {
    const x0 = Math.max(0, x), y0 = Math.max(0, y);
    const x1 = Math.min(w, x + rw), y1 = Math.min(h, y + rh);
    if (x1 <= x0 || y1 <= y0) return;
    ctx.fillStyle = col;
    ctx.fillRect(ox + x0, oy + y0, x1 - x0, y1 - y0);
  };
}

// 글자 격자(rows)를 팔레트(pal) 색으로 그리기. '.' 등 팔레트에 없는 글자는 투명.
export function drawRows(ctx, rows, pal, ox = 0, oy = 0, flip = false) {
  const w = rows[0].length;
  rows.forEach((row, y) => {
    for (let i = 0; i < row.length; i++) {
      const col = pal[row[i]];
      if (!col) continue;
      const x = flip ? w - 1 - i : i;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

// 글자 격자 크기 검사 (그림을 고치다 실수하면 콘솔에 알려 줌)
export function checkRows(name, rows, w, h) {
  if (rows.length !== h) console.warn(`[그림] ${name}: 줄 수 ${rows.length} (기대값 ${h})`);
  rows.forEach((r, i) => {
    if (r.length !== w) console.warn(`[그림] ${name}: ${i}번째 줄 길이 ${r.length} (기대값 ${w})`);
  });
}

// 캔버스를 Phaser 텍스처로 등록하고, fw×fh 크기의 프레임(0,1,2,...)으로 나눔
export function registerSheet(scene, key, canvasEl, fw, fh) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.addCanvas(key, canvasEl);
  if (fw && fh) {
    const cols = Math.floor(canvasEl.width / fw);
    const rows = Math.floor(canvasEl.height / fh);
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) tex.add(i++, 0, c * fw, r * fh, fw, fh);
    }
  }
  return tex;
}
