// 퀴즈 파일 읽기 · 문제 뽑기 · 채점
import { parseJSONK } from './jsonk.js';
import { checkBibleFile, SCOPES } from './quizcheck.js';

// 읽어 올 퀴즈 파일 (data/quiz/ 안)
export const QUIZ_FILES = [
  { file: 'bible.json', label: '성경 퀴즈' },
  { file: 'book.json', label: '문제집 퀴즈' },
  // 3편 준비 때 더한 범위별 문제 (data/quiz/src/*.txt → tools/quiz-build.py 로 만듦)
  { file: 'genesis.json', label: '창세기 문제' },
  { file: 'exodus.json', label: '출애굽기 문제' },
  { file: 'history.json', label: '역사서 문제' },
  { file: 'wisdom.json', label: '시편·잠언·요나·다니엘 문제' },
  { file: 'gospel.json', label: '복음서·사도행전 문제' },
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

// 난이도 ★1~5: 상대 로고스 레벨이 높을수록 별이 많아짐 (야생·길 위의 상대·관장 도우미 모두 같은 표)
//   ★     아주 쉬움   Lv.1~7    다정동·1번 길·호수공원·방주 전시관
//   ★★    쉬움        Lv.8~11   2·3번 길·금강·강가
//   ★★★   보통        Lv.12~15  정부청사·4번 길·수목원
//   ★★★★  어려움      Lv.16~19  5번 길·도서관
//   ★★★★★ 아주 어려움 Lv.20~    도서관 리더·마지막 대결
//   관장(리더)은 로고스 레벨을 그 지역보다 높여 두고, 맵 파일의 "difficulty"로 별을 정해 둠
//   (방주 한별 ★2, 강가 도윤 ★3, 정부청사 정 ★4, 수목원 솔 ★4, 도서관 하람 ★5)
export const DIFF_MAX = 5;
export const DIFF = { veryEasy: 1, easy: 2, normal: 3, hard: 4, veryHard: 5 };
export const STARS = (d) => '★'.repeat(d);
export const DIFF_NAMES = { 1: '아주 쉬움', 2: '쉬움', 3: '보통', 4: '어려움', 5: '아주 어려움' };
export const QUIZ_SECONDS = 10;   // 문제마다 제한 시간 (검색·AI로 찾아볼 틈 없이)
export const LEVEL_BANDS = [7, 11, 15, 19];   // 이 레벨까지가 ★1, ★2, ★3, ★4 (그 위는 ★5)
export function levelDifficulty(level) {
  const i = LEVEL_BANDS.findIndex((top) => level <= top);
  return i < 0 ? DIFF.veryHard : i + 1;
}
export const wildDifficulty = levelDifficulty;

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

// scope 범위('all'이면 전체)에서 한 문제 뽑기. used: 이번 전투에서 낸 문제 id 모음
//   diff: 난이도(1~5). 그 난이도 문제만 냄 (다 써서 없을 때만 가까운 난이도). 보기 순서는 섞어서 돌려줌
export function pickQuestion(scope, used, diff = 1, fallback = 'genesis') {
  const inScope = (q) => scope === 'all' || q.scope === scope;
  let pool = QUIZ.questions.filter(inScope);
  if (!pool.length) pool = QUIZ.questions.filter((q) => q.scope === fallback);
  if (!pool.length) pool = QUIZ.questions;
  if (!pool.length) return null;

  let fresh = pool.filter((q) => !used.has(q.id) && !recent.includes(q.id));
  if (!fresh.length) fresh = pool.filter((q) => !used.has(q.id));
  if (!fresh.length) { used.clear(); fresh = pool; }

  // 정한 난이도에 문제가 없으면 가까운 난이도에서
  const want = Math.min(DIFF_MAX, Math.max(1, diff));
  const order = [want, want + 1, want - 1, want + 2, want - 2, want + 3, want - 3, want + 4, want - 4]
    .filter((d) => d >= 1 && d <= DIFF_MAX);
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
