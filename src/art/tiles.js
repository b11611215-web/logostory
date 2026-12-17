// 16×16 타일셋. 각 타일을 코드로 그립니다.
import { makeCanvas, painter, rngFrom } from './util.js';

// 타일 번호 (맵 글자 → 타일 번호 변환은 src/world/legend.js)
export const T = {
  GRASS: 0, GRASS2: 1, FLOWERS: 2, TALL: 3, ROAD: 4, ROAD_DASH: 5, SIDEWALK: 6,
  CROSS: 7, DIRT: 8, WATER: 9, PLAZA: 10, FENCE: 11, FLOWERBED: 12, HEDGE: 13,
  FLOOR: 14, WALL: 15, WALL_WIN: 16, WALL_CROSS: 17, CARPET: 18, PEW: 19,
  PULPIT: 20, PULPIT2: 21, MAT: 22, SHELF: 23, PLANT: 24, TABLE: 25, PIANO: 26, VOID: 27,
  STAGE: 28, MOSS: 29, SCREEN: 30, DRUM: 31, LIGHT_WALL: 32,
  DECK: 33, REED: 34, STONE: 35, SAND: 36,
};
export const TILE_COUNT = 37;

const C = {
  grass: '#7cc46c', grassD: '#62ad55', grassL: '#9bd884',
  tall: '#4f9c48', tallD: '#2f7232', tallL: '#79c766',
  road: '#5f626b', roadD: '#565961', roadL: '#6b6e77', line: '#f3efe2',
  walk: '#d8b89d', walkD: '#bb9a80', walkL: '#e6cbb3',
  dirt: '#dcc18e', dirtD: '#c6a870', dirtL: '#ead6aa',
  water: '#4b8ed6', waterD: '#3d7cc2', waterL: '#8cc3f2',
  plaza: '#cfa585', plazaD: '#b2876a',
  wood: '#a8703e', woodD: '#7d4f2a', woodL: '#c48b55',
  hedge: '#3f8a3a', hedgeD: '#2f6b2c', hedgeL: '#5aae4f',
  floor: '#c9965f', floorD: '#a97845',
  wall: '#efe5cf', wallD: '#ded1b5', wain: '#b07f52', wainD: '#8a5f3a',
  carpet: '#8a8d94', carpetD: '#7a7d84', carpetL: '#9a9da4', gold: '#e0b040',
  brick: '#f4f3ef', brickD: '#d4d2cc', brickH: '#b8b5ae',
  oak: '#d8b07a', oakD: '#b88c55', oakL: '#ecc994', stage: '#c49a64', stageD: '#9c7446',
};

function grass(p, r) {
  p(0, 0, 16, 16, C.grass);
  for (let i = 0; i < 9; i++) p(Math.floor(r() * 16), Math.floor(r() * 16), 1, 1, i % 2 ? C.grassD : C.grassL);
}
function tuft(p, x, y) {
  p(x, y + 1, 1, 2, C.grassD); p(x + 1, y, 1, 3, C.grassD); p(x + 2, y + 1, 1, 2, C.grassD);
}
function road(p, r) {
  p(0, 0, 16, 16, C.road);
  for (let i = 0; i < 10; i++) p(Math.floor(r() * 16), Math.floor(r() * 16), 1, 1, i % 2 ? C.roadD : C.roadL);
}
// 본당 바닥: 밝은 회베이지 카펫 타일
function floor(p) {
  p(0, 0, 16, 16, '#c9c3b8');
  for (const [x, y] of [[2, 3], [9, 1], [13, 7], [5, 10], [11, 13], [1, 14]]) p(x, y, 1, 1, '#b8b2a6');
  for (const [x, y] of [[6, 5], [14, 2], [3, 12]]) p(x, y, 1, 1, '#d6d1c7');
  p(0, 15, 16, 1, '#bdb7ab'); p(15, 0, 1, 16, '#bdb7ab');
}
// 본당 벽: 하얀 구멍 벽돌 (벽돌 사이사이 구멍이 뚫린 모양)
function wall(p) {
  p(0, 0, 16, 16, C.brick);
  for (let r = 0; r < 4; r++) {
    const y = r * 4;
    p(0, y + 3, 16, 1, C.brickD);
    for (let x = (r % 2 ? 2 : 6); x < 16; x += 8) { p(x, y, 2, 3, C.brickH); p(x, y, 2, 1, '#9a978f'); }
    for (let x = (r % 2 ? 0 : 4); x < 16; x += 8) p(x, y, 1, 3, C.brickD);
  }
  p(0, 15, 16, 1, '#c8c5bd');
}

const draw = {
  [T.GRASS]: grass,
  [T.GRASS2]: (p, r) => { grass(p, r); tuft(p, 2, 8); tuft(p, 10, 3); },
  [T.FLOWERS]: (p, r) => {
    grass(p, r);
    const fl = [[3, 3, '#ffffff'], [10, 5, '#ff7a8a'], [5, 11, '#ffe066'], [12, 12, '#ffffff']];
    for (const [x, y, c] of fl) {
      p(x - 1, y, 3, 1, c); p(x, y - 1, 1, 3, c); p(x, y, 1, 1, '#f2b233');
    }
  },
  [T.TALL]: (p) => {
    p(0, 0, 16, 16, C.tall);
    for (const [cx, cy] of [[0, 1], [8, 1], [4, 9], [12, 9], [-4, 9]]) {
      [[0, 5], [2, 6], [4, 5], [6, 6]].forEach(([o, h]) => {
        p(cx + o, cy + 6 - h, 1, h, C.tallD);
        p(cx + o, cy + 6 - h, 1, 1, C.tallL);
      });
      p(cx, cy + 6, 8, 1, C.tallD);
    }
  },
  [T.ROAD]: road,
  [T.ROAD_DASH]: (p, r) => { road(p, r); p(2, 7, 12, 2, C.line); },
  [T.SIDEWALK]: (p) => {
    p(0, 0, 16, 16, C.walk);
    p(0, 0, 15, 1, C.walkL); p(0, 8, 7, 1, C.walkL); p(8, 8, 7, 1, C.walkL);
    p(0, 7, 16, 1, C.walkD); p(0, 15, 16, 1, C.walkD);
    p(15, 0, 1, 7, C.walkD); p(7, 8, 1, 7, C.walkD);
  },
  [T.CROSS]: (p, r) => { road(p, r); p(0, 2, 16, 4, C.line); p(0, 10, 16, 4, C.line); },
  [T.DIRT]: (p, r) => {
    p(0, 0, 16, 16, C.dirt);
    for (let i = 0; i < 10; i++) p(Math.floor(r() * 16), Math.floor(r() * 16), 1, 1, i % 2 ? C.dirtD : C.dirtL);
  },
  [T.WATER]: (p) => {
    p(0, 0, 16, 16, C.water);
    p(2, 3, 5, 1, C.waterL); p(9, 8, 5, 1, C.waterL); p(3, 13, 4, 1, C.waterL);
    p(11, 2, 2, 1, C.waterD); p(6, 9, 2, 1, C.waterD); p(12, 13, 3, 1, C.waterD);
  },
  [T.PLAZA]: (p) => {
    p(0, 0, 16, 16, C.plaza);
    for (let b = 0; b < 4; b++) {
      const y0 = b * 4;
      p(0, y0 + 3, 16, 1, C.plazaD);
      for (let x = b % 2 ? 4 : 0; x < 16; x += 8) p(x, y0, 1, 3, C.plazaD);
    }
  },
  [T.FENCE]: (p, r) => {
    grass(p, r);
    p(0, 5, 16, 2, C.wood); p(0, 10, 16, 2, C.wood);
    p(0, 7, 16, 1, C.woodD); p(0, 12, 16, 1, C.woodD);
    for (const x of [2, 11]) { p(x, 3, 3, 11, C.woodD); p(x, 3, 3, 1, C.woodL); p(x, 3, 1, 11, C.wood); }
  },
  [T.FLOWERBED]: (p) => {
    p(0, 0, 16, 16, '#9a9a9a'); p(0, 15, 16, 1, '#7a7a7a');
    p(1, 1, 14, 13, '#6b4a32');
    const fl = [[3, 3, '#ff6b7a'], [8, 4, '#ffe066'], [12, 3, '#ffffff'], [4, 9, '#ffe066'], [9, 10, '#ff9ad1'], [12, 9, '#ff6b7a']];
    for (const [x, y, c] of fl) { p(x, y + 2, 1, 2, '#3f8a3a'); p(x - 1, y, 3, 2, c); }
  },
  [T.HEDGE]: (p, r) => {
    p(0, 0, 16, 16, C.hedge);
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(r() * 15), y = Math.floor(r() * 15);
      p(x, y, 2, 1, C.hedgeL); p(x, y + 1, 1, 1, C.hedgeD);
    }
    p(0, 15, 16, 1, C.hedgeD);
  },
  [T.FLOOR]: floor,
  [T.WALL]: wall,
  [T.WALL_WIN]: (p) => {
    wall(p);
    p(3, 0, 10, 10, '#5a3c24');
    p(4, 1, 4, 4, '#4f7fd6'); p(8, 1, 4, 4, '#e8c040');
    p(4, 5, 4, 4, '#d6504f'); p(8, 5, 4, 4, '#58b060');
    p(4, 1, 1, 1, '#5a3c24'); p(11, 1, 1, 1, '#5a3c24');
    p(5, 2, 1, 1, '#a8c8ff'); p(9, 2, 1, 1, '#fff2a8');
  },
  // 벽에 붙은 작고 단순한 나무 십자가
  [T.WALL_CROSS]: (p) => {
    wall(p);
    p(7, 2, 2, 11, '#3a2a20'); p(4, 5, 8, 2, '#3a2a20');
    p(7, 2, 1, 11, '#5a4434'); p(4, 5, 8, 1, '#5a4434');
  },
  // 가운데 통로: 회색 카펫
  [T.CARPET]: (p) => {
    p(0, 0, 16, 16, C.carpet);
    for (const [x, y] of [[3, 2], [11, 5], [6, 9], [13, 12], [2, 13], [9, 1]]) p(x, y, 1, 1, C.carpetD);
    for (const [x, y] of [[8, 4], [4, 7], [12, 10], [7, 14]]) p(x, y, 1, 1, C.carpetL);
    p(0, 0, 1, 16, C.carpetD); p(15, 0, 1, 16, C.carpetD);
  },
  // 밝은 나무 장의자 (등받이가 위쪽)
  [T.PEW]: (p) => {
    floor(p);
    p(0, 2, 16, 4, C.oakD); p(0, 2, 16, 1, C.oakL);           // 등받이
    p(0, 6, 16, 6, C.oak); p(0, 6, 16, 1, C.oakL);            // 앉는 곳
    p(0, 12, 16, 1, C.oakD); p(0, 13, 16, 1, '#8a6238');
  },
  // 강단(나무 단) 위 설교대
  [T.PULPIT]: (p) => {
    p(0, 0, 16, 16, C.stage); for (const y of [4, 9, 14]) p(0, y, 16, 1, C.stageD);
    p(0, 15, 16, 1, '#7a5634');
    p(3, 1, 10, 13, '#8a6238'); p(3, 1, 10, 2, '#a87a48'); p(4, 4, 8, 8, '#9a6e40');
    p(7, 6, 2, 4, '#f4f3ef'); p(6, 7, 4, 1, '#f4f3ef');
  },
  // 낮은 나무 강단
  [T.PULPIT2]: (p) => {
    p(0, 0, 16, 16, C.stage);
    for (const y of [4, 9, 14]) p(0, y, 16, 1, C.stageD);
    p(5, 0, 1, 4, C.stageD); p(12, 5, 1, 4, C.stageD); p(3, 10, 1, 4, C.stageD);
    p(0, 15, 16, 1, '#7a5634');
  },
  [T.MAT]: (p) => {
    floor(p);
    p(1, 2, 14, 12, '#7a2f2f'); p(2, 3, 12, 10, '#a94444');
    for (const y of [5, 8, 11]) p(3, y, 10, 1, '#c86060');
  },
  [T.SHELF]: (p, r) => {
    p(0, 0, 16, 16, '#6b4026'); p(1, 1, 14, 6, '#3a2214'); p(1, 9, 14, 6, '#3a2214');
    const cols = ['#c84a4a', '#4a7ac8', '#e0b040', '#58a05a', '#a060c0', '#e8e0d0'];
    for (const y0 of [1, 9]) {
      for (let x = 1; x < 15; x += 2) {
        const h = 4 + Math.floor(r() * 3);
        p(x, y0 + 6 - h, 2, h, cols[Math.floor(r() * cols.length)]);
      }
    }
  },
  [T.PLANT]: (p) => {
    floor(p);
    p(5, 10, 6, 5, '#c0623a'); p(5, 10, 6, 1, '#d87a4f');
    p(3, 2, 10, 8, '#3f9a48'); p(2, 4, 12, 4, '#3f9a48');
    p(5, 3, 2, 2, '#62c06a'); p(9, 5, 2, 2, '#62c06a'); p(4, 7, 2, 1, '#2f7a38'); p(10, 8, 2, 1, '#2f7a38');
  },
  [T.TABLE]: (p) => {
    floor(p);
    p(1, 3, 14, 10, '#9a6236'); p(1, 3, 14, 2, '#b8794a'); p(1, 12, 14, 1, '#6e4024');
    p(4, 6, 4, 3, '#f4f4f4'); p(9, 7, 3, 2, '#7aa8d8');
  },
  [T.PIANO]: (p) => {
    draw[T.PULPIT2](p);
    p(0, 1, 16, 13, '#1e1e24'); p(0, 1, 16, 2, '#3a3a46');
    p(1, 9, 14, 4, '#f4f4f4');
    for (const x of [2, 4, 7, 9, 11]) p(x, 9, 1, 2, '#1e1e24');
  },
  [T.VOID]: (p) => p(0, 0, 16, 16, '#14141c'),
  // 강단 바닥(설교대 없는 버전)
  [T.STAGE]: (p) => draw[T.PULPIT2](p),
  // 초록 이끼 벽 (스크린 아래)
  [T.MOSS]: (p, r) => {
    p(0, 0, 16, 16, '#4f8a3a');
    for (let i = 0; i < 26; i++) p(Math.floor(r() * 15), Math.floor(r() * 15), 2, 1, i % 3 ? '#3c7030' : '#76b052');
    p(0, 0, 16, 1, '#2f2f34'); p(0, 15, 16, 1, '#2f5a26');
  },
  // 검은 스크린
  [T.SCREEN]: (p) => {
    p(0, 0, 16, 16, '#1c1c22'); p(0, 1, 16, 13, '#2a2c36');
    p(2, 3, 5, 1, '#3c4050'); p(0, 14, 16, 2, '#1c1c22');
  },
  // 드럼 세트 (강단 위)
  [T.DRUM]: (p) => {
    draw[T.PULPIT2](p);
    p(4, 7, 8, 7, '#c8c8cc'); p(4, 7, 8, 2, '#f0f0f0'); p(5, 9, 6, 4, '#b03838');
    p(1, 4, 4, 2, '#e0c040'); p(2, 6, 1, 6, '#888'); p(11, 3, 4, 2, '#e0c040'); p(13, 5, 1, 7, '#888');
    p(1, 9, 3, 3, '#d8d8dc'); p(12, 9, 3, 3, '#d8d8dc');
  },
  // 조명 레일·스피커가 달린 벽
  // 나무 데크 (호수 산책로·다리)
  [T.DECK]: (p) => {
    p(0, 0, 16, 16, C.oak);
    for (let y = 0; y < 16; y += 4) { p(0, y + 3, 16, 1, C.oakD); p(0, y, 16, 1, C.oakL); }
    p(3, 1, 1, 1, C.oakD); p(11, 5, 1, 1, C.oakD); p(6, 9, 1, 1, C.oakD); p(13, 13, 1, 1, C.oakD);
  },
  // 억새밭 (금강변, 수풀처럼 로고스가 나옴)
  [T.REED]: (p) => {
    p(0, 0, 16, 16, '#c8bc84');
    for (const [cx, cy] of [[1, 1], [9, 1], [5, 9], [13, 9], [-3, 9]]) {
      [[0, 6], [2, 7], [4, 6]].forEach(([o, h]) => {
        p(cx + o, cy + 7 - h, 1, h, '#a8985e');
        p(cx + o - 1, cy + 7 - h, 2, 2, '#f2ead0');
      });
      p(cx, cy + 7, 6, 1, '#8a7c48');
    }
  },
  // 돌길 (수목원·전통정원)
  [T.STONE]: (p, r) => {
    grass(p, r);
    for (const [x, y, w, h] of [[1, 1, 6, 5], [9, 1, 6, 6], [1, 8, 7, 7], [10, 9, 5, 6]]) {
      p(x, y, w, h, '#a8a49a'); p(x, y, w, 1, '#c8c4b8'); p(x, y + h - 1, w, 1, '#86827a');
    }
  },
  // 모래 (강변·물놀이섬)
  [T.SAND]: (p, r) => {
    p(0, 0, 16, 16, '#ecd9a4');
    for (let i = 0; i < 9; i++) p(Math.floor(r() * 16), Math.floor(r() * 16), 1, 1, i % 2 ? '#d6c088' : '#f8ecc4');
  },
  [T.LIGHT_WALL]: (p) => {
    wall(p);
    p(0, 1, 16, 2, '#2a2a30');
    p(3, 3, 3, 3, '#2a2a30'); p(4, 5, 1, 1, '#ffe8a0');
    p(10, 3, 3, 3, '#2a2a30'); p(11, 5, 1, 1, '#ffe8a0');
  },
};

export function buildTileset() {
  const { c, x } = makeCanvas(TILE_COUNT * 16, 16);
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = painter(x, i * 16, 0, 16, 16);
    draw[i](p, rngFrom(1000 + i * 7));
  }
  return c;
}
