// 3D 걷는 화면 (2.5D): 땅은 비스듬히 내려다보는 3D 판, 사람·나무·건물 그림은 세워서 보여 줌.
// 게임 규칙(이동·충돌·대화)은 그대로 FieldScene이 하고, 여기서는 "어떻게 보일지"만 바꿈.
// Phaser가 그린 걷는 화면 물체들을 매 프레임 그대로 따라 3D로 옮겨 그림 (대화창 같은 화면 글씨는 Phaser가 그대로 그림).
import { TILE, WIDTH, HEIGHT } from '../config.js';
import { T } from '../art/tiles.js';
import { computeHeights } from './heights.js';
import { LEGEND } from './legend.js';

let THREE = null;
let sharedRenderer = null;
export async function loadThree() {
  if (!THREE) THREE = await import('../../lib/three/three.module.min.js');
  return THREE;
}
export const threeReady = () => !!THREE;

// 카메라: pitch 내려다보는 각도(90 = 바로 위), fov 시야각(클수록 가까운 것은 크고 먼 것은 작게)
export const CAM = { pitch: 50, fov: 40 };
let PITCH = CAM.pitch * Math.PI / 180;
const RES = 2;                      // 화면 해상도 배수 (2 = 640×480으로 그린 뒤 늘림)
// 건물 상자: k 앞면 높이 배수, depth 깊이 배수(땅에서 막힌 칸 깊이 기준), fade 주인공이 뒤에 있을 때 투명도
export const BLD = { k: 1, depth: 0.75, fade: 0.4 };

export class View3D {
  constructor(scene) {
    this.scene = scene;
    this.objs = new Map();          // Phaser 물체 → 3D 판
    this.blds = [];                 // 건물 상자
    this.texCache = new Map();      // 그림 원본(캔버스) → 3D 그림

    // 3D 그리개(WebGL)는 하나만 만들어 맵이 바뀌어도 계속 씀 (휴대폰은 여러 개 만들면 화면이 깨질 수 있음)
    if (!sharedRenderer) {
      sharedRenderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
      sharedRenderer.setPixelRatio(1);
      sharedRenderer.setSize(WIDTH * RES, HEIGHT * RES, false);
      sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
      sharedRenderer.setClearColor(0x14141c);
      const c0 = sharedRenderer.domElement;
      c0.id = 'view3d';
      Object.assign(c0.style, { position: 'absolute', zIndex: 0, pointerEvents: 'none', imageRendering: 'pixelated' });
    }
    const r = this.renderer = sharedRenderer;
    const c = this.canvas = r.domElement;
    const host = document.getElementById('game');
    host.insertBefore(c, host.firstChild);

    this.three = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CAM.fov, WIDTH / HEIGHT, 10, 4000);

    // 세운 그림이 공유하는 판 (왼쪽 아래 모서리가 기준점)
    this.plane = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
    this.buildGround();
  }

  // ---------- 땅: 타일을 한 장의 큰 그림으로 그려서 바닥 판에 입힘 ----------
  buildGround() {
    const s = this.scene, W = s.W * TILE, H = s.H * TILE;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const tiles = s.textures.get('tiles').getSourceImage();
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
      let t = s.tileData[y][x];
      if (t === T.FENCE) t = T.GRASS;   // 울타리는 따로 세워서 그림
      ctx.drawImage(tiles, t * TILE, 0, TILE, TILE, x * TILE, y * TILE, TILE, TILE);
    }
    // 2D 화면과 같은 그늘(인도 턱, 둑 등)을 그림에 덧그림
    const hex = (n) => '#' + n.toString(16).padStart(6, '0');
    const g = {
      fillStyle(col, a = 1) { ctx.fillStyle = hex(col); ctx.globalAlpha = a; return g; },
      fillRect(x, y, w, h) { ctx.fillRect(x, y, w, h); return g; },
      fillPoints(pts) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.fill(); return g; },
    };
    s.shadeGround(s.atGround, g);
    for (const sh of s.groundShadows || []) g.fillStyle(0x000000, 0.16).fillPoints(sh);
    ctx.globalAlpha = 1;
    this.hm = computeHeights(s.md.ground);
    // 실내 벽 색: 벽 칸 그림의 평균색 (옆 벽 안쪽 면, 세운 벽 윗부분에 씀)
    const avg = new Map();
    this.tileAvg = (c) => {
      const t = (LEGEND[c] || LEGEND['.']).tile;
      if (!avg.has(t)) {
        const cv2 = document.createElement('canvas'); cv2.width = cv2.height = TILE;
        const x2 = cv2.getContext('2d'); x2.drawImage(tiles, t * TILE, 0, TILE, TILE, 0, 0, TILE, TILE);
        const d = x2.getImageData(0, 0, TILE, TILE).data; let r = 0, gg = 0, bb = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bb += d[i + 2]; }
        const n = d.length / 4;
        avg.set(t, ((r / n) << 16) | ((gg / n) << 8) | (bb / n));
      }
      return avg.get(t);
    };
    if (this.hm.interior) {
      // 옆 벽·아래 벽 윗면은 어두운 단면으로 (벽을 잘라서 위에서 본 모습)
      const { W: MW, role } = this.hm;
      ctx.fillStyle = '#1e1b26';
      for (let k = 0; k < role.length; k++) if (role[k] === 2 || role[k] === 3) ctx.fillRect((k % MW) * TILE, ((k / MW) | 0) * TILE, TILE, TILE);
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;   // 멀리 있는 땅이 지글거리지 않게
    tex.anisotropy = 4;
    this.groundTex = tex;
    this.buildTerrain(tex);
    if (this.hm.interior) this.buildBackWall(tex);
    else this.buildSkirt();
    this.buildFences(tiles);
  }

  // 칸마다 위쪽·아래쪽 모서리 높이가 있는 땅 + 높이가 다른 칸 사이에 세운 벽(절벽 옆면, 둑, 생울타리 옆면)
  buildTerrain(tex) {
    const { W, H, hN, hS, role } = this.hm, G = this.scene.md.ground, S = TILE;
    const back = (k) => role[k] === 1;   // 실내 위쪽 벽 줄: 따로 세워 그림
    const pos = [], uv = [], ix = [];
    const quad = (a, b, c, d, ua, ub, uc, ud) => {
      const n = pos.length / 3;
      pos.push(...a, ...b, ...c, ...d); uv.push(...ua, ...ub, ...uc, ...ud);
      ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, x0 = x * S, x1 = x0 + S, z0 = y * S, z1 = z0 + S;
      const u0 = x / W, u1 = (x + 1) / W, v0 = 1 - y / H, v1 = 1 - (y + 1) / H;
      if (back(k)) continue;
      quad([x0, hN[k], z0], [x1, hN[k], z0], [x0, hS[k], z1], [x1, hS[k], z1], [u0, v0], [u1, v0], [u0, v1], [u1, v1]);
    }
    const top = new THREE.BufferGeometry();
    top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    top.setIndex(ix);
    this.ground = new THREE.Mesh(top, new THREE.MeshBasicMaterial({ map: tex }));
    this.three.add(this.ground);

    // 벽: 높은 쪽 칸 종류로 색을 고름
    const wp = [], wc = [], wi = [];
    const colOf = (hiCh, loCh, shade) => {
      let c = 0x8c6d52;                                   // 흙·돌 벽
      if (hiCh === 'h') c = 0x2c6a2b;                     // 생울타리 옆면
      else if (hiCh === 'f') c = 0x8a8a8a;                // 화단 돌 테두리
      else if (loCh === '~' || loCh === 'K') c = 0x6d5a44; // 물가 둑
      else if (this.hm.interior && 'WwH+lOVIsv'.includes(hiCh)) c = this.tileAvg(hiCh);   // 실내 벽 안쪽 면
      const r = ((c >> 16) & 255) / 255 * shade, g = ((c >> 8) & 255) / 255 * shade, b = (c & 255) / 255 * shade;
      return new THREE.Color(r, g, b).convertSRGBToLinear();
    };
    const wall = (a, b, c, d, col) => {
      const n = wp.length / 3;
      wp.push(...a, ...b, ...c, ...d);
      for (let i = 0; i < 4; i++) wc.push(col.r, col.g, col.b);
      wi.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x, X1 = (x + 1) * S, Z0 = y * S, Z1 = Z0 + S;
      if (x + 1 < W) {   // 오른쪽 칸과의 경계 (세로 벽)
        const j = k + 1;
        if (!back(k) && !back(j) && (Math.abs(hN[k] - hN[j]) > 0.01 || Math.abs(hS[k] - hS[j]) > 0.01)) {
          const hiL = hN[k] + hS[k] > hN[j] + hS[j];
          const col = colOf(hiL ? G[y][x] : G[y][x + 1], hiL ? G[y][x + 1] : G[y][x], 0.78);
          wall([X1, hN[k], Z0], [X1, hS[k], Z1], [X1, hS[j], Z1], [X1, hN[j], Z0], col);
        }
      }
      if (y + 1 < H) {   // 아래 칸과의 경계 (카메라 쪽을 보는 벽)
        const j = k + W;
        if (!back(k) && !back(j) && Math.abs(hS[k] - hN[j]) > 0.01) {
          const hiU = hS[k] > hN[j];
          const col = colOf(hiU ? G[y][x] : G[y + 1][x], hiU ? G[y + 1][x] : G[y][x], hiU ? 1 : 0.6);
          wall([x * S, hS[k], Z1], [X1, hS[k], Z1], [X1, hN[j], Z1], [x * S, hN[j], Z1], col);
        }
      } else if (hS[k] > 0.01 && this.hm.interior) {   // 맵 맨 아래 칸의 앞면 (실내 아래 벽 턱)
        wall([x * S, hS[k], Z1], [X1, hS[k], Z1], [X1, 0, Z1], [x * S, 0, Z1], colOf(G[y][x], '', 0.85));
      }
    }
    if (wp.length) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
      wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
      wg.setIndex(wi);
      this.walls = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      this.three.add(this.walls);
    }
  }

  // 맵 바깥: 테두리가 나무로 둘러싸인 바깥 맵이면, 맵 밖을 어두운 숲 바닥색으로 넓게 깔아 까만 빈 곳이 안 보이게
  buildSkirt() {
    const { W, H, hN } = this.hm, G = this.scene.md.ground, S = TILE;
    let per = 0, tree = 0;
    for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { per++; if ('TQ'.includes(G[y][x])) tree++; }
    for (let y = 1; y < H - 1; y++) for (const x of [0, W - 1]) { per++; if ('TQ'.includes(G[y][x])) tree++; }
    if (tree / per < 0.6) return;
    const c = new THREE.Color(this.tileAvg('.')).multiplyScalar(0.55);
    const avg = (ks) => ks.reduce((t, k) => t + hN[k], 0) / ks.length;
    const hTop = avg([...Array(W).keys()]), hBot = avg([...Array(W).keys()].map((x) => (H - 1) * W + x));
    const hL = avg([...Array(H).keys()].map((y) => y * W)), hR = avg([...Array(H).keys()].map((y) => y * W + W - 1));
    const X = W * S, Z = H * S, O = 900;
    const pos = [], ix = [], col = [];
    const q = (x0, z0, x1, z1, h) => {
      const n = pos.length / 3;
      pos.push(x0, h, z0, x1, h, z0, x1, h, z1, x0, h, z1);
      for (let i = 0; i < 4; i++) col.push(c.r, c.g, c.b);
      ix.push(n, n + 2, n + 1, n, n + 3, n + 2);
    };
    q(-O, -O, X + O, 0, hTop - 0.5);     // 위
    q(-O, Z, X + O, Z + O, hBot - 0.5);  // 아래
    q(-O, 0, 0, Z, hL - 0.5);            // 왼쪽
    q(X, 0, X + O, Z, hR - 0.5);         // 오른쪽
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    this.skirt = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.three.add(this.skirt);
  }

  // 실내 위쪽 벽: 2D에서 벽 앞모습으로 그려진 줄(band)을 그대로 세움. 벽이 낮으면 위쪽은 벽 색으로 이어 올림
  buildBackWall(tex) {
    const { W, H, band, wallH } = this.hm, G = this.scene.md.ground, S = TILE;
    const Zb = band * S, bh = band * S, vb = 1 - band / H;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([0, bh, Zb, W * S, bh, Zb, 0, 0, Zb, W * S, 0, Zb], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, vb, 1, vb], 2));
    geo.setIndex([0, 2, 1, 1, 2, 3]);
    this.backWall = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex }));
    this.three.add(this.backWall);
    if (wallH <= bh + 0.01) return;
    const pos = [], col = [], ix = [];
    for (let x = 0; x < W; x++) {
      const c = new THREE.Color(this.tileAvg(G[0][x])).multiplyScalar(0.9);
      const n = pos.length / 3;
      pos.push(x * S, wallH, Zb, (x + 1) * S, wallH, Zb, (x + 1) * S, bh, Zb, x * S, bh, Zb);
      for (let i = 0; i < 4; i++) col.push(c.r, c.g, c.b);
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g2.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g2.setIndex(ix);
    this.upperWall = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.three.add(this.upperWall);
  }

  // 울타리: 울타리 칸 그림에서 풀색을 빼고, 칸 가운데에 세움
  buildFences(tiles) {
    const G = this.scene.md.ground, cells = [];
    G.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'F') cells.push([x, y]); }));
    if (!cells.length) return;
    const cv = document.createElement('canvas');
    cv.width = TILE; cv.height = TILE;
    const ctx = cv.getContext('2d');
    ctx.drawImage(tiles, T.FENCE * TILE, 0, TILE, TILE, 0, 0, TILE, TILE);
    const img = ctx.getImageData(0, 0, TILE, TILE), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 1] > d[i] && d[i + 1] > d[i + 2]) d[i + 3] = 0;
    ctx.putImageData(img, 0, 0);
    const tex = this.baseTex(cv);
    const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    this.fenceMat = mat;
    for (const [x, y] of cells) {
      const m = new THREE.Mesh(this.plane, mat);
      m.rotation.set(-PITCH, 0, 0);
      m.scale.set(TILE, TILE, 1);
      const fz = y * TILE + 14;
      this.stand(m, x * TILE, fz, 0, this.hm.at(x * TILE + 8, fz));
      this.three.add(m);
    }
  }

  // 그림 원본 하나당 3D 그림 하나 (같은 원본은 함께 씀)
  baseTex(img) {
    let t = this.texCache.get(img);
    if (!t) {
      t = new THREE.Texture(img);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.NearestFilter;
      t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      this.texCache.set(img, t);
    }
    return t;
  }

  // ---------- Phaser 물체 → 3D ----------
  // 걷는 화면에 있는 물체를 종류별로 나눔: 'stand' 세운 그림, 'flat' 바닥에 눕힌 그림, 'over' 머리 위에 뜨는 것, null 3D에서 안 그림
  kindOf(o) {
    if (o.scrollFactorX === 0) return 'ui';
    if (o.data?.get('bld3d')) return 'bld';
    if (o.data?.get('bldLabel')) return 'label';
    const t = o.type;
    if (t === 'Image' || t === 'Sprite' || t === 'Text') {
      if (o.texture?.key === 'deco_shadow') return 'flat';
      if (o.depth >= 4000) return 'over';
      return 'stand';
    }
    if ((t === 'Rectangle' || t === 'Arc') && o.depth === 3000) return 'ui';   // 밤 어둠은 화면 위에 그대로 둠
    return null;
  }

  sync() {
    const s = this.scene, cam = s.cameras.main;
    const seen = new Set();
    for (const o of s.children.list) {
      let rec = this.objs.get(o);
      if (!rec) {
        const kind = this.kindOf(o);
        if (kind === 'ui') { this.objs.set(o, { kind }); continue; }
        cam.ignore(o);                      // Phaser 화면에서는 안 그림
        rec = { kind };
        if (kind === 'bld') {
          rec.bld = this.makeBuilding(o);
          this.objs.set(o, rec); seen.add(o);
          continue;
        }
        if (kind) {
          const mat = new THREE.MeshBasicMaterial({ transparent: kind !== 'stand', alphaTest: 0.5, side: THREE.DoubleSide, depthWrite: kind === 'stand' });
          if (kind === 'flat') mat.alphaTest = 0.01;
          if (kind === 'over') { mat.depthTest = false; mat.alphaTest = 0.01; }
          rec.mesh = new THREE.Mesh(this.plane, mat);
          rec.mesh.renderOrder = kind === 'over' ? 10 : kind === 'flat' ? 1 : 0;
          this.three.add(rec.mesh);
        }
        this.objs.set(o, rec);
      }
      seen.add(o);
      if (rec.mesh) this.place(o, rec);
    }
    this.fadeBuildings();
    for (const [o, rec] of this.objs) {
      if (seen.has(o)) continue;
      if (rec.mesh) { this.three.remove(rec.mesh); rec.mesh.material.map?.dispose(); rec.mesh.material.dispose(); }
      if (rec.bld) this.removeBuilding(rec.bld);
      this.objs.delete(o);
    }
  }

  place(o, rec) {
    const m = rec.mesh, mat = m.material, f = o.frame;
    m.visible = o.visible && o.alpha > 0 && !!f;
    if (!m.visible) return;
    // 그림 (프레임이 바뀌면 잘라 쓰는 위치만 바꿈)
    const img = f.source.image;
    if (!mat.map || rec.img !== img) {
      mat.map?.dispose();
      mat.map = this.baseTex(img).clone();
      mat.map.needsUpdate = true;
      rec.img = img; rec.fname = null;
      mat.needsUpdate = true;
    }
    if (o.type === 'Text' && rec.text !== o.text) { rec.text = o.text; this.baseTex(img).needsUpdate = true; mat.map.needsUpdate = true; }
    if (rec.fname !== f.name || rec.fw !== f.cutWidth) {
      const iw = img.width, ih = img.height;
      mat.map.repeat.set(f.cutWidth / iw, f.cutHeight / ih);
      mat.map.offset.set(f.cutX / iw, 1 - (f.cutY + f.cutHeight) / ih);
      rec.fname = f.name; rec.fw = f.cutWidth;
    }
    const a = o.alpha * (rec.host?.faded ? BLD.fade : 1);   // 건물 이름은 건물과 함께 흐려짐
    if (mat.opacity !== a) { mat.opacity = a; mat.transparent = a < 1 || rec.kind !== 'stand'; }

    const w = o.displayWidth, h = o.displayHeight;
    const left = o.x - o.originX * w, top = o.y - o.originY * h, foot = top + h;
    const flip = o.flipX ? -1 : 1;
    const x0 = flip < 0 ? left + w : left;

    if (rec.kind === 'label') {
      // 건물 이름: 건물 앞면에 붙여 그림
      const front = o.data.get('bldLabel').front;
      if (!rec.host) {
        rec.host = this.blds.find((b) => b.front === front && o.x >= b.x0 && o.x <= b.x1);
        rec.host?.mats.push(mat);
      }
      const info = o.data.get('bldLabel');
      const base = rec.host ? rec.host.base : this.hm.at(o.x, front);
      mat.color.setHex(o.isTinted ? o.tintTopLeft : 0xffffff);   // 그늘(어두워짐)도 같이
      const sw = o.data.get('swing');
      if (sw) {
        // 여닫이문: 경첩(바깥쪽 끝)을 축으로 건물 안쪽(-z)으로 진짜로 돌림
        const fw = f.cutWidth, y = base + (front - foot) * BLD.k, z = front + 0.4 + (info.z || 0);
        if (sw.side === 'L') { m.scale.set(fw, h * BLD.k, 1); m.rotation.set(0, sw.a, 0); m.position.set(left, y, z); }
        else { m.scale.set(-fw, h * BLD.k, 1); m.rotation.set(0, -sw.a, 0); m.position.set(o.x, y, z); }
        return;
      }
      if (info.z < 0) {
        // 안쪽으로 들인 어둠(여닫이문 안): 문턱에서 뒤로 비스듬히 세워서 바닥까지 가림
        const dz = -info.z, hh = h * BLD.k;
        m.rotation.set(-Math.atan2(dz, hh), 0, 0);
        m.scale.set(w * flip, Math.hypot(hh, dz), 1);
        m.position.set(x0, base + (front - foot) * BLD.k, front - 0.2);
        return;
      }
      m.rotation.set(0, 0, 0);
      m.scale.set(w * flip, h * BLD.k, 1);
      m.position.set(x0, base + (front - foot) * BLD.k, front + 0.4 + (info.z || 0));   // z: 문 그림은 간판보다 조금 앞
      return;
    }
    if (rec.kind === 'flat') {
      m.rotation.set(-Math.PI / 2, 0, 0);
      m.scale.set(w * flip, h, 1);
      m.position.set(x0, this.hm.at(o.x, foot) + 0.3, foot);
      return;
    }
    m.rotation.set(-PITCH, 0, 0);
    m.scale.set(w * flip, h, 1);
    if (rec.kind === 'over') {
      // 머리 위 "!" 같은 것: 바로 아래 서 있는 사람 발 위치에 붙여서 같은 높이로 띄움
      const host = this.hostBelow(o.x, foot);
      const fz = host ? host.y : foot;
      const lift = host ? host.y - foot : 0;
      const hr = host && this.objs.get(host);
      this.stand(m, x0, fz, lift, hr?.baseY ?? this.hm.at(o.x, fz), hr?.push);
      return;
    }
    // 같은 줄에 있는 것끼리는 Phaser 깊이 순서를 아주 조금 앞뒤로 반영 (수풀 덮개가 발 앞에 오도록)
    const nudge = Math.max(-2, Math.min(2, o.depth - foot)) * 0.4;
    const base = this.groundUnder(o, foot);
    rec.baseY = base;
    rec.push = this.pushOut(o.x, w, foot + nudge, base, h, rec.push);
    this.stand(m, x0, foot + nudge, 0, base, rec.push);
  }

  // 발 위치(z)에 서서, 카메라 쪽으로 기울어진 판 (lift: 땅에서 띄운 높이, push: 카메라 쪽으로 당긴 만큼)
  stand(m, x, z, lift, base = 0, push = null) {
    m.position.set(x, base + lift * Math.cos(PITCH), z - lift * Math.sin(PITCH));
    if (push && push.d > 0) m.position.addScaledVector(push.v, push.d);
  }

  // 세운 그림은 뒤로 기울어 있어서, 바로 뒤가 가파른 계단·절벽이거나 건물 앞면이면 그 속에 파묻힘.
  // 그럴 때만 카메라 쪽으로 똑바로 당겨서 꺼냄 (카메라에서 보면 그 자리 그대로, 아주 조금 커질 뿐)
  pushOut(cx, w, foot, base, h, out) {
    const cP = Math.cos(PITCH), sP = Math.sin(PITCH), cam = this.camera.position;
    const v = out?.v || new THREE.Vector3();
    v.set(cam.x - cx, cam.y - base, cam.z - foot).normalize();
    const bld = this.blds.find((b) => !b.faded && cx > b.x0 && cx < b.x1 && foot >= b.front - 2 && foot <= b.front + 24);
    const xs = [cx - w / 2 + 3, cx, cx + w / 2 - 3];
    // 뒤쪽 땅이 평평하고 건물도 없으면 바로 끝 (대부분의 나무·사람)
    const back = foot - h * sP;
    if (!bld && xs.every((x) => this.hm.at(x, back) <= base + 0.5 && this.hm.at(x, foot - 1) <= base + 0.5)) return { v, d: 0 };
    let d = 0;
    for (let it = 0; it < 4; it++) {
      let need = 0;
      for (let s = 2; s <= h; s += 3) {
        const y = base + s * cP + d * v.y, z = foot - s * sP + d * v.z;
        for (const x of xs) {
          const g = this.hm.at(x + d * v.x, z) + 0.5;
          if (g > y) need = Math.max(need, (g - y) / v.y);
        }
        if (bld && z < bld.front + 1.5 && y < bld.base + bld.height) need = Math.max(need, (bld.front + 1.5 - z) / v.z);
      }
      if (need < 0.01) break;
      d += need;
    }
    return { v, d };
  }

  // 그림이 서 있는 땅 높이. 걷는 사람은 지금 서 있는 칸 기준(턱을 뛰어넘는 중에도 흔들리지 않게)
  groundUnder(o, foot) {
    const s = this.scene;
    const w = [s.player, s.follower, ...(s.npcs || [])].find((v) => v && v.spr === o);
    if (w && s.move && w === s.player && s.move.hop) {
      // 턱 뛰어넘기: 출발 칸과 도착 칸 높이 사이를 고르게
      const m = s.move, k = Math.min(1, m.t / m.dur);
      const a = this.hm.at(o.x, (m.fy + 1) * TILE), b = this.hm.at(o.x, (w.ty + 1) * TILE);
      return a + (b - a) * k;
    }
    return this.hm.at(o.x, foot);
  }

  hostBelow(x, y) {
    let best = null;
    for (const o of this.scene.children.list) {
      if (o.type !== 'Sprite' || o.scrollFactorX === 0) continue;
      if (Math.abs(o.x - x) <= 4 && o.y >= y && o.y - y < 48 && (!best || o.y < best.y)) best = o;
    }
    return best;
  }

  // ---------- 건물 상자 ----------
  // 앞면 = 건물 그림 그대로 세움. 지붕 = 그림 맨 위 윤곽을 뒤로 밀어 만듦(또는 위에서 본 지붕 그림을 눕힘). 옆면 = 그림 가장자리 색
  makeBuilding(o) {
    const info = o.data.get('bld3d'), img = o.frame.source.image;
    const iw = img.width, ih = img.height, R = info.roof, K = BLD.k;
    const cv = document.createElement('canvas'); cv.width = iw; cv.height = ih;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
    const px = cx.getImageData(0, 0, iw, ih).data;
    const A = (c, r) => px[(r * iw + c) * 4 + 3] > 128;
    const col = (c, r, k) => {
      const i = (r * iw + c) * 4;
      return new THREE.Color(px[i] / 255 * k, px[i + 1] / 255 * k, px[i + 2] / 255 * k).convertSRGBToLinear();
    };
    const x0 = info.x * TILE, front = (info.y + info.h) * TILE;
    const solid = (info.h + Math.floor(info.rise / TILE)) * TILE;
    const D = Math.max(TILE, Math.round(solid * BLD.depth));
    const base = this.hm.at(x0 + iw / 2, front);
    const g = new THREE.Group(); g.position.set(x0, base, front);
    const mats = [];

    // 앞면
    const fh = (ih - R) * K;
    let fsrc = img;
    if (info.hole) {
      // 여닫이문 자리를 뚫어 둠 (그 자리는 따로 세운 문짝이 채우고, 열리면 안쪽 어둠이 보임)
      fsrc = document.createElement('canvas'); fsrc.width = iw; fsrc.height = ih;
      const hx = fsrc.getContext('2d'); hx.drawImage(img, 0, 0);
      const [hx0, hy0, hw, hh] = info.hole; hx.clearRect(hx0, hy0, hw, hh);
    }
    const ftex = this.baseTex(fsrc).clone(); ftex.needsUpdate = true;
    ftex.repeat.set(1, (ih - R) / ih); ftex.offset.set(0, 0);
    const fmat = new THREE.MeshBasicMaterial({ map: ftex, alphaTest: 0.5, side: THREE.DoubleSide });
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(iw, fh).translate(iw / 2, fh / 2, 0), fmat);
    g.add(fm); mats.push(fmat);

    // 칸(세로줄)마다 높이: 그림에서 맨 위 불투명 점
    const top = new Int32Array(iw);
    for (let c = 0; c < iw; c++) { let r = R; while (r < ih && !A(c, r)) r++; top[c] = r; }
    const hOf = (c) => (c < 0 || c >= iw || top[c] >= ih ? 0 : (ih - top[c]) * K);

    const pos = [], cols = [], ix = [];
    const quad = (a, b, c2, d, color) => {
      const n = pos.length / 3;
      pos.push(...a, ...b, ...c2, ...d);
      for (let i = 0; i < 4; i++) cols.push(color.r, color.g, color.b);
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    if (R > 0) {
      // 위에서 본 지붕 그림을 눕힘
      const rtex = this.baseTex(img).clone(); rtex.needsUpdate = true;
      rtex.repeat.set(1, R / ih); rtex.offset.set(0, (ih - R) / ih);
      const rmat = new THREE.MeshBasicMaterial({ map: rtex, side: THREE.DoubleSide });
      const rm = new THREE.Mesh(new THREE.PlaneGeometry(iw, D).rotateX(-Math.PI / 2).translate(iw / 2, fh, -D / 2), rmat);
      g.add(rm); mats.push(rmat);
    } else {
      // 윤곽 지붕: 비슷한 줄끼리 묶어서 한 판으로
      let c = 0;
      while (c < iw) {
        if (top[c] >= ih) { c++; continue; }
        const h = hOf(c), r = Math.min(ih - 1, top[c] + 2), rr = A(c, r) ? r : top[c];
        const color = col(c, rr, 0.92);
        let e = c + 1;
        while (e < iw && hOf(e) === h && top[e] < ih) {
          const r2 = Math.min(ih - 1, top[e] + 2), rr2 = A(e, r2) ? r2 : top[e];
          const c2 = col(e, rr2, 0.92);
          if (Math.abs(c2.r - color.r) + Math.abs(c2.g - color.g) + Math.abs(c2.b - color.b) > 0.02) break;
          e++;
        }
        quad([c, h, -D], [e, h, -D], [e, h, 0], [c, h, 0], color);
        c = e;
      }
    }
    // 바깥 옆면: 그림의 줄(가로줄)마다 맨 왼쪽·맨 오른쪽 가장자리를 깊이 방향으로 늘림
    // (배처럼 아래로 갈수록 좁아지는 모양도 옆이 비지 않게, 가장자리를 따라 계단식으로 막음)
    const Lr = new Int32Array(ih).fill(-1), Rr = new Int32Array(ih).fill(-1);
    for (let r = R; r < ih; r++) {
      let a = 0; while (a < iw && !A(a, r)) a++;
      if (a >= iw) continue;
      let b = iw - 1; while (!A(b, r)) b--;
      Lr[r] = a; Rr[r] = b + 1;
    }
    const near = (c1, c2) => Math.abs(c1.r - c2.r) + Math.abs(c1.g - c2.g) + Math.abs(c1.b - c2.b) <= 0.02;
    for (const left of [true, false]) {
      const edge = (r) => (left ? Lr[r] : Rr[r]);
      const C = (r) => {
        const x = edge(r), ec = left ? x : x - 1;                  // 가장자리 칸 (테두리 선)
        const sc = left ? Math.min(x + 2, Rr[r] - 1) : Math.max(x - 3, Lr[r]);   // 조금 안쪽 색
        return A(sc, r) ? col(sc, r, 0.74) : col(ec, r, 0.74);
      };
      let r = R;
      while (r < ih) {
        const x = edge(r);
        if (x < 0) { r++; continue; }
        const color = C(r);
        let e = r + 1;
        while (e < ih && edge(e) === x && near(C(e), color)) e++;
        quad([x, (ih - e) * K, 0], [x, (ih - r) * K, 0], [x, (ih - r) * K, -D], [x, (ih - e) * K, -D], color);
        r = e;
      }
    }
    // 안쪽 옆면: 건물 안에서 높이가 바뀌는 경계(예: 갑판 위 선실 벽)마다, 높은 쪽 세로줄 색을 깊이 방향으로 늘림
    for (let b = 1; b < iw; b++) {
      const hl = hOf(b - 1), hr = hOf(b);
      if (Math.abs(hl - hr) < 0.01) continue;
      const tc = hl > hr ? b - 1 : b, lo = Math.min(hl, hr), hi = Math.max(hl, hr);
      const outer = (r) => Lr[r] === b || Rr[r] === b;   // 이 줄에서는 바깥 옆면이 이미 막음
      const C = (r) => col(tc, r, 0.82);
      let r = top[tc];
      while (r < ih) {
        const yTop = (ih - r) * K;
        if (yTop - K < lo - 0.01) break;
        if (!A(tc, r) || outer(r)) { r++; continue; }
        const color = C(r);
        let e = r + 1;
        while (e < ih && A(tc, e) && !outer(e) && (ih - e) * K - K >= lo - 0.01 && near(C(e), color)) e++;
        const y1 = Math.min(hi, yTop), y0 = Math.max(lo, (ih - e) * K);
        quad([b, y0, 0], [b, y1, 0], [b, y1, -D], [b, y0, -D], color);
        r = e;
      }
    }
    if (pos.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      geo.setIndex(ix);
      const vmat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
      g.add(new THREE.Mesh(geo, vmat)); mats.push(vmat);
    }
    this.three.add(g);
    const bld = { g, mats, x0, x1: x0 + iw, front, back: front - D, height: Math.max(fh, ...Array.from(top, (_, c) => hOf(c))), base, faded: false };
    this.blds.push(bld);
    return bld;
  }

  removeBuilding(b) {
    this.three.remove(b.g);
    b.g.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } });
    this.blds = this.blds.filter((x) => x !== b);
  }

  // 주인공이 건물 뒤에 가려지면 건물을 반투명하게
  fadeBuildings() {
    const p = this.scene.player?.spr;
    if (!p) return;
    const reach = (h) => h / Math.tan(PITCH);
    for (const b of this.blds) {
      const behind = p.x > b.x0 - 6 && p.x < b.x1 + 6 && p.y <= b.front - 1 && p.y > b.back - reach(b.height) && p.y > 0;
      if (behind === b.faded) continue;
      b.faded = behind;
      for (const m of b.mats) {
        if (m.userData.at === undefined) m.userData.at = m.alphaTest;
        m.transparent = behind; m.opacity = behind ? BLD.fade : 1; m.depthWrite = !behind;
        m.alphaTest = behind ? Math.min(m.userData.at, 0.05) : m.userData.at;   // 반투명일 때 그림이 통째로 지워지지 않게
        m.needsUpdate = true;
      }
    }
  }

  // ---------- 밤 ----------
  // 2D와 같은 어둠(남색 55%)을 카메라 바로 앞에 깔고, 그 위에 불빛을 더함(더하기 섞기라 밝아짐).
  // 순서: 땅·사람·건물 → 어둠 → 불빛 → 머리 위 "!" (2D 깊이 3000·3001·4000과 같음)
  setNight(lamps, decks) {
    const night = this.night = { objs: [] };
    this.three.add(this.camera);
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: 0x0c1638, transparent: true, opacity: 0.55, depthTest: false, depthWrite: false }));
    dark.position.set(0, 0, -10.5); dark.renderOrder = 5;
    this.camera.add(dark); night.objs.push(dark);

    // 가운데가 밝고 가장자리로 갈수록 사라지는 둥근 빛 그림
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    const tex = night.tex = new THREE.CanvasTexture(cv);
    const mat = (color, opacity) => ({ map: tex, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const headMat = new THREE.SpriteMaterial(mat(0xffd860, 0.85));
    const poolMat = new THREE.MeshBasicMaterial({ ...mat(0xffc850, 0.45), side: THREE.DoubleSide });
    const deckMat = new THREE.SpriteMaterial(mat(0xffe08a, 0.8));
    night.mats = [dark.material, headMat, poolMat, deckMat];
    const sP = Math.sin(PITCH), cP = Math.cos(PITCH);
    for (const [lx, lz] of lamps) {
      const g = this.hm.at(lx, lz), lift = 24;
      const head = new THREE.Sprite(headMat);
      head.scale.set(30, 30, 1); head.position.set(lx, g + lift * cP, lz - 4 - lift * sP); head.renderOrder = 6;
      const pool = new THREE.Mesh(this.plane, poolMat);   // 가로등 아래 땅에 비친 빛
      pool.rotation.set(-Math.PI / 2, 0, 0); pool.scale.set(56, 44, 1);
      pool.position.set(lx - 28, g + 0.6, lz + 14); pool.renderOrder = 6;
      this.three.add(head, pool); night.objs.push(head, pool);
    }
    for (const [dx, dz] of decks) {
      const s = new THREE.Sprite(deckMat);
      s.scale.set(12, 12, 1); s.position.set(dx, this.hm.at(dx, dz) + 2, dz); s.renderOrder = 6;
      this.three.add(s); night.objs.push(s);
    }
  }

  // ---------- 매 프레임 ----------
  render() {
    PITCH = CAM.pitch * Math.PI / 180;
    // Phaser 카메라가 보는 가운데 지점을 3D 카메라도 내려다봄 (맵 끝에서 멈추는 것도 같음)
    // 카메라를 먼저 놓고 물체를 옮김 (파묻힘 방지가 카메라 위치를 씀)
    const c = this.scene.cameras.main;
    const tx = c.midPoint.x, tz = c.midPoint.y;
    if (this.camera.fov !== CAM.fov) { this.camera.fov = CAM.fov; this.camera.updateProjectionMatrix(); }
    const dist = (HEIGHT / 2) / Math.tan((CAM.fov / 2) * Math.PI / 180);   // 화면 가운데에서 2D와 같은 크기로 보이는 거리
    const p = this.scene.player?.spr;
    const want = p ? this.hm.at(p.x, p.y) : 0;
    this.camH = this.camH === undefined ? want : this.camH + (want - this.camH) * 0.15;
    const ty = this.camH;
    this.camera.position.set(tx, ty + dist * Math.sin(PITCH), tz + dist * Math.cos(PITCH));
    this.camera.lookAt(tx, ty, tz);
    this.sync();
    this.fitCanvas();
    this.renderer.render(this.three, this.camera);
  }

  // Phaser 화면(크기·위치)에 딱 겹치게
  fitCanvas() {
    const pc = this.scene.game.canvas;
    const k = pc.offsetLeft + ',' + pc.offsetTop + ',' + pc.offsetWidth + ',' + pc.offsetHeight;
    if (k === this.lastFit) return;
    this.lastFit = k;
    Object.assign(this.canvas.style, {
      left: pc.offsetLeft + 'px', top: pc.offsetTop + 'px',
      width: pc.offsetWidth + 'px', height: pc.offsetHeight + 'px',
    });
  }

  destroy() {
    for (const rec of this.objs.values()) {
      if (rec.mesh) { rec.mesh.material.map?.dispose(); rec.mesh.material.dispose(); }
      if (rec.bld) this.removeBuilding(rec.bld);
    }
    for (const t of this.texCache.values()) t.dispose();
    this.groundTex.dispose();
    this.ground.geometry.dispose();
    this.walls?.geometry.dispose();
    if (this.night) { this.night.tex.dispose(); this.night.mats.forEach((m) => m.dispose()); this.night.objs[0].geometry.dispose(); }
    this.plane.dispose();
    this.fenceMat?.dispose();
    for (const m of [this.ground, this.walls, this.backWall, this.upperWall, this.skirt]) m?.material.dispose();
    this.backWall?.geometry.dispose();
    this.skirt?.geometry.dispose();
    this.upperWall?.geometry.dispose();
    this.renderer.renderLists.dispose();   // 그리개는 남겨 두고 다음 맵에서 다시 씀
    this.canvas.remove();
  }
}
