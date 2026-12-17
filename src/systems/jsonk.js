// JSON 읽기 + 실수했을 때 "몇째 줄에서 무엇이 틀렸는지" 한국어로 알려 주기
//   - 맨 끝 쉼표(…, ]) 는 봐줌 (경고만)
//   - 둥근 따옴표(“ ” ‘ ’)는 무엇이 문제인지 따로 알려 줌
// 사용: const r = parseJSONK(text);  r.ok ? r.value : r.error {line, col, message}

export function parseJSONK(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // BOM 제거
  const warnings = [];
  let i = 0;

  const pos = (at = i) => {
    let line = 1, col = 1;
    for (let k = 0; k < at && k < text.length; k++) {
      if (text[k] === '\n') { line++; col = 1; } else col++;
    }
    return { line, col };
  };
  class JErr extends Error { constructor(msg, at) { super(msg); this.at = at; } }
  const fail = (msg, at = i) => { throw new JErr(msg, at); };
  const show = (ch) => (ch === undefined ? '파일 끝' : ch === '\n' ? '줄바꿈' : `'${ch}'`);

  const ws = () => {
    while (i < text.length) {
      const c = text[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === ' ' || c === '　') i++;
      else break;
    }
  };

  const curly = (c) => c === '“' || c === '”' || c === '‘' || c === '’';

  function value() {
    ws();
    const c = text[i];
    if (c === '{') return object();
    if (c === '[') return array();
    if (c === '"') return string();
    if (c === '-' || (c >= '0' && c <= '9')) return number();
    if (text.startsWith('true', i)) { i += 4; return true; }
    if (text.startsWith('false', i)) { i += 5; return false; }
    if (text.startsWith('null', i)) { i += 4; return null; }
    if (curly(c)) fail(`둥근 따옴표 ${c} 가 들어 있어요. 글자는 곧은 따옴표 " 로 감싸야 해요. (문서 프로그램이 자동으로 바꿨을 수 있어요)`);
    if (c === "'") fail(`작은따옴표 ' 대신 큰따옴표 " 로 글자를 감싸 주세요.`);
    if (c === undefined) fail('파일이 중간에 끝났어요. 닫는 ] 나 } 가 빠졌는지 확인해 주세요.');
    if (c === ',' ) fail('쉼표(,)가 두 번 연달아 있거나, 쉼표 앞에 값이 비어 있어요.');
    if (c === ']' || c === '}') fail(`${show(c)} 앞에 값이 없어요. 바로 앞의 쉼표(,)를 지워 보세요.`);
    fail(`${show(c)} 는 여기 올 수 없어요. 글자라면 큰따옴표 " " 로 감싸 주세요.`);
  }

  function string() {
    const start = i;
    i++; // 여는 "
    let out = '';
    while (true) {
      const c = text[i];
      if (c === undefined) fail('글자를 여는 따옴표 " 는 있는데 닫는 따옴표 " 가 없어요.', start);
      if (c === '\n') fail('글자 중간에서 줄이 바뀌었어요. 닫는 따옴표 " 가 빠졌거나, 글자 안에서 엔터를 쳤어요.', start);
      if (c === '"') { i++; return out; }
      if (c === '\\') {
        const n = text[i + 1];
        const map = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (n in map) { out += map[n]; i += 2; continue; }
        if (n === 'u' && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) {
          out += String.fromCharCode(parseInt(text.slice(i + 2, i + 6), 16)); i += 6; continue;
        }
        fail('역슬래시(\\) 뒤에 쓸 수 없는 글자가 있어요. 글자 안에 따옴표를 넣으려면 \\" 처럼 써요.');
      }
      out += c; i++;
    }
  }

  function number() {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i));
    if (!m) fail('숫자 모양이 이상해요.');
    i += m[0].length;
    return Number(m[0]);
  }

  function array() {
    const start = i;
    i++;
    const arr = [];
    ws();
    if (text[i] === ']') { i++; return arr; }
    while (true) {
      arr.push(value());
      const afterItem = i;
      ws();
      const c = text[i];
      if (c === ',') {
        const commaAt = i;
        i++; ws();
        if (text[i] === ']') { warnings.push({ ...pos(commaAt), message: '목록 마지막 쉼표(,)는 없어도 돼요. (그대로 둬도 게임은 돌아가요)' }); i++; return arr; }
        continue;
      }
      if (c === ']') { i++; return arr; }
      if (c === undefined) fail(`[ 로 연 목록을 닫는 ] 가 없어요. (${pos(start).line}째 줄에서 열었어요)`, start);
      if (c === '{' || c === '"' || c === '[' || curly(c)) fail('이 줄 끝에 쉼표(,)가 빠졌어요. (다음 항목과 사이에 쉼표가 필요해요)', afterItem);
      fail(`목록 안에서 ${show(c)} 가 나왔어요. 쉼표(,)나 닫는 ] 가 있어야 해요.`);
    }
  }

  function object() {
    const start = i;
    i++;
    const obj = {};
    ws();
    if (text[i] === '}') { i++; return obj; }
    while (true) {
      ws();
      const c = text[i];
      if (c === '}') { i++; return obj; }
      if (curly(c)) fail(`둥근 따옴표 ${c} 가 들어 있어요. 항목 이름은 곧은 따옴표 " 로 감싸야 해요.`);
      if (c !== '"') fail(`항목 이름은 "question" 처럼 큰따옴표로 감싸야 해요. (${show(c)} 가 나왔어요)`);
      const k = string();
      ws();
      if (text[i] !== ':') fail(`"${k}" 뒤에 쌍점(:)이 빠졌어요.`);
      i++;
      obj[k] = value();
      const afterVal = i;
      ws();
      const d = text[i];
      if (d === ',') {
        const commaAt = i;
        i++; ws();
        if (text[i] === '}') { warnings.push({ ...pos(commaAt), message: '마지막 항목 뒤 쉼표(,)는 없어도 돼요. (그대로 둬도 게임은 돌아가요)' }); i++; return obj; }
        continue;
      }
      if (d === '}') { i++; return obj; }
      if (d === undefined) fail(`{ 로 연 묶음을 닫는 } 가 없어요. (${pos(start).line}째 줄에서 열었어요)`, start);
      if (d === '"' || curly(d)) fail(`"${k}" 항목 끝에 쉼표(,)가 빠졌어요. 표시한 곳에 쉼표를 넣어 주세요.`, afterVal);
      fail(`"${k}" 다음에 ${show(d)} 가 나왔어요. 쉼표(,)나 닫는 } 가 있어야 해요.`);
    }
  }

  try {
    const v = value();
    ws();
    if (i < text.length) fail('파일이 끝나야 하는데 글자가 더 있어요. 맨 마지막 } 뒤에 남은 글자를 지워 주세요.');
    return { ok: true, value: v, warnings };
  } catch (e) {
    if (!(e instanceof JErr)) throw e;
    const p = pos(e.at);
    const lineText = text.split('\n')[p.line - 1] || '';
    return { ok: false, error: { line: p.line, col: p.col, message: e.message, lineText }, warnings };
  }
}
