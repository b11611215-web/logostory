// 8비트 소리: 배경음과 효과음을 모두 코드로 만들어요 (소리 파일 없음, 모든 선율은 직접 만든 곡)
//   악보 쓰는 법: '음이름옥타브:박자'를 띄어 쓰기. 예) 'C5:1 E5:0.5 -:1'  ( - 는 쉼표, b는 플랫, #은 샵 )
import { SETTINGS } from './settings.js';

const MUSIC_VOL = [0, 0.05, 0.1, 0.16];
let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;

// 브라우저는 사용자가 한 번 누르거나 터치해야 소리를 낼 수 있어요
export function setupAudio() {
  const unlock = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.22; sfxBus.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      applyVolume();
      if (wanted) { const w = wanted; wanted = null; playMusic(w); }
    }
    if (ctx.state === 'suspended') ctx.resume();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  // 다른 앱으로 가면 조용히
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
}

// 지금 상태 (확인용)
export function audioInfo() {
  return { ready: !!ctx, state: ctx?.state, music: current?.key || null };
}

export function applyVolume() {
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(MUSIC_VOL[SETTINGS.music] ?? 0.1, ctx.currentTime, 0.05);
}

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(name) {
  const m = name.match(/^([A-G])([#b]?)(\d)$/);
  if (!m) return 0;
  const n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}
function parse(str) {
  return str.trim().split(/\s+/).filter((t) => t !== '|').map((t) => {
    const [n, b] = t.split(':');
    return { f: n === '-' ? 0 : n === 'x' ? -1 : freq(n), beats: +(b || 1) };
  });
}
// 베이스: 마디마다 뿌리음 두 옥타브를 번갈아 (roots: 'E2 E2 C2 D2 …')
function bassLine(roots, per = 4, step = 1) {
  return roots.split(' ').map((r) => {
    const up = r.replace(/\d/, (d) => +d + 1);
    let s = '';
    for (let i = 0; i < per / step; i++) s += `${i % 2 ? up : r}:${step} `;
    return s;
  }).join('');
}
const hats = (bars) => 'x:0.5 -:0.5 '.repeat(bars * 4);

// ---------- 곡 목록 ----------
const SONGS = {
  title: { bpm: 96, tracks: [
    { wave: 'square', vol: 0.5, notes: 'E5:1 G5:1 C6:2 B5:1 G5:1 A5:2 F5:1 A5:1 G5:1 E5:1 D5:2 -:2 E5:1 G5:1 C6:2 D6:1 C6:1 B5:1 A5:1 G5:2 E5:1 D5:1 C5:3 -:1' },
    { wave: 'triangle', vol: 0.9, notes: 'C3:4 A2:4 F2:4 G2:4 C3:4 E3:4 F3:2 G3:2 C3:4' },
  ] },
  town: { bpm: 112, tracks: [
    { wave: 'triangle', vol: 0.9, notes: 'G4:1 C5:1 E5:1 G5:1 F5:2 E5:1 D5:1 E5:1 C5:1 D5:1 B4:1 C5:4 A4:1 C5:1 F5:1 A5:1 G5:2 E5:1 C5:1 D5:1 E5:1 F5:1 D5:1 C5:4' },
    { wave: 'square', vol: 0.25, notes: 'C3:2 G3:2 F3:2 G3:2 C3:2 G2:2 C3:4 F3:2 C3:2 E3:2 A2:2 G2:2 G3:2 C3:4' },
  ] },
  field: { bpm: 120, tracks: [
    { wave: 'square', vol: 0.4, notes: 'A4:1 C5:1 E5:2 D5:1 C5:1 B4:2 C5:1 E5:1 A5:2 G5:1 E5:1 -:2 F5:1 E5:1 D5:2 E5:1 C5:1 A4:2 B4:1 C5:1 D5:1 E5:1 A4:4' },
    { wave: 'triangle', vol: 0.9, notes: 'A2:2 E3:2 G2:2 D3:2 A2:2 E3:2 C3:2 G2:2 F2:2 C3:2 G2:2 D3:2 E2:2 B2:2 A2:4' },
  ] },
  battle: { bpm: 150, tracks: [
    { wave: 'square', vol: 0.45, notes: 'E5:0.5 E5:0.5 G5:0.5 E5:0.5 B5:1 A5:1 G5:0.5 F#5:0.5 E5:1 D5:1 E5:1 C5:0.5 E5:0.5 G5:1 F#5:1 D5:1 E5:2 B4:1 D5:1 E5:0.5 E5:0.5 G5:0.5 E5:0.5 B5:1 C6:1 B5:0.5 A5:0.5 G5:1 F#5:1 G5:1 A5:0.5 G5:0.5 F#5:1 E5:1 D#5:1 E5:3 -:1' },
    { wave: 'triangle', vol: 1, notes: bassLine('E2 E2 C2 D2 E2 C2 A2 B2') },
    { wave: 'noise', vol: 0.18, notes: hats(8) },
  ] },
  leader: { bpm: 160, tracks: [
    { wave: 'square', vol: 0.45, notes: 'D5:0.5 F5:0.5 A5:1 G5:0.5 F5:0.5 E5:1 F5:0.5 E5:0.5 D5:1 C5:1 A4:1 Bb4:0.5 D5:0.5 F5:1 E5:0.5 D5:0.5 C#5:1 D5:2 A4:2 D5:0.5 F5:0.5 A5:1 Bb5:1 A5:1 G5:0.5 F5:0.5 E5:1 F5:1 G5:1 A5:0.5 G5:0.5 F5:1 E5:1 C#5:1 D5:3 -:1' },
    { wave: 'triangle', vol: 1, notes: bassLine('D2 D2 Bb1 A1 D2 C2 A1 D2', 4, 0.5) },
    { wave: 'noise', vol: 0.2, notes: hats(8) },
  ] },
  church: { bpm: 76, tracks: [
    { wave: 'triangle', vol: 0.9, notes: 'F4:2 A4:1 C5:1 D5:2 C5:2 A4:1 Bb4:1 C5:1 A4:1 G4:4 F4:2 A4:1 C5:1 F5:2 E5:1 D5:1 C5:2 A4:1 G4:1 F4:4' },
    { wave: 'triangle', vol: 0.6, notes: 'F3:4 Bb2:4 F3:4 C3:4 F3:4 Bb2:4 C3:4 F2:4' },
  ] },
  night: { bpm: 84, tracks: [
    { wave: 'triangle', vol: 0.8, notes: 'C6:1 G5:1 E5:1 G5:1 A5:2 G5:2 F5:1 E5:1 D5:1 E5:1 C5:4 C6:1 G5:1 E5:1 G5:1 A5:1 B5:1 C6:2 D6:1 C6:1 B5:1 D6:1 C6:4' },
    { wave: 'triangle', vol: 0.6, notes: 'C3:4 F3:4 G3:4 C3:4 A2:4 F2:4 G2:4 C3:4' },
  ] },
  evolve: { bpm: 140, tracks: [
    { wave: 'square', vol: 0.35, notes: 'C5:0.5 E5:0.5 G5:0.5 E5:0.5 D5:0.5 F5:0.5 A5:0.5 F5:0.5 E5:0.5 G5:0.5 B5:0.5 G5:0.5 F5:0.5 A5:0.5 C6:0.5 A5:0.5' },
    { wave: 'triangle', vol: 0.8, notes: 'C3:2 D3:2 E3:2 F3:2' },
  ] },
};
// 한 번만 울리는 짧은 곡
const JINGLES = {
  victory: { bpm: 150, tracks: [
    { wave: 'square', vol: 0.45, notes: 'C5:0.5 E5:0.5 G5:0.5 C6:1.5 -:0.5 A5:0.5 B5:0.5 C6:2' },
    { wave: 'triangle', vol: 0.9, notes: 'C3:2 F3:1 G3:1 C3:2' },
  ] },
  levelup: { bpm: 180, tracks: [{ wave: 'square', vol: 0.4, notes: 'G5:0.5 C6:0.5 E6:0.5 G6:1.5' }] },
  heal: { bpm: 130, tracks: [
    { wave: 'triangle', vol: 0.9, notes: 'C5:0.5 E5:0.5 G5:0.5 C6:0.5 G5:0.5 C6:1.5' },
    { wave: 'square', vol: 0.15, notes: 'E4:1 G4:1 E5:2' },
  ] },
  badge: { bpm: 140, tracks: [
    { wave: 'square', vol: 0.45, notes: 'G4:0.5 C5:0.5 E5:0.5 G5:1 E5:0.5 G5:0.5 C6:3' },
    { wave: 'triangle', vol: 0.9, notes: 'C3:1 E3:1 G3:1 C3:3' },
  ] },
  evolved: { bpm: 150, tracks: [{ wave: 'square', vol: 0.45, notes: 'C5:0.5 G5:0.5 E5:0.5 C6:0.5 D6:0.5 E6:2' }] },
};

// ---------- 음 하나 내기 ----------
function voice(wave, f, t, dur, vol, out) {
  if (f === 0) return;
  const g = ctx.createGain();
  g.connect(out);
  if (wave === 'noise' || f < 0) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6000;
    s.connect(hp); hp.connect(g);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.start(t); s.stop(t + 0.06);
    return;
  }
  const o = ctx.createOscillator();
  o.type = wave; o.frequency.value = f;
  o.connect(g);
  const end = t + Math.max(0.04, dur * 0.9);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.setValueAtTime(vol, end - 0.03);
  g.gain.linearRampToValueAtTime(0, end);
  o.start(t); o.stop(end + 0.01);
}

// ---------- 배경음 (앞을 조금씩 미리 예약하며 반복) ----------
let current = null, wanted = null, timer = null;

export function playMusic(key) {
  if (!SONGS[key]) key = null;
  if (jingleTimer) { clearTimeout(jingleTimer); jingleTimer = null; resumeKey = null; }
  if (!ctx) { wanted = key; return; }
  if (current && current.key === key) return;
  stopMusic();
  if (!key) return;
  const song = SONGS[key];
  const spb = 60 / song.bpm;
  const start = ctx.currentTime + 0.08;
  current = {
    key, spb,
    tracks: song.tracks.map((tr) => {
      const notes = parse(tr.notes);
      return { tr, notes, i: 0, t: start, len: notes.reduce((s, n) => s + n.beats, 0) * spb };
    }),
  };
  const tick = () => {
    if (!current) return;
    const ahead = ctx.currentTime + 0.25;
    for (const k of current.tracks) {
      while (k.t < ahead) {
        const n = k.notes[k.i];
        voice(k.tr.wave, n.f, k.t, n.beats * spb, k.tr.vol, musicBus);
        k.t += n.beats * spb;
        k.i = (k.i + 1) % k.notes.length;
      }
    }
  };
  tick();
  timer = setInterval(tick, 60);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
  current = null;
}

// 짧은 곡 (승리·레벨업 등). 배경음을 잠시 멈추고 울린 뒤
//   after: 이어서 틀 곡 (생략하면 하던 곡으로 돌아가고, false면 조용히)
let jingleTimer = null, resumeKey = null;
export function playJingle(key, after) {
  if (!ctx) return;
  const j = JINGLES[key];
  if (!j) return;
  const back = after !== undefined ? after : current ? current.key : resumeKey;
  resumeKey = back;
  stopMusic();
  if (jingleTimer) clearTimeout(jingleTimer);
  const vol = SETTINGS.sfx ? 0.2 : SETTINGS.music ? MUSIC_VOL[SETTINGS.music] * 1.5 : 0;
  let longest = 0;
  if (vol > 0) {
    const out = ctx.createGain(); out.gain.value = vol; out.connect(master);
    const spb = 60 / j.bpm;
    for (const tr of j.tracks) {
      let t = ctx.currentTime + 0.05;
      for (const n of parse(tr.notes)) { voice(tr.wave, n.f, t, n.beats * spb, tr.vol, out); t += n.beats * spb; }
      longest = Math.max(longest, t - ctx.currentTime);
    }
  }
  jingleTimer = setTimeout(() => { jingleTimer = null; resumeKey = null; if (back) playMusic(back); }, longest * 1000 + 150);
}

// ---------- 효과음 ----------
let lastBlip = 0;
export function sfx(name) {
  if (!ctx || !SETTINGS.sfx) return;
  const t = ctx.currentTime;
  const tone = (wave, f, at, dur, vol = 0.6) => voice(wave, f, t + at, dur, vol, sfxBus);
  const slide = (wave, f0, f1, dur, vol = 0.6) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
  };
  const noise = (dur, vol = 0.5, cut = 1200) => {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(lp); lp.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + dur);
  };
  switch (name) {
    case 'blip': if (t - lastBlip < 0.06) return; lastBlip = t; tone('square', 880, 0, 0.025, 0.25); break;
    case 'cursor': tone('square', 1320, 0, 0.03, 0.35); break;
    case 'jump': slide('square', 330, 880, 0.14, 0.4); break;
    case 'select': tone('square', 990, 0, 0.04, 0.4); tone('square', 1480, 0.05, 0.06, 0.4); break;
    case 'cancel': tone('square', 660, 0, 0.05, 0.35); tone('square', 440, 0.05, 0.06, 0.35); break;
    case 'correct': tone('square', 1047, 0, 0.08); tone('square', 1568, 0.09, 0.18); break;
    case 'wrong': slide('square', 300, 140, 0.35, 0.5); break;
    case 'combo': [1047, 1319, 1568, 2093].forEach((f, i) => tone('square', f, i * 0.05, 0.06, 0.45)); break;
    case 'hit': noise(0.15, 0.8, 1800); slide('square', 220, 80, 0.12, 0.4); break;
    case 'faint': slide('triangle', 600, 90, 0.6, 0.8); break;
    case 'encounter': [0, 0.07, 0.14].forEach((d, i) => tone('square', 1200 + i * 300, d, 0.05, 0.5)); break;
    case 'door': noise(0.12, 0.4, 600); tone('triangle', 330, 0.05, 0.1, 0.6); break;
    case 'throw': slide('square', 400, 1200, 0.25, 0.35); break;
    case 'wobble': tone('triangle', 520, 0, 0.08, 0.8); tone('triangle', 420, 0.1, 0.08, 0.8); break;
    case 'inviteOk': [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, i * 0.08, 0.1, 0.45)); break;
    case 'inviteFail': slide('square', 800, 300, 0.25, 0.4); break;
    case 'run': [600, 500, 400].forEach((f, i) => tone('square', f, i * 0.05, 0.05, 0.35)); break;
    case 'save': tone('triangle', 784, 0, 0.1, 0.8); tone('triangle', 1175, 0.12, 0.2, 0.8); break;
    case 'item': tone('triangle', 660, 0, 0.08, 0.8); tone('triangle', 990, 0.09, 0.15, 0.8); break;
    case 'bump': tone('square', 110, 0, 0.05, 0.4); break;
    default: break;
  }
}
