// 시작 준비: 데이터(JSON) 읽기 + 픽셀아트 그림 만들기
import { MAPS } from '../config.js';
import { registerSheet } from '../art/util.js';
import { buildTileset, T } from '../art/tiles.js';
import { buildDecor, buildBuildings } from '../art/structures.js';
import { buildCharacterSheet, LOOKS } from '../art/characters.js';
import { buildPetSheet, PET_IDS } from '../art/pets.js';
import { buildTitleBg } from '../art/title.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const v = '?v=' + Date.now(); // 고친 파일이 바로 반영되도록 매번 새로 읽기
    for (const id of MAPS) this.load.json('map_' + id, `data/maps/${id}.json${v}`);
    this.load.json('monsters', 'data/monsters.json' + v);
    this.load.json('regions', 'data/regions.json' + v);
    this.load.on('loaderror', (file) => {
      showError(`파일을 읽지 못했어요: ${file.src}\n'시작하기' 파일로 게임을 열었는지 확인해 주세요.`);
    });
  }

  create() {
    window.GAME_DATA = { monsters: this.cache.json.get('monsters').monsters,
                         starters: this.cache.json.get('monsters').starters,
                         regions: this.cache.json.get('regions') };

    const tiles = buildTileset();
    registerSheet(this, 'tiles', tiles);
    // 수풀 덮개: 수풀 타일의 아래 6줄을 잘라 캐릭터 앞에 한 번 더 그림 (FieldScene의 FRONT_H와 같게)
    for (const [k, t] of [['front_tall', T.TALL], ['front_reed', T.REED]]) {
      const cv = document.createElement('canvas'); cv.width = 16; cv.height = 6;
      cv.getContext('2d').drawImage(tiles, t * 16, 10, 16, 6, 0, 0, 16, 6);
      registerSheet(this, k, cv);
    }
    for (const [k, cv] of Object.entries(buildDecor())) registerSheet(this, 'deco_' + k, cv);
    for (const [k, cv] of Object.entries(buildBuildings())) registerSheet(this, 'bld_' + k, cv);
    for (const id of Object.keys(LOOKS)) registerSheet(this, 'chr_' + id, buildCharacterSheet(id), 16, 16);
    for (const id of PET_IDS) registerSheet(this, 'pet_' + id, buildPetSheet(id), 16, 16);
    registerSheet(this, 'title_bg', buildTitleBg());

    document.getElementById('loading')?.remove();
    this.scene.start('Title');
  }
}

function showError(msg) {
  const el = document.getElementById('loading');
  if (el) { el.textContent = msg; el.classList.add('error'); }
}
