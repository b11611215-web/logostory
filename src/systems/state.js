// 게임 진행 상태 (브라우저에 저장됨 → save.js)
export const state = {
  name: '',
  gender: 'm',    // 주인공 성별: 'm' 남자, 'f' 여자
  party: [],      // 함께 다니는 로고스 (최대 3) [{ species, level, exp, hp }]
  box: [],        // 교회 「로고스 쉼터」에서 기다리는 로고스
  bag: {},        // 가방 { card: 5, bread: 3, ... }
  dex: { seen: {}, caught: {} },   // 도감: 본 로고스 / 친구가 된 로고스
  flags: {},      // 이야기 진행 표시 (예: introDone)
};

export function resetState() {
  state.name = '';
  state.gender = 'm';
  state.party = [];
  state.box = [];
  state.bag = {};
  state.dex = { seen: {}, caught: {} };
  state.flags = {};
}

// 주인공 그림 이름 (성별에 따라)
export const playerTex = () => (state.gender === 'f' ? 'chr_player_f' : 'chr_player');

// 맨 앞에서 함께 걷는 로고스
export function leadPet() {
  return state.party[0] || null;
}

export function markSeen(id) { state.dex.seen[id] = true; }
export function markCaught(id) { state.dex.seen[id] = true; state.dex.caught[id] = true; }
