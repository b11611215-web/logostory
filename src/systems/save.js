// 저장 · 불러오기 (이 브라우저 안에만 저장돼요)
import { state, resetState } from './state.js';

const KEY = 'logostory-save-v1';

export function hasSave() {
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

// pos: { map, x, y, dir } — 저장한 자리
export function saveGame(pos) {
  const data = {
    v: 1, savedAt: Date.now(), pos,
    name: state.name, gender: state.gender, party: state.party, box: state.box, bag: state.bag, dex: state.dex, flags: state.flags,
  };
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch (e) { console.error('저장 실패', e); return false; }
}

export function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    return d && d.v === 1 ? d : null;
  } catch { return null; }
}

// 불러와서 state에 넣기 → 저장한 자리 돌려줌
export function loadSave() {
  const d = readSave();
  if (!d) return null;
  resetState();
  const mons = window.GAME_DATA.monsters;
  const ok = (p) => p && mons[p.species];
  state.name = d.name || '';
  state.gender = d.gender === 'f' ? 'f' : 'm';   // 예전 저장에는 없음 → 남자
  state.party = (d.party || []).filter(ok);
  state.box = (d.box || []).filter(ok);
  state.bag = d.bag || {};
  state.dex = { seen: d.dex?.seen || {}, caught: d.dex?.caught || {} };
  state.flags = d.flags || {};
  return d.pos || { map: 'dajeong' };
}

export function savedTimeText(d) {
  const t = new Date(d.savedAt);
  return `${t.getMonth() + 1}/${t.getDate()} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}
