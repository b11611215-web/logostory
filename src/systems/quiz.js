// 퀴즈 파일 읽기 · 문제 뽑기 · 채점
import { parseJSONK } from './jsonk.js';
import { checkBibleFile, SCOPES } from './quizcheck.js';

// 읽어 올 퀴즈 파일 (data/quiz/ 안)
export const QUIZ_FILES = [
  { file: 'bible.json', label: '성경 퀴즈' },
  { file: 'book.json', label: '문제집 퀴즈' },
];

export const QUIZ = {
  questions: [],   // 쓸 수 있는 모든 문항
  problems: [],    // 파일 문제 안내 (타이틀 화면에 표시)
};

async function readJson(path) {
  const res = await fetch(`${path}?v=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path} 파일을 찾지 못했어요.`);
  const r = parseJSONK(await res.text());
  if (!r.ok) throw new Error(`${path} ${r.error.line}째 줄: ${r.error.message}`);
  return r.value;
}

export async function loadQuizzes() {
  QUIZ.questions = [];
  QUIZ.problems = [];
  const ids = new Set();
  for (const { file, label } of QUIZ_FILES) {
    try {
      const r = checkBibleFile(await readJson('data/quiz/' + file));
      for (const q of r.questions) {
        if (ids.has(q.id)) { console.warn(`[${label}] id ${q.id}가 다른 파일과 겹쳐서 뺐어요.`); continue; }
        ids.add(q.id);
        QUIZ.questions.push(q);
      }
      for (const e of r.errors) console.warn(`[${label}] ${e.where}: ${e.message}`);
      if (r.errors.length) QUIZ.problems.push(`${label} ${r.errors.length}문항에 고칠 점이 있어요`);
    } catch (e) {
      console.error(`[${label}]`, e.message);
      QUIZ.problems.push(`${label} 파일을 읽지 못했어요`);
    }
  }
}

export function countScope(scope) {
  return QUIZ.questions.filter((q) => scope === 'all' || q.scope === scope).length;
}

// 상대 로고스 레벨이 높을수록 어려운 문제가 자주 나옴 (★, ★★, ★★★ 나올 비율)
export function difficultyWeights(level) {
  if (level <= 3) return { 1: 70, 2: 25, 3: 5 };
  if (level <= 6) return { 1: 40, 2: 45, 3: 15 };
  if (level <= 10) return { 1: 20, 2: 50, 3: 30 };
  if (level <= 15) return { 1: 10, 2: 40, 3: 50 };
  return { 1: 5, 2: 30, 3: 65 };
}

// 최근에 낸 문제는 되도록 다시 내지 않음 (전투가 바뀌어도)
const recent = [];
const RECENT_MAX = 20;

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function rollDifficulty(level) {
  const w = difficultyWeights(level);
  let r = Math.random() * (w[1] + w[2] + w[3]);
  for (const d of [1, 2, 3]) { r -= w[d]; if (r < 0) return d; }
  return 1;
}

// scope 범위('all'이면 전체)에서 한 문제 뽑기. used: 이번 전투에서 낸 문제 id 모음
//   level: 상대 로고스 레벨 → 난이도를 정함. 보기 순서는 섞어서 돌려줌
export function pickQuestion(scope, used, level = 1, fallback = 'genesis') {
  const inScope = (q) => scope === 'all' || q.scope === scope;
  let pool = QUIZ.questions.filter(inScope);
  if (!pool.length) pool = QUIZ.questions.filter((q) => q.scope === fallback);
  if (!pool.length) pool = QUIZ.questions;
  if (!pool.length) return null;

  let fresh = pool.filter((q) => !used.has(q.id) && !recent.includes(q.id));
  if (!fresh.length) fresh = pool.filter((q) => !used.has(q.id));
  if (!fresh.length) { used.clear(); fresh = pool; }

  // 정한 난이도에 문제가 없으면 가까운 난이도에서
  const want = rollDifficulty(level);
  const order = [want, want + 1, want - 1, want + 2, want - 2].filter((d) => d >= 1 && d <= 3);
  let cand = [];
  for (const d of order) { cand = fresh.filter((q) => q.difficulty === d); if (cand.length) break; }

  const q = cand[Math.floor(Math.random() * cand.length)];
  used.add(q.id);
  recent.push(q.id);
  if (recent.length > Math.min(RECENT_MAX, Math.floor(pool.length / 2))) recent.shift();

  if (q.type === 'ox') return { ...q };
  const idx = shuffle(q.choices.map((_, i) => i));
  return { ...q, choices: idx.map((i) => q.choices[i]), answer: idx.indexOf(q.answer) };
}

export function scopeLabel(scope) { return scope === 'all' ? '성경 전체' : SCOPES[scope] || scope; }

// 정답 글자 (오답일 때 보여 주기)
export function answerText(q) {
  if (q.type === 'ox') return q.answer ? 'O' : 'X';
  return q.choices[q.answer];
}
