// 로고스 그림 (3단계 추가분): 진화한 모습 + 다른 지역 야생 로고스
// half: 왼쪽 8칸만 그리면 오른쪽은 거울처럼 자동으로 채움 (좌우 대칭 그림)
// rows: 16칸을 모두 직접 그림 (좌우가 다른 그림)
// 글자 뜻은 pets.js와 같음. e(눈)·r(볼)·y(부리)는 뒷모습에서 몸 색으로 바뀜

export const PETS2 = {
  // 까마귀배달: 엘리야에게 떡을 날라 준 까마귀 (왕상 17:6)
  crow1: {
    pal: { k: '#14141e', a: '#3c3f5c', b: '#272a3e', w: '#8e96c8', e: '#f4eeb0', y: '#e8a030', P: '#ecbc6c', Q: '#b07838' },
    rows: [
      '................',
      '.....kkkkkk.....',
      '....kaaaaaak....',
      '...kawaaaaaak...',
      '...kaaaaaaaak...',
      '...kaeaaaaeak...',
      '...kaeayyaeak...',
      '..kkaayyyyaakk..',
      '.kbkaPPPPPPakbk.',
      'kbbkaPQPPQPakbbk',
      '.kbkaaPPPPaakbk.',
      '..kkbaaaaaabkk..',
      '....kbbbbbbk....',
      '.....kkkkkk.....',
      '......y..y......',
      '................',
    ],
  },
  // ----- 스타터 진화 -----
  // 겨자싹: 잎이 넓어진 겨자콩
  seed2: {
    pal: { k: '#2c3a1e', a: '#bcd456', b: '#8eaa3a', l: '#7cd050', L: '#3f8a35', e: '#22281a', w: '#f2f8c8', r: '#f0a0a0' },
    half: [
      '..ll....', '.lLLl...', '.lLLLl..', '..llLLl.',
      '.....LLL', '...kkkkk', '..kaaaaa', '.kawaaaa',
      '.kaaaaaa', '.kaeaaaa', '.kaeaaaa', '.kbraaaa',
      '..kbbbbb', '...kkkkk', '...kk...', '........',
    ],
  },
  // 겨자나무: 새 둥지를 품은 나무
  seed3: {
    pal: { k: '#2a2a1a', l: '#6cc04a', L: '#3f8a35', a: '#b08050', b: '#86603a', n: '#8a5a30', N: '#f4f0e0', e: '#22281a', r: '#f0a0a0' },
    rows: [
      '....kkkkkkkk....',
      '..kkllLlllLlkk..',
      '.kllLllnnNlllLk.',
      '.kLlllnnnnlllLk.',
      'kllLllllllllLllk',
      '.kLllLllllLlllk.',
      '..kkLlllllLlkk..',
      '....kkkaakkk....',
      '.....kaaaak.....',
      '....kaaaaaak....',
      '....kaeaaeak....',
      '....kaeaaeak....',
      '....kraaaark....',
      '...kbaaaaaabk...',
      '..kkbbkkkkbbkk..',
      '................',
    ],
  },
  // 물맷돌: 물매 끈을 두른 단단한 돌
  stone2: {
    pal: { k: '#2a2e3a', a: '#a0aec2', b: '#6e7c92', w: '#e0e8f2', e: '#1c1f28', r: '#e8a0a0', s: '#8a5a34' },
    half: [
      '........', '........', '....kkkk', '..kkaaaa',
      '.kawwaaa', 'kawaaaaa', 'kaaaaaaa', 'kaaeaaaa',
      'kaaeaaaa', 'ksraaaaa', 'ksssssss', 'kbaabbbb',
      '.kbaabaa', '..kbbbbb', '...kkkkk', '...kk...',
    ],
  },
  // 다윗바위: 이끼 낀 듬직한 바위
  stone3: {
    pal: { k: '#22262f', a: '#8e9cb0', b: '#5e6a7e', w: '#d0d8e4', m: '#6aa84a', e: '#14161c', r: '#e8a0a0' },
    half: [
      '...kkkkk', '..kmmmaa', '.kammwaa', '.kawaaaa',
      'kaaaaaaa', 'kakkkaaa', 'kaaeeaaa', 'kaaeeaaa',
      'kraaaaaa', 'kaaaaakk', 'kbaaaaaa', 'kbbaabba',
      'kbbbbbbb', '.kbbbbbb', '..kkkkkk', '..kk....',
    ],
  },
  // 잎새비둘: 날개에 'ㅇ' 고리 무늬
  dove2: {
    pal: { k: '#3a3a48', a: '#fbfbff', b: '#c8d4e8', y: '#f0a040', l: '#7cb04a', L: '#4f8a35', o: '#7fa8e0', e: '#22222c', r: '#f2a8b8' },
    half: [
      '.......l', '......lL', '....kkkk', '...kaaaa',
      '..kaaaaa', 'kkkaeaaa', 'kbkaeaay', 'kbkraaaa',
      'kobkaaaa', 'kobbkaaa', '.kobkbaa', '..kkkbaa',
      '....kbbb', '.....kkk', '.....yk.', '........',
    ],
  },
  // 무지개비둘: 무지개 날개
  dove3: {
    pal: { k: '#3a3a48', a: '#fbfbff', b: '#c8d4e8', y: '#f0a040', l: '#7cb04a', L: '#4f8a35', e: '#22222c', r: '#f2a8b8',
           R: '#e85a5a', O: '#f0a040', Y: '#f0d040', G: '#6ac05a', B: '#5a8ae0' },
    half: [
      '.......l', '......lL', '....kkkk', '...kaaaa',
      'R.kaaaaa', 'ROkaeaaa', 'OYkaeaay', 'YGkraaaa',
      'GBkbaaaa', 'Bkbbaaaa', '.kbbbaaa', '..kbbbaa',
      '...kbbbb', '....kkkk', '.....yk.', '........',
    ],
  },

  // ----- 야생 진화 (다정동 · 호수공원) -----
  // 목자양: 방울을 단 듬직한 양
  sheep2: {
    pal: { k: '#3a3440', a: '#f8f6f0', w: '#ffffff', b: '#d6d0c8', f: '#8a7468', h: '#c8a070', Y: '#f0c040', e: '#1e1a20', r: '#f0a0a8' },
    half: [
      '...kk.kk', '..kwwkww', '.kwaawaa', 'kwahhkkk',
      'kahkffff', 'kahkfeff', 'kwakfrff', 'kaakkfff',
      'kwaaakkk', 'kaaaaakY', 'kwaaaaaa', '.kbaaaaa',
      '..kbbbbb', '...kkkkk', '...kk...', '........',
    ],
  },
  // 방주호: 지붕과 창문이 생긴 큰 방주
  ark2: {
    pal: { k: '#3a2618', R: '#c84a3c', w: '#fff4dc', a: '#d89a58', b: '#a86a38', e: '#24160c', r: '#f0a090', v: '#8cc8f0' },
    half: [
      '........', '.....kkk', '....kRRR', '...kRRRR',
      '..kRRRRR', '..kwwwww', '..kwkkww', 'kkkkkkkk',
      'kaaaaaaa', 'kaaeaaaa', 'kaaeaaaa', '.kraaaab',
      '.kbbbbbb', '..kkkkkk', 'vv..vvvv', '.vv.....',
    ],
  },
  // 별무리: 작은 별들을 거느린 큰 별
  star2: {
    pal: { k: '#4a3410', a: '#ffd84a', w: '#fff8c8', b: '#e8a830', e: '#2a1e08', r: '#f89878' },
    half: [
      '.w......', 'www...kk', '.w...kaa', '....kaaa',
      'kkkkkaaa', 'kaaaaaaa', '.kawaeaa', '..kaaeaa',
      '..kraaaa', '...kaaaa', '..kaaaab', '.kaabbkb',
      '.kabk.kk', '.kk.....', '......w.', '.....www',
    ],
  },

  // ----- 4단계 지역 로고스 -----
  // 새벽만나: 아침 이슬 위의 작은 만나 (출 16장)
  manna1: {
    pal: { k: '#5a5040', a: '#f6f2e0', b: '#d8ceb0', w: '#ffffff', e: '#2a2418', r: '#f0b0a0' },
    half: [
      '........', '........', '........', '.....kkk',
      '...kkaaa', '..kawwaa', '.kawaaaa', '.kaaaaaa',
      '.kaeaaaa', '.kaeaaaa', '.kraaaaa', '.kbaaaaa',
      '..kbbbbb', '...kkkkk', '........', '........',
    ],
  },
  // 만나구름: 만나를 내려 주는 구름
  manna2: {
    pal: { k: '#5a5a70', a: '#fbfbff', b: '#d0d6e8', w: '#ffffff', d: '#f0e6c0', e: '#22222c', r: '#f2b0b8' },
    half: [
      '........', '....kkkk', '..kkaaaa', '.kawwaaa',
      'kawaaaaa', 'kaaaaaaa', 'kaaeaaaa', 'kaaeaaaa',
      'kraaaaaa', 'kbaaaaaa', '.kbbkbbb', '..kk.kkk',
      '..d...d.', '.....d..', '...d....', '........',
    ],
  },
  // 떨기불씨: 꺼지지 않는 작은 불꽃 (출 3장)
  bush1: {
    pal: { k: '#5a2410', o: '#f06030', a: '#f8a830', w: '#fff0a0', g: '#5a8a3a', e: '#3a1408', r: '#f05050' },
    half: [
      '.......k', '......ko', '.....koa', '....koaa',
      '...koaaa', '..koaaaw', '..koaeww', '.koaaeww',
      '.koraaaw', '.koaaaaa', '..koaaaa', '...kooaa',
      '....kkkk', '...gg.gg', '..g..gg.', '........',
    ],
  },
  // 떨기등불: 불이 붙어도 타지 않는 떨기나무
  bush2: {
    pal: { k: '#1e3418', L: '#3f8a35', l: '#6cc04a', o: '#f06030', a: '#f8c040', w: '#fff0a0', g: '#6a4a2a', e: '#fff8d0', r: '#f08060' },
    half: [
      '...o...o', '..oao.oa', '..oaaooa', '.koaawaa',
      '.kooaaaa', 'kLLooooo', 'kLlLLLLl', 'kLlLeLLL',
      'kLlLeLLL', 'kLrLLLLl', 'kLLlLLLL', '.kLLLLLL',
      '..kLLLLL', '...kkkkk', '....gg..', '........',
    ],
  },
  // 물결톡: 통통 튀는 물방울 (출 14장)
  wave1: {
    pal: { k: '#1e3a6a', a: '#6cb0f0', b: '#3f82cc', w: '#d8f0ff', e: '#0e1e3a', r: '#f0a0b8' },
    half: [
      '.......k', '......kw', '.....kwa', '....kwaa',
      '...kwaaa', '..kwaaaa', '..kaaaaa', '.kaaeaaa',
      '.kaaeaaa', '.kraaaaa', '.kaaaaaa', '.kbaaaaa',
      '..kbbbbb', '...kkkkk', '........', '........',
    ],
  },
  // 홍해가르: 바다가 갈라져 생긴 마른 길
  wave2: {
    pal: { k: '#1e3a6a', a: '#4a92e0', b: '#2f6cb0', w: '#d8f0ff', p: '#e8d090', e: '#0e1e3a', r: '#f0a0b8' },
    half: [
      'kk......', 'kwk.....', 'kawk....', 'kaawk...',
      'kaaawk..', 'kaaaawk.', 'kaeaaak.', 'kaeaaakp',
      'kraaaakp', 'kaaaaakp', 'kbaaaakp', 'kbbaaakp',
      'kbbbbbkp', 'kkkkkkkp', '.......p', '........',
    ],
  },
  // 나팔양각: 여리고의 숫양 뿔 나팔 (수 6장)
  horn1: {
    pal: { k: '#3a2a18', h: '#c8a060', a: '#efe2c4', b: '#cdb894', T: '#e0b040', e: '#22180c', r: '#f0a0a0', w: '#ffffff' },
    half: [
      '........', '....kkkk', '.kkkaaaa', 'khhkawaa',
      'hkkhkaaa', 'hkhhkeaa', 'hkkkaeaa', '.hhkraaa',
      '..kaaaaa', '..kaaaaT', '..kbaaTa', '...kbTTT',
      '....kTTT', '.....kkk', '.....k.k', '........',
    ],
  },
  // 꼬마사자: 다니엘 곁의 순한 사자 (단 6장)
  lion1: {
    pal: { k: '#4a2a10', m: '#d88a30', a: '#f4c870', b: '#d0a050', n: '#6a3a20', e: '#2a1808', r: '#f09080' },
    half: [
      '....mmmm', '..mmmmmm', '.mmmkkkk', '.mmkaaaa',
      'mmkaaaaa', 'mmkaeaaa', 'mmkaeaaa', 'mmkraaan',
      '.mmkaaak', '.mmmkkkk', '..mmmmaa', '...kaaaa',
      '...kbaaa', '...kkkkk', '...kk...', '........',
    ],
  },
  // 큰물고래: 요나를 삼킨 큰 물고기 (욘 1~2장)
  whale1: {
    pal: { k: '#14284a', a: '#4a7ac8', w: '#e8f0fa', e: '#0a1428', r: '#f0a0b8' },
    half: [
      '......w.', '.......w', '....kkkk', '..kkaaaa',
      '.kaaaaaa', 'kaaaaaaa', 'kaaeaaaa', 'kaaeaaaa',
      'kraaaaaa', 'kawwwwww', 'kawwwwww', '.kawwwww',
      '..kkkkkk', '.kak....', '..k.....', '........',
    ],
  },
  // 들백합: 들에 핀 백합꽃 (마 6:28)
  lily1: {
    pal: { k: '#4a5a3a', w: '#ffffff', a: '#f8e8a0', L: '#4fa040', e: '#2a2a1a', r: '#f0a0a0' },
    half: [
      '.....kkk', '...kkwww', '..kwwwww', '.kwwkkkk',
      '.kwkaaaa', 'kwwkaeaa', 'kwwkaeaa', 'kwwkraaa',
      '.kwkaaaa', '.kwwkkkk', '..kwwwww', '...kkkkL',
      '.LL....L', '..LLL..L', '....LLLL', '........',
    ],
  },
  // 오병이: 보리떡 로고스 (요 6장)
  fish1: {
    pal: { k: '#4a2a10', a: '#e8b870', b: '#c08848', w: '#f8e0b0', e: '#2a1808', r: '#f09080' },
    half: [
      '........', '........', '...kkkkk', '.kkaaaaa',
      'kawwabaa', 'kaaabaab', 'kaabaaba', 'kaaaaaaa',
      'kaaeaaaa', 'kaaeaaaa', 'kraaaaaa', 'kbaaaaaa',
      '.kbbbbbb', '..kkkkkk', '........', '........',
    ],
  },
  // 오병이어: 보리떡 다섯과 물고기 둘
  fish2: {
    pal: { k: '#3a2410', a: '#e8b870', b: '#c08848', w: '#f8e0b0', f: '#6aa0d8', e: '#2a1808', r: '#f09080' },
    half: [
      '........', '...kkkkk', '.kkaaaaa', 'kawwabaa',
      'kaaabaab', 'kaaeaaaa', 'kaaeaaaa', 'kraaaaaa',
      'kbaaaaaa', '.kkkkkkk', '........', '.kkk..k.',
      'kfffkkf.', 'kfwffff.', '.kkk..k.', '........',
    ],
  },
  // 등잔콩: 작은 기름 등잔 (마 25장)
  lamp1: {
    pal: { k: '#4a2a14', a: '#c88850', b: '#a06a38', w: '#fff0a0', o: '#f08030', e: '#2a1808', r: '#f0a090' },
    half: [
      '.......o', '......ow', '......ow', '.......k',
      '...kkkkk', '..kaaaaa', '.kawaaaa', 'kaaeaaaa',
      'kaaeaaaa', 'kraaaaaa', 'kbaaaaaa', '.kbbbbbb',
      '..kkkkkk', '....kbbb', '...kkkkk', '........',
    ],
  },
  // 등불지기: 환하게 빛나는 등불
  lamp2: {
    pal: { k: '#3a2410', a: '#d8a040', b: '#b07a28', g: '#fff4c0', o: '#f08030', w: '#ffffff', e: '#2a1808', r: '#f0a090' },
    half: [
      '.....kkk', '....k...', '...kkkkk', '...kgggg',
      '...kggoo', '...kgoww', '...kgoww', '..kkkkkk',
      '.kaaaaaa', 'kaaeaaaa', 'kaaeaaaa', 'kraaaaaa',
      '.kbbbbbb', '..kkkkkk', '...kk...', '........',
    ],
  },
};
