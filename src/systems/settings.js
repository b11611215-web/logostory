// 설정 (저장 기록과 따로, 이 브라우저에 보관)
const KEY = 'logostory-settings-v1';

export const SETTINGS = {
  music: 2,        // 배경음 크기 0 끄기 · 1 작게 · 2 보통 · 3 크게
  sfx: true,       // 효과음
  textSpeed: 0,    // 글자 속도 0 보통 · 1 빠르게 · 2 아주 빠르게
  view3d: false,   // 걷는 화면 3D (false = 2D)
};

try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 처음 */ }

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(SETTINGS)); } catch { /* 비공개 모드 */ }
}

export const TEXT_SPEEDS = [45, 80, 160];   // 1초에 나오는 글자 수
