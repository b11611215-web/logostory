// 퀴즈 문항 검사: 게임과 검사 도구(tools/quiz-check.html)가 함께 씀
//   잘못된 문항은 빼고, 고칠 점을 한국어로 알려 줌
export const SCOPES = {
  genesis: '창세기',
  exodus: '출애굽기',
  history: '역사서',
  wisdom: '시편·잠언·요나·다니엘',
  gospel: '복음서·사도행전',
};
export const TYPE_NAMES = { choice: '4지선다', ox: 'OX', blank: '빈칸' };
const TYPE_ALIAS = {
  choice: 'choice', '4지선다': 'choice', '객관식': 'choice', '선택': 'choice',
  ox: 'ox', OX: 'ox', 'O/X': 'ox', 'ㅇㅅ': 'ox',
  blank: 'blank', '빈칸': 'blank', '빈칸채우기': 'blank', '빈칸 채우기': 'blank',
};
export const LIMITS = { question: 66, choice: 10 }; // 전투 화면에 들어가는 대략적인 글자 수

// list: 문항 배열, opts: { file: '파일 이름', scope: 범위 기본값, needRef: 근거 장절 필수 여부 }
export function checkQuestions(list, opts = {}) {
  const errors = [], warnings = [], questions = [];
  if (!Array.isArray(list)) {
    errors.push({ where: opts.file || '', message: '"questions": [ … ] 목록을 찾지 못했어요.' });
    return { questions, errors, warnings };
  }
  const seen = new Set();
  list.forEach((q, idx) => {
    const n = idx + 1;
    const where = `${n}번 문항` + (q && q.id ? ` (${q.id})` : '');
    const err = (m) => errors.push({ where, index: idx, message: m });
    const warn = (m) => warnings.push({ where, index: idx, message: m });
    if (!q || typeof q !== 'object' || Array.isArray(q)) { err('문항은 { } 로 묶어야 해요.'); return; }

    const type = TYPE_ALIAS[String(q.type ?? '').trim()] || TYPE_ALIAS[String(q.type ?? '').trim().toLowerCase()];
    if (!type) { err(`"type"이 "${q.type ?? ''}"예요. "choice"(4지선다), "ox", "blank"(빈칸) 중 하나로 써 주세요.`); return; }

    const question = typeof q.question === 'string' ? q.question.trim() : '';
    if (!question) { err('"question"(문제 문장)이 비어 있어요.'); return; }
    if (question.length > LIMITS.question) warn(`문제가 ${question.length}자로 길어요. ${LIMITS.question}자 이하면 화면에 잘 들어가요.`);
    if (type === 'blank' && !/_{2,}/.test(question)) warn('빈칸 문제인데 문제 안에 빈칸 표시 ____ (밑줄 4개)가 없어요.');

    let difficulty = Number(q.difficulty);
    if (q.difficulty === undefined) { difficulty = 1; }
    else if (![1, 2, 3, 4, 5].includes(difficulty)) { warn(`"difficulty"(난이도)는 1~5 중 하나예요. 지금은 ${q.difficulty} → 1로 처리했어요.`); difficulty = 1; }

    const scope = q.scope || opts.scope;
    if (!SCOPES[scope]) { err(`"scope"(범위)가 "${q.scope ?? ''}"예요. ${Object.keys(SCOPES).join(', ')} 중 하나로 써 주세요.`); return; }

    let choices = null, answer;
    if (type === 'ox') {
      const a = q.answer;
      if (a === true || a === 'O' || a === 'o' || a === 'ㅇ' || a === '○' || a === '맞다') answer = true;
      else if (a === false || a === 'X' || a === 'x' || a === '×' || a === '틀리다') answer = false;
      else { err(`OX 문제의 "answer"는 "O" 또는 "X"로 써 주세요. (지금: ${JSON.stringify(a)})`); return; }
      if (q.choices) warn('OX 문제에는 "choices"(보기)가 필요 없어요. 무시할게요.');
    } else {
      if (!Array.isArray(q.choices)) { err('"choices"(보기) 목록이 없어요. ["보기1", "보기2", "보기3", "보기4"] 처럼 써 주세요.'); return; }
      choices = q.choices.map((c) => (typeof c === 'string' ? c.trim() : typeof c === 'number' ? String(c) : ''));
      if (choices.some((c) => !c)) { err('"choices" 안에 비어 있는 보기가 있어요.'); return; }
      if (choices.length < 2 || choices.length > 4) { err(`보기는 2~4개여야 해요. (지금 ${choices.length}개)`); return; }
      if (choices.length !== 4) warn(`보기가 ${choices.length}개예요. 4개면 더 좋아요.`);
      if (new Set(choices).size !== choices.length) { err('똑같은 보기가 두 번 있어요.'); return; }
      for (const c of choices) if (c.length > LIMITS.choice) warn(`보기 "${c}"가 길어서(${c.length}자) 버튼에서 잘릴 수 있어요. ${LIMITS.choice}자 이하를 권해요.`);
      const a = q.answer;
      if (typeof a === 'string') {
        answer = choices.indexOf(a.trim());
        if (answer < 0) { err(`정답 "${a}"가 보기 중에 없어요. 보기 글자와 똑같이(띄어쓰기까지) 써 주세요.`); return; }
      } else if (Number.isInteger(a)) {
        if (a < 0 || a >= choices.length) { err(`정답 번호 ${a}가 보기 범위를 벗어났어요. (숫자로 쓸 때는 첫 보기가 0이에요)`); return; }
        answer = a;
      } else { err('"answer"(정답)가 없어요. 정답 보기의 글자를 그대로 써 주세요.'); return; }
    }

    const ref = typeof q.ref === 'string' ? q.ref.trim() : '';
    if (!ref) (opts.needRef ? err : warn)('"ref"(근거 장절)가 비어 있어요. 예: "누가복음 15:4"');
    if (opts.needRef && !ref) return;

    let id = q.id ? String(q.id) : `${opts.idPrefix || scope}-${n}`;
    if (seen.has(id)) { warn(`id "${id}"가 다른 문항과 겹쳐요.`); id = id + '-' + n; }
    seen.add(id);

    questions.push({
      id, scope, type, difficulty, question, choices, answer, ref,
      explain: typeof q.explain === 'string' ? q.explain.trim() : '',
    });
  });
  return { questions, errors, warnings };
}

export function checkBibleFile(obj) {
  if (!obj || typeof obj !== 'object') return { questions: [], errors: [{ where: '파일', message: '파일 전체를 { } 로 감싸야 해요.' }], warnings: [] };
  return checkQuestions(obj.questions, { file: 'bible.json', needRef: true });
}
