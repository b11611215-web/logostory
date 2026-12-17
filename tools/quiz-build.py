# 줄 하나에 문제 하나로 적은 글(.txt)을 퀴즈 파일(.json)로 바꿔 주는 도구
#   쓰는 법:  python3 tools/quiz-build.py data/quiz/src/genesis.txt data/quiz/genesis.json genesis GEN2
#
# 한 줄 모양 (| 로 나눔):
#   난이도(1~5) | 종류(c=4지선다, o=OX, b=빈칸) | 문제 | 보기 | 근거 장절 | 해설(없어도 됨)
#   - 4지선다·빈칸: 보기는 ; 로 나누고 **정답을 맨 앞에** 적어요. (게임에서는 보기 순서를 섞어서 보여 줘요)
#   - OX: 보기 자리에 O 또는 X
#   - # 으로 시작하는 줄은 메모(무시)
import json, random, sys

src, out, scope, prefix = sys.argv[1:5]
rng = random.Random(prefix)
qs = []
for n, line in enumerate(open(src, encoding='utf-8'), 1):
    line = line.strip()
    if not line or line.startswith('#'):
        continue
    parts = [p.strip() for p in line.split('|')]
    if len(parts) == 5:
        parts.append('')
    if len(parts) != 6:
        sys.exit(f'{src} {n}째 줄: | 로 나눈 칸이 {len(parts)}개예요 (5~6개여야 해요)\n{line}')
    d, t, q, ch, ref, ex = parts
    item = {'id': f'{prefix}-{len(qs) + 1:03d}', 'scope': scope,
            'type': {'c': 'choice', 'o': 'ox', 'b': 'blank'}[t], 'difficulty': int(d), 'question': q}
    if t == 'o':
        assert ch in ('O', 'X'), (n, line)
        item['answer'] = ch
    else:
        cs = [c.strip() for c in ch.split(';')]
        assert len(cs) == 4 and len(set(cs)) == 4, (n, line)
        ans = cs[0]
        rng.shuffle(cs)
        item['choices'] = cs
        item['answer'] = ans
    item['ref'] = ref
    if ex:
        item['explain'] = ex
    qs.append(item)

data = {
    '_안내': f'{scope} 범위 문제 모음. data/quiz/src 안의 글 파일에서 tools/quiz-build.py 로 만들었어요. 고칠 때는 글 파일을 고치고 다시 만들거나, 이 파일을 직접 고쳐도 돼요.',
    '_난이도': 'difficulty: 1=★ 아주 쉬움 · 2=★★ 쉬움 · 3=★★★ 보통 · 4=★★★★ 어려움 · 5=★★★★★ 아주 어려움',
    'questions': qs,
}
open(out, 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
cnt = [sum(1 for q in qs if q['difficulty'] == k) for k in range(1, 6)]
print(f'{out}: {len(qs)}문항  ★1~5 = {cnt}')
