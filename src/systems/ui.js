// 공통 화면 조각: 테두리 상자, 글씨
import { FONT } from '../config.js';

// 픽셀 느낌의 테두리 상자 (모서리를 살짝 깎음)
export function drawPanel(g, x, y, w, h, opts = {}) {
  const border = opts.border ?? 0x2a2a3a;
  const fill = opts.fill ?? 0xfcfaf4;
  const accent = opts.accent ?? 0x8fb4e8;
  g.fillStyle(border).fillRect(x + 1, y, w - 2, h).fillRect(x, y + 1, w, h - 2);
  g.fillStyle(fill).fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(accent).fillRect(x + 3, y + 3, w - 6, 1).fillRect(x + 3, y + h - 4, w - 6, 1)
    .fillRect(x + 3, y + 3, 1, h - 6).fillRect(x + w - 4, y + 3, 1, h - 6);
  return g;
}

export function addText(scene, x, y, str, opts = {}) {
  return scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontSize: (opts.size || 12) + 'px',
    color: opts.color || '#2a2a3a',
    lineSpacing: opts.lineSpacing ?? 4,
    align: opts.align || 'left',
    stroke: opts.stroke,
    strokeThickness: opts.strokeThickness || 0,
    wordWrap: opts.wrap ? { width: opts.wrap, useAdvancedWrap: true } : undefined,
  });
}
