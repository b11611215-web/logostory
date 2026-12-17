// 게임 시작점
import { WIDTH, HEIGHT, FONT } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { NameScene } from './scenes/NameScene.js';
import { FieldScene } from './scenes/FieldScene.js';
import { StarterScene } from './scenes/StarterScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { loadQuizzes } from './systems/quiz.js';
import { setupTouch } from './systems/touch.js';
import { setupAudio } from './systems/audio.js';

// 스마트폰이면 화면 아래(가로 화면이면 양옆)에 터치 버튼을 만듦
setupTouch();
setupAudio();

// 픽셀 폰트를 먼저 불러온 뒤 게임을 시작 (안 그러면 글씨가 기본 글꼴로 나옴)
try {
  await document.fonts.load(`12px ${FONT}`, '가');
} catch (e) {
  console.warn('폰트를 불러오지 못했어요', e);
}

// 퀴즈 파일 읽기 (퀴즈 파일에 실수가 있어도 게임은 켜지고, 타이틀에 안내가 나옴)
await loadQuizzes();

window.game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: '#14141c',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, TitleScene, NameScene, FieldScene, StarterScene, BattleScene, MenuScene, EndingScene],
});
