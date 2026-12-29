// =============================================================================
// data.js — 다바르 · 로고스 (구약 39권 + 신약 27권) 정적 데이터 및 기본 설정 상수
// =============================================================================

const PROXY_URL = "https://davar-bible-proxy.samd0419.workers.dev";

const BOOKS = [
  // 구약 39권 (929장)
  [1,"창세기",50,"genesis","ot"],[2,"출애굽기",40,"exodus","ot"],[3,"레위기",27,"leviticus","ot"],
  [4,"민수기",36,"numbers","ot"],[5,"신명기",34,"deuteronomy","ot"],[6,"여호수아",24,"joshua","ot"],
  [7,"사사기",21,"judges","ot"],[8,"룻기",4,"ruth","ot"],[9,"사무엘상",31,"1_samuel","ot"],
  [10,"사무엘하",24,"2_samuel","ot"],[11,"열왕기상",22,"1_kings","ot"],[12,"열왕기하",25,"2_kings","ot"],
  [13,"역대상",29,"1_chronicles","ot"],[14,"역대하",36,"2_chronicles","ot"],[15,"에스라",10,"ezra","ot"],
  [16,"느헤미야",13,"nehemiah","ot"],[17,"에스더",10,"esther","ot"],[18,"욥기",42,"job","ot"],
  [19,"시편",150,"psalms","ot"],[20,"잠언",31,"proverbs","ot"],[21,"전도서",12,"ecclesiastes","ot"],
  [22,"아가",8,"songs","ot"],[23,"이사야",66,"isaiah","ot"],[24,"예레미야",52,"jeremiah","ot"],
  [25,"예레미야애가",5,"lamentations","ot"],[26,"에스겔",48,"ezekiel","ot"],[27,"다니엘",12,"daniel","ot"],
  [28,"호세아",14,"hosea","ot"],[29,"요엘",3,"joel","ot"],[30,"아모스",9,"amos","ot"],
  [31,"오바댜",1,"obadiah","ot"],[32,"요나",4,"jonah","ot"],[33,"미가",7,"micah","ot"],
  [34,"나훔",3,"nahum","ot"],[35,"하박국",3,"habakkuk","ot"],[36,"스바냐",3,"zephaniah","ot"],
  [37,"학개",2,"haggai","ot"],[38,"스가랴",14,"zechariah","ot"],[39,"말라기",4,"malachi","ot"],
  // 신약 27권 (260장)
  [40,"마태복음",28,"matthew","nt"],[41,"마가복음",16,"mark","nt"],[42,"누가복음",24,"luke","nt"],
  [43,"요한복음",21,"john","nt"],[44,"사도행전",28,"acts","nt"],[45,"로마서",16,"romans","nt"],
  [46,"고린도전서",16,"1_corinthians","nt"],[47,"고린도후서",13,"2_corinthians","nt"],[48,"갈라디아서",6,"galatians","nt"],
  [49,"에베소서",6,"ephesians","nt"],[50,"빌립보서",4,"philippians","nt"],[51,"골로새서",4,"colossians","nt"],
  [52,"데살로니가전서",5,"1_thessalonians","nt"],[53,"데살로니가후서",3,"2_thessalonians","nt"],[54,"디모데전서",6,"1_timothy","nt"],
  [55,"디모데후서",4,"2_timothy","nt"],[56,"디도서",3,"titus","nt"],[57,"빌레몬서",1,"philemon","nt"],
  [58,"히브리서",13,"hebrews","nt"],[59,"야고보서",5,"james","nt"],[60,"베드로전서",5,"1_peter","nt"],
  [61,"베드로후서",3,"2_peter","nt"],[62,"요한일서",5,"1_john","nt"],[63,"요한이서",1,"2_john","nt"],
  [64,"요한삼서",1,"3_john","nt"],[65,"유다서",1,"jude","nt"],[66,"요한계시록",22,"revelation","nt"]
].map(([id, name, chapters, slug, testament]) => ({ id, name, chapters, slug, testament }));

const BUILTIN_PAJA = {
  "1-1-1": {
    fullPronunciation: "베레쉬트 바라 엘로힘 에트 하샤마임 베에트 하아레츠",
    coreMessage: "창세기 1장 1절은 '시간의 시작(בְּרֵאשִׁית[베레쉬트])'에 오직 하나님(אֱלֹהִים[엘로힘])께서 온 세상을 주권적으로 창조(בָּרָא[바라])하셨음을 선포합니다. 세상이 우연히 생기거나 여러 신들의 다툼으로 만들어진 것이 아니라, 한 분 하나님의 뜻으로 시작되었음을 알리는 성경 전체의 출발점입니다.",
    keyWords: [
      {
        hebrew: "בְּרֵאשִׁית", pron: "베레쉬트",
        root: "어근 רֹאשׁ(로쉬 · 머리/처음)",
        parts: [
          { hebrew: "בְּ", role: "전치사", meaning: "~안에/때에" },
          { hebrew: "רֹאשׁ", role: "어근", meaning: "머리·으뜸·시작" },
          { hebrew: "ִית", role: "접미사", meaning: "명사형" }
        ],
        meaning: "태초에 (시간의 맨 앞머리에)",
        desc: "전치사 '안에/때에'와 '머리·으뜸'을 뜻하는 어근이 합쳐져, 하나님께서 시간과 역사를 처음으로 시작하신 출발점을 가리킵니다."
      },
      {
        hebrew: "בָּרָא", pron: "바라",
        root: "어근 ברא(바라 · 창조하다)",
        parts: [
          { hebrew: "בָּרָא", role: "3자음 어근", meaning: "새롭게 창조하다" }
        ],
        meaning: "창조하셨다",
        desc: "구약 성경에서 이 어근 동사는 오직 하나님만 주어로 쓰입니다. 사람이 기존 재료를 다듬어 만드는 것과 구별되는, 하나님만의 고유한 창조 사역을 나타냅니다."
      },
      {
        hebrew: "אֱלֹהִים", pron: "엘로힘",
        root: "어근 אֱלוֹהַּ(엘로아 · 하나님) + 복수 어미",
        parts: [
          { hebrew: "אֱלוֹהַּ", role: "어근", meaning: "하나님·전능자" },
          { hebrew: "ִים", role: "접미사", meaning: "장엄 복수형" }
        ],
        meaning: "전능하신 하나님",
        desc: "복수 어미가 붙어 있지만 본문에서 단수 동사(창조하셨다)와 결합해, 한 분 하나님의 크신 위엄과 충만한 능력을 드러냅니다."
      }
    ]
  },
  "40-1-1": {
    fullPronunciation: "비브로스 게네세오스 이에수 크리스투 휘우 다우이드 휘우 아브라암",
    coreMessage: "마태복음 1장 1절은 예수 그리스도의 '계보·기원(γένεσις[게네시스])'을 선언하며 신약 성경의 문을 엽니다. 구약에서 아브라함과 다윗에게 약속하신 언약이 예수 그리스도(Ἰησοῦς Χριστός[이에수스 크리스토스]) 안에서 그대로 성취되었음을 밝히는 핵심 출발점입니다.",
    keyWords: [
      {
        hebrew: "γενέσεως", pron: "게네세오스",
        root: "원형 γένεσις(게네시스 · 기원/계보/창세기)",
        parts: [
          { hebrew: "γενεσ-", role: "어근", meaning: "태어남·기원·역사" },
          { hebrew: "-εως", role: "소유격 어미", meaning: "~의" }
        ],
        meaning: "계보의, 기원의",
        desc: "구약 70인역 창세기 2장 4절과 5장 1절에 쓰인 표현과 연결되어, 예수 그리스도를 통해 하나님께서 새 창조의 역사를 시작하심을 보여줍니다."
      },
      {
        hebrew: "Χριστοῦ", pron: "크리스투",
        root: "원형 Χριστός(크리스토스 · 기름 부음 받은 자)",
        parts: [
          { hebrew: "χρίω", role: "동사 어근", meaning: "기름을 붓다" },
          { hebrew: "-τοῦ", role: "소유격 어미", meaning: "기름 부음 받은 자의" }
        ],
        meaning: "그리스도(메시아)의",
        desc: "구약 히브리어 '메시아'에 해당하는 헬라어 칭호로, 구약이 오랫동안 기다려 온 약속의 왕이자 구원자이심을 선포합니다."
      }
    ]
  },
  "43-1-1": {
    fullPronunciation: "엔 아르케 엔 호 로고스 카이 호 로고스 엔 프로스 톤 테온 카이 테오스 엔 호 로고스",
    coreMessage: "요한복음 1장 1절은 '태초(ἀρχή[아르케])'에 이미 계셨던 '말씀(λόγος[로고스])'이 하나님과 함께 계셨고 곧 하나님이심을 선포합니다. 창세기 1장 1절과 정확히 호응하며 예수 그리스도의 영원성과 신성을 분명히 드러내는 구절입니다.",
    keyWords: [
      {
        hebrew: "ἀρχῇ", pron: "아르케",
        root: "원형 ἀρχή(아르케 · 태초/시작/근원)",
        parts: [
          { hebrew: "ἀρχ-", role: "어근", meaning: "처음·근원·으뜸" },
          { hebrew: "-ῇ", role: "여격 어미", meaning: "~안에/때에" }
        ],
        meaning: "태초에, 시작에",
        desc: "시간이 시작되던 맨 처음부터 말씀이 이미 존재하고 계셨음을 나타내며, 창세기 첫머리의 '태초에'를 떠올리게 합니다."
      },
      {
        hebrew: "λόγος", pron: "로고스",
        root: "원형 λόγος(로고스 · 말씀/계시)",
        parts: [
          { hebrew: "λεγ-/λογ-", role: "어근", meaning: "말하다·뜻을 드러내다" },
          { hebrew: "-ος", role: "주격 어미", meaning: "남성 단수 명사" }
        ],
        meaning: "말씀",
        desc: "구약에서 세상을 창조하신 하나님의 말씀(다바르)을 이어받아, 하나님을 온전히 드러내시는 성자 예수 그리스도를 가리키는 칭호입니다."
      },
      {
        hebrew: "ἦν", pron: "엔",
        root: "원형 εἰμί(에이미 · 존재하다) 미완료 과거",
        parts: [
          { hebrew: "ἦν", role: "미완료 과거형", meaning: "계속 존재하고 계셨다" }
        ],
        meaning: "계셨다(계속 존재하셨다)",
        desc: "어느 시점에 새로 만들어진 것이 아니라 태초 이전부터 끊임없이 영원히 존재하고 계셨음을 강조하는 시제입니다."
      }
    ]
  }
};

const BUILTIN_THEO = {
  "1-1-1": {
    intent: "시간과 우주가 시작된 맨 처음 순간에 오직 하나님께서 하늘과 땅, 곧 온 세상을 직접 만드셨다는 선언입니다. 세상이 저절로 생겨나지 않고 하나님의 뜻으로 출발했음을 성경 첫머리에서 분명히 밝히고 있습니다.",
    grammarWords: [
      { hebrew: "בָּרָא", pron: "바라", meaning: "창조하셨다", desc: "구약 성경에서 일반적으로 하나님께서 행하시는 창조 사역을 가리킬 때 쓰이는 동사입니다." },
      { hebrew: "אֱלֹהִים", pron: "엘로힘", meaning: "하나님", desc: "형태상 복수이지만 본문에서 단수 동사와 함께 쓰여 한 분 하나님을 지칭합니다." },
      { hebrew: "הַשָּׁמַיִם וְאֵת הָאָרֶץ", pron: "하샤마임 베에트 하아레츠", meaning: "하늘과 땅", desc: "양극단을 함께 불러 온 우주 전체를 가리키는 히브리어 관용 표현입니다." }
    ],
    context: "창세기 1장의 전체 문맥 속에서 이 구절은 엿새 동안 이어지는 창조 기사의 서론이자 요약 역할을 합니다. 당시 고대 근동의 다신론적 창조 신화와 달리, 오직 한 분 하나님께서 온 세상의 시작이심을 밝히고 있습니다.",
    application: "개혁주의 신학은 이 구절을 통해 하나님께서 만물의 주권적 창조주이심을 고백합니다. 세상이 우연의 산물이 아니라 하나님의 뜻과 섭리 아래 시작되었음을 기억하며, 창조주 하나님을 경외하고 의지하는 삶으로 나아가게 합니다.",
    references: ["칼빈 주석 (창세기 1장)", "카일-델리취 구약 주석 (Keil & Delitzsch)"]
  },
  "40-1-1": {
    intent: "마태는 복음서의 첫 문장에서 예수 그리스도가 아브라함과 다윗의 계보를 잇는 약속의 후손임을 분명하게 밝힙니다. 예수님의 오심이 갑작스러운 사건이 아니라 구약 언약의 역사 안에서 이어져 온 성취임을 선언하는 서두입니다.",
    grammarWords: [
      { hebrew: "Βίβλος γενέσεως", pron: "비브로스 게네세오스", meaning: "계보의 책, 기원의 기록", desc: "단순한 가계도를 넘어 하나님께서 시작하시는 새로운 구원 역사의 기록을 뜻합니다." },
      { hebrew: "Χριστοῦ", pron: "크리스투", meaning: "그리스도, 기름 부음 받은 자", desc: "예수님께서 구약 선지자들이 예언한 참된 메시아이심을 나타내는 핵심 칭호입니다." }
    ],
    context: "마태복음은 구약 성경에 익숙한 유대인 독자들을 염두에 두고 기록되었습니다. 그래서 첫 절부터 이스라엘의 조상 아브라함과 왕조 언약의 중심인 다윗을 나란히 언급하며, 예수님께서 모든 민족을 복 주시겠다는 아브라함 언약과 영원한 나라를 세우시겠다는 다윗 언약의 완성자이심을 보여줍니다.",
    application: "개혁주의 신학은 구약과 신약을 하나의 통일된 구속 언약으로 이해합니다. 성도는 이 첫 구절을 통해 하나님께서 오랜 세월 동안 한 번도 약속을 잊지 않고 신실하게 이루어 오셨음을 확신하며, 오늘의 삶에서도 하나님의 신실하심을 신뢰하게 됩니다.",
    references: ["칼빈 신약 주석 (마태복음 1장)", "매튜 헨리 주석 (Matthew Henry)"]
  },
  "43-1-1": {
    intent: "요한은 만물이 시작되던 태초에 '말씀'이 이미 존재하고 계셨으며, 그 말씀이 하나님과 친밀히 함께 계셨고 본질상 하나님이시라고 선포합니다. 예수 그리스도께서 피조물이 아니라 영원하신 하나님이심을 세 문장으로 힘 있게 선언하는 구절입니다.",
    grammarWords: [
      { hebrew: "ἀρχῇ", pron: "아르케", meaning: "태초, 시작", desc: "시간과 창조가 시작될 때 말씀이 이미 계셨음을 가리킵니다." },
      { hebrew: "λόγος", pron: "로고스", meaning: "말씀", desc: "하나님의 뜻과 성품을 온전히 계시하시는 성자 예수 그리스도를 지칭합니다." },
      { hebrew: "πρὸς τὸν θεόν", pron: "프로스 톤 테온", meaning: "하나님을 향하여, 하나님과 함께", desc: "성부 하나님과 인격적으로 마주하며 친밀한 교제 속에 계심을 나타냅니다." }
    ],
    context: "요한복음의 서론은 창세기 1장 1절의 '태초에'를 의도적으로 불러옵니다. 세 복음서가 예수님의 탄생과 계보에서 시작하는 반면, 요한은 창조 이전의 영원 세계에서 출발하여 성육신하실 예수 그리스도가 곧 만물을 지으신 창조주 하나님이심을 선명하게 밝힙니다.",
    application: "정통 개혁주의 삼위일체 신학은 이 구절에서 성자 그리스도의 영원성, 성부와의 인격적 구별, 그리고 온전한 신성을 함께 고백합니다. 우리를 구원하신 예수 그리스도가 곧 참 하나님이시기에 우리의 구원은 흔들리지 않는 견고한 반석 위에 서 있습니다.",
    references: ["칼빈 신약 주석 (요한복음 1장)", "매튜 헨리 주석 (Matthew Henry)"]
  }
};

const SPEED_MIN = 0.85;
const SPEED_MAX = 2.0;
const ADMIN_KEY = "davar_admin_v1";
const ADMIN_TOKEN_KEY = "davar_admin_token_v1";
const SPEED_KEY = "davar_speed_v1";
const GUIDE_SEEN_KEY = "davar_guide_seen_v1";

const ICON_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>`;
const ICON_SPK = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;

const TOTAL_OT_CHAPTERS = BOOKS.filter(b => b.testament === "ot").reduce((acc, b) => acc + b.chapters, 0); // 929장
const TOTAL_NT_CHAPTERS = BOOKS.filter(b => b.testament === "nt").reduce((acc, b) => acc + b.chapters, 0); // 260장
const TOTAL_BIBLE_CHAPTERS = TOTAL_OT_CHAPTERS + TOTAL_NT_CHAPTERS; // 1189장
const PROG_KEY = "davar_progress_v1";
const FREE_HL_KEY = "davar_free_hl_v1";

const FONT_STEPS = [
  { scale: 0.90, read: "0.94rem", heb: "1.12rem", body: "0.86rem" },
  { scale: 1.00, read: "1.04rem", heb: "1.24rem", body: "0.94rem" },
  { scale: 1.14, read: "1.18rem", heb: "1.42rem", body: "1.06rem" },
  { scale: 1.28, read: "1.34rem", heb: "1.62rem", body: "1.18rem" },
  { scale: 1.44, read: "1.50rem", heb: "1.82rem", body: "1.30rem" }
];

// 백그라운드 재생 유지용 무음 오디오 (절 사이 공백/네트워크 대기 중 OS 절전 차단 방지)
const SILENT_WAV = "data:audio/wav;base64,UklGRmQfAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAfAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";

// 성경 약어(창 1:1, 시 23:1, 요 3:16 등)를 낭독용 전체 성경 이름으로 변환
const BOOK_ABBR_MAP = {
  "창":"창세기","출":"출애굽기","레":"레위기","민":"민수기","신":"신명기",
  "수":"여호수아","삿":"사사기","룻":"룻기","삼상":"사무엘상","삼하":"사무엘하",
  "왕상":"열왕기상","왕하":"열왕기하","대상":"역대상","대하":"역대하",
  "스":"에스라","느":"느헤미야","에":"에스더","욥":"욥기","시":"시편",
  "잠":"잠언","전":"전도서","아":"아가","사":"이사야","렘":"예레미야",
  "애":"예레미야애가","겔":"에스겔","단":"다니엘","호":"호세아","욜":"요엘",
  "암":"아모스","옵":"오바댜","욘":"요나","미":"미가","나":"나훔",
  "합":"하박국","습":"스바냐","학":"학개","슥":"스가랴","말":"말라기",
  "마":"마태복음","막":"마가복음","눅":"누가복음","요":"요한복음","행":"사도행전",
  "롬":"로마서","고전":"고린도전서","고후":"고린도후서","갈":"갈라디아서",
  "엡":"에베소서","빌":"빌립보서","골":"골로새서","살전":"데살로니가전서",
  "살후":"데살로니가후서","딤전":"디모데전서","딤후":"디모데후서","딛":"디도서",
  "몬":"빌레몬서","히":"히브리서","약":"야고보서","벧전":"베드로전서",
  "벧후":"베드로후서","요일":"요한일서","요이":"요한이서","요삼":"요한삼서",
  "유":"유다서","계":"요한계시록"
};
const BOOK_ABBR_RE = new RegExp(
  "(^|[\\s(\\[‘“'\"·,/])(" +
  Object.keys(BOOK_ABBR_MAP).sort((a, b) => b.length - a.length).join("|") +
  ")\\s*(?=\\d+\\s*(?:[:：]|장|편))",
  "g"
);

const OT_USFM = [
  "","GEN","EXO","LEV","NUM","DEU","JOS","JDG","RUT","1SA","2SA",
  "1KI","2KI","1CH","2CH","EZR","NEH","EST","JOB","PSA","PRO",
  "ECC","SNG","ISA","JER","LAM","EZK","DAN","HOS","JOL","AMO",
  "OBA","JON","MIC","NAM","HAB","ZEP","HAG","ZEC","MAL",
  "MAT","MRK","LUK","JHN","ACT","ROM","1CO","2CO","GAL","EPH",
  "PHP","COL","1TH","2TH","1TI","2TI","TIT","PHM","HEB","JAS",
  "1PE","2PE","1JN","2JN","3JN","JUD","REV"
];
const PUBLIC_COMMENTARIES = [
  { id: "matthew-henry", label: "매튜 헨리 주석 (Matthew Henry)" },
  { id: "jamieson-fausset-brown", label: "JFB 주석 (Jamieson-Fausset-Brown)" }
];

const OT_ATLAS = [
  { name: "메소포타미아(에덴 추정 지역)", modernLocation: "이라크 유프라테스·티그리스 유역", lat: 31.0, lng: 46.5, event: "하나님께서 천지를 창조하시고 첫 사람 아담과 하와를 두신 창조의 무대입니다.", historicalBackground: "창세기 2장에 언급된 유프라테스와 티그리스 강은 고대 인류 문명이 시작된 비옥한 초승달 지대의 중심지입니다." },
  { name: "아라랏 산", modernLocation: "튀르키예 동부", lat: 39.7024, lng: 44.2991, event: "대홍수 이후 노아의 방주가 머물렀던 산악 지역입니다.", historicalBackground: "해발 약 5,137m의 높은 화산으로, 홍수 심판 이후 하나님께서 무지개 언약을 세우신 새로운 시작의 배경이 됩니다." },
  { name: "갈대아 우르", modernLocation: "이라크 남부 나시리야 인근", lat: 30.9628, lng: 46.1031, event: "아브라함이 하나님의 부르심을 받고 떠나기 전 살았던 고향입니다.", historicalBackground: "고대 수메르 문명의 번영한 도시로 달의 신(난나)을 섬기는 지구라트가 있었습니다. 아브라함은 우상 숭배의 문화를 떠나 믿음의 여정을 시작했습니다." },
  { name: "하란", modernLocation: "튀르키예 남동부 샨르우르파 인근", lat: 36.8667, lng: 39.0333, event: "아브라함이 가나안으로 가기 전 머물렀고, 야곱이 라반의 집에서 20년간 생활한 곳입니다.", historicalBackground: "메소포타미아와 가나안을 잇는 중요한 무역 교차로였으며, 족장 시대 신앙의 여정에서 핵심 거점이었습니다." },
  { name: "세겜", modernLocation: "팔레스타인 나블루스 인근", lat: 32.2139, lng: 35.2817, event: "아브라함이 가나안 땅에서 처음으로 제단을 쌓고, 여호수아가 언약을 갱신한 곳입니다.", historicalBackground: "그리심 산과 에발 산 사이에 자리한 천연 요새이자 가나안 중앙의 교통 중심지였습니다." },
  { name: "벧엘", modernLocation: "이스라엘 중부 베이틴 인근", lat: 31.9419, lng: 35.2219, event: "야곱이 꿈에 사닥다리를 보고 '하나님의 집'이라 이름 붙인 곳입니다.", historicalBackground: "예루살렘 북쪽 약 17km 지점에 있으며, 아브라함과 야곱의 제단이 세워진 이후 북이스라엘 시대까지 중요한 종교 중심지였습니다." },
  { name: "헤브론", modernLocation: "팔레스타인 헤브론", lat: 31.5326, lng: 35.0998, event: "아브라함이 장막을 치고 막벨라 굴을 사서 가족 묘지로 삼았으며, 다윗이 처음 왕이 된 곳입니다.", historicalBackground: "유다 산지의 비옥한 고원 도시로, 아브라함·이삭·야곱 등 족장들이 묻힌 언약의 땅을 상징합니다." },
  { name: "브엘세바", modernLocation: "이스라엘 남부 베르셰바", lat: 31.2518, lng: 34.7913, event: "아브라함과 이삭이 우물을 파고 언약을 맺은 남쪽 경계 도시입니다.", historicalBackground: "네게브 사막의 관문으로, 구약에서 '단에서 브엘세바까지'는 이스라엘 땅 전체를 가리키는 표현으로 쓰였습니다." },
  { name: "애굽 (고센 땅)", modernLocation: "이집트 나일강 삼각주 동부", lat: 30.7865, lng: 31.8300, event: "요셉의 초청으로 야곱의 가족이 정착해 큰 민족을 이루고, 이후 출애굽이 시작된 곳입니다.", historicalBackground: "나일강 삼각주의 비옥한 목초지였으나, 새 왕조가 들어서면서 이스라엘 백성이 노예로 고난을 겪게 되었습니다." },
  { name: "시내산 (호렙산)", modernLocation: "이집트 시나이 반도 남부(전통적 위치)", lat: 28.5392, lng: 33.9750, event: "모세가 하나님께 십계명과 율법을 받고 이스라엘이 시내산 언약을 맺은 곳입니다.", historicalBackground: "출애굽한 이스라엘이 약 1년간 머물며 성막을 짓고 하나님의 언약 백성으로 세워진 구속사의 핵심 장소입니다." },
  { name: "여리고", modernLocation: "팔레스타인 예리코", lat: 31.8667, lng: 35.4500, event: "여호수아와 이스라엘 백성이 요단강을 건너 가나안에서 처음으로 정복한 성읍입니다.", historicalBackground: "해수면보다 낮은 오아시스 도시로 견고한 성벽을 갖추고 있었으나, 하나님의 능력으로 무너졌습니다." },
  { name: "예루살렘 (시온)", modernLocation: "이스라엘 예루살렘", lat: 31.7767, lng: 35.2345, event: "다윗이 수도로 삼고 언약궤를 옮겼으며, 솔로몬이 여호와의 성전을 건축한 거룩한 성입니다.", historicalBackground: "유다 산지의 전략적 요충지로, 구약 성경 전체에서 하나님의 임재와 구원 역사의 중심 무대가 됩니다." },
  { name: "베들레헴", modernLocation: "팔레스타인 베들레헴", lat: 31.7054, lng: 35.2024, event: "룻과 보아스의 이야기가 펼쳐지고 다윗 왕이 태어난 유다의 고을입니다.", historicalBackground: "예루살렘 남쪽 약 9km 지점에 위치하며, 미가 선지자가 메시아의 탄생지로 예언한 곳입니다." },
  { name: "갈멜산", modernLocation: "이스라엘 북부 하이파 인근", lat: 32.7350, lng: 35.0444, event: "엘리야 선지자가 바알 선지자들과 대결해 여호와가 참 하나님이심을 증명한 산입니다.", historicalBackground: "지중해 연안에 솟아오른 푸른 산맥으로, 북이스라엘의 우상 숭배 속에서 신앙의 정통성을 지켜낸 장소입니다." },
  { name: "사마리아", modernLocation: "팔레스타인 세바스티아 인근", lat: 32.2764, lng: 35.1903, event: "오므리 왕이 세운 북이스라엘의 수도로, 이후 앗수르에 의해 멸망한 곳입니다.", historicalBackground: "방어에 유리한 언덕 위에 세워진 계획도시였으나, 우상 숭배와 불의로 선지자들의 경고를 받았습니다." },
  { name: "니느웨 (앗수르)", modernLocation: "이라크 북부 모술 인근", lat: 36.3594, lng: 43.1528, event: "요나 선지자가 회개의 말씀을 전해 온 성읍이 하나님께 돌이킨 앗수르의 수도입니다.", historicalBackground: "티그리스 강변에 세워진 고대 근동 최강대국 앗수르의 대도시로, 북이스라엘을 멸망시킨 제국의 중심지였습니다." },
  { name: "바벨론", modernLocation: "이라크 중부 힐라 인근", lat: 32.5364, lng: 44.4208, event: "남유다 백성이 포로로 잡혀가 다니엘과 에스겔이 활동했던 제국의 수도입니다.", historicalBackground: "유프라테스 강변의 거대한 제국 도시로, 포로기 70년 동안 이스라엘의 신앙이 연단되고 회복을 기다린 무대입니다." },
  { name: "수산 성 (페르시아)", modernLocation: "이란 남서부 슈시", lat: 32.1892, lng: 48.2436, event: "에스더 왕비가 민족을 구원하고 느헤미야가 예루살렘 성벽 재건을 위해 기도한 페르시아의 왕궁입니다.", historicalBackground: "바벨론을 무너뜨린 페르시아 제국의 겨울 수도로, 하나님의 섭리 가운데 유다 백성의 귀환과 보호가 이루어진 곳입니다." }
];


const NT_ATLAS = [
  { name: "베들레헴", modernLocation: "팔레스타인 베들레헴", lat: 31.7054, lng: 35.2024, event: "예수 그리스도께서 다윗의 동네에서 탄생하신 곳입니다.", historicalBackground: "예루살렘 남쪽 약 9km 지점의 유대 고을로, 호적령을 따라 올라온 요셉과 마리아에게서 구주 예수님께서 태어나셨습니다." },
  { name: "나사렛", modernLocation: "이스라엘 북부 나사렛", lat: 32.7019, lng: 35.3035, event: "예수님께서 어린 시절과 공생애 이전의 생애를 보내신 갈릴리 동네입니다.", historicalBackground: "갈릴리 산지의 작은 마을이었으나, 천사 가브리엘의 수태고지와 예수님의 성장 무대가 된 곳입니다." },
  { name: "가버나움 (갈릴리)", modernLocation: "이스라엘 갈릴리 호수 북안", lat: 32.8803, lng: 35.5753, event: "예수님께서 갈릴리 사역의 중심 거점으로 삼고 수많은 기적과 말씀을 베푸신 곳입니다.", historicalBackground: "갈릴리 호수 북쪽 연안의 어촌이자 세관이 있던 교통 요충지로, 베드로와 안드레 등 제자들을 부르신 무대입니다." },
  { name: "갈릴리 호수", modernLocation: "이스라엘 북동부 키네렛 호수", lat: 32.8231, lng: 35.5831, event: "예수님께서 풍랑을 잔잔하게 하시고 물 위를 걸으시며 제자들을 가르치신 호수입니다.", historicalBackground: "신약에서 디베랴 바다 또는 게네사렛 호수로도 불리며, 복음서 주요 사건의 배경이 됩니다." },
  { name: "예루살렘 (골고다 · 감람산)", modernLocation: "이스라엘 예루살렘", lat: 31.7767, lng: 35.2345, event: "예수님께서 십자가에 달리시고 부활·승천하시며 오순절 성령이 임하신 중심 성읍입니다.", historicalBackground: "성전이 자리한 유대 신앙의 중심지이자 초대교회가 태동하여 온 세상으로 복음이 뻗어 나간 출발점입니다." },
  { name: "가이사랴", modernLocation: "이스라엘 지중해 연안 카이사리아", lat: 32.5000, lng: 34.8920, event: "베드로가 이방인 백부장 고넬료에게 복음을 전하고, 바울이 로마로 압송되기 전 구금된 항구입니다.", historicalBackground: "헤롯 대왕이 건설한 로마 총독부 소재지이자 지중해로 나아가는 관문 항구 도시였습니다." },
  { name: "다메섹", modernLocation: "시리아 다마스쿠스", lat: 33.5138, lng: 36.2765, event: "교회를 박해하던 사울(바울)이 부활하신 예수님을 만나 이방인의 사도로 부름받은 곳입니다.", historicalBackground: "예루살렘에서 북동쪽으로 이어지는 고대 무역로의 대도시로, 복음의 결정적 전환점이 된 무대입니다." },
  { name: "수리아 안디옥", modernLocation: "튀르키예 남부 안타키아", lat: 36.2021, lng: 36.1606, event: "제자들이 처음으로 '그리스도인'이라 불리고 바울의 전도여행을 파송한 선교 본부입니다.", historicalBackground: "로마 제국 3대 도시 중 하나로, 유대인과 이방인이 함께 어우러져 이방 선교의 전초 기지가 되었습니다." },
  { name: "구브로 (키프로스)", modernLocation: "키프로스 섬", lat: 34.9167, lng: 33.2000, event: "바나바의 고향이자 바울의 1차 전도여행 첫 방문지로, 총독 서기오 바울이 믿게 된 섬입니다.", historicalBackground: "안디옥 항구 실루기아에서 배로 닿는 지중해 동부의 전략적 섬으로, 살라미와 바보에서 복음이 전해졌습니다." },
  { name: "에베소", modernLocation: "튀르키예 서부 셀추크 인근", lat: 37.9411, lng: 27.3419, event: "바울이 약 3년간 두란노 서원에서 가르치며 소아시아 전역에 복음을 전한 핵심 도시입니다.", historicalBackground: "아데미 신전이 있던 로마 아시아 주의 수도였으며, 에베소서와 요한계시록 첫 교회의 무대입니다." },
  { name: "빌립보", modernLocation: "그리스 북부 필리피", lat: 41.0131, lng: 24.2869, event: "바울이 마게도냐 환상을 보고 유럽 대륙에 처음 세운 교회로, 루디아와 간수가 회심한 곳입니다.", historicalBackground: "로마 퇴역 군인들이 정착한 식민 도시이자 동서를 잇는 에그나티아 가도의 요충지였습니다." },
  { name: "데살로니가", modernLocation: "그리스 테살로니키", lat: 40.6401, lng: 22.9444, event: "바울이 세 안식일간 복음을 전해 믿음의 본이 되는 교회를 세우고 서신을 보낸 항구 도시입니다.", historicalBackground: "마게도냐 주의 수도이자 에게해 북부의 번화한 자유 무역 도시였습니다." },
  { name: "아덴 (아테네)", modernLocation: "그리스 아테네", lat: 37.9715, lng: 23.7257, event: "바울이 아레오바고에서 '알지 못하는 신'을 언급하며 창조주 하나님과 부활을 변증한 곳입니다.", historicalBackground: "그리스 철학과 학문의 중심지로, 에피쿠로스와 스토아 학파 철학자들에게 복음이 선포되었습니다." },
  { name: "고린도", modernLocation: "그리스 고린도", lat: 37.9058, lng: 22.8803, event: "바울이 아굴라·브리스길라와 함께 1년 6개월간 머물며 교회를 세운 아가야 주의 중심지입니다.", historicalBackground: "동서 두 바다를 잇는 지협에 자리한 상업 항구로, 고린도전·후서와 로마서가 기록된 무대입니다." },
  { name: "로마", modernLocation: "이탈리아 로마", lat: 41.9028, lng: 12.4964, event: "사도 바울이 가택 연금 중에도 담대히 하나님 나라를 전하며 옥중서신을 기록한 제국의 수도입니다.", historicalBackground: "사도행전의 마지막 무대이자 땅 끝까지 이르는 복음 전파의 상징적 정점이 된 도시입니다." },
  { name: "밧모섬", modernLocation: "그리스 에게해 파트모스 섬", lat: 37.3090, lng: 26.5470, event: "사도 요한이 유배 중에 부활하신 주님의 계시를 받아 요한계시록을 기록한 섬입니다.", historicalBackground: "소아시아 에베소 남서쪽 에게해의 작은 바위섬으로, 로마 제국의 정치·종교 유배지였습니다." }
];

// 검증된 구약·신약 주요 지명·강·산 표준 좌표 (exact: true는 정확히 일치할 때만 매칭해 오탐 방지)
const BIBLICAL_COORDS = [
  { keys: ["요단 나루터","요단강 나루터","요단 건널목"], lat: 32.1028, lng: 35.5345 },
  { keys: ["요단강","요단 강","요단 계곡","요단"], lat: 32.1028, lng: 35.5345 },
  { keys: ["길르앗 미스바","라못 길르앗"], lat: 32.5560, lng: 35.9900 },
  { keys: ["길르앗","길르앗 산지"], lat: 32.2800, lng: 35.8200 },
  { keys: ["사본"], lat: 32.2010, lng: 35.5950 },
  { keys: ["에브라임","에브라임 산지","에브라임 지파"], lat: 32.0500, lng: 35.2200 },
  { keys: ["암몬","암몬 땅","암몬 자손","랍바"], lat: 31.9544, lng: 35.9344 },
  { keys: ["므낫세","므낫세 지파"], lat: 32.3500, lng: 35.2200 },
  { keys: ["예루살렘","시온","예루살렘 성"], lat: 31.7781, lng: 35.2354 },
  { keys: ["여리고","예리코"], lat: 31.8711, lng: 35.4444 },
  { keys: ["벧엘"], lat: 31.9419, lng: 35.2219 },
  { keys: ["헤브론"], lat: 31.5247, lng: 35.1107 },
  { keys: ["세겜"], lat: 32.2136, lng: 35.2817 },
  { keys: ["실로"], lat: 32.0558, lng: 35.2897 },
  { keys: ["베들레헴"], lat: 31.7054, lng: 35.2024 },
  { keys: ["브엘세바"], lat: 31.2448, lng: 34.8407 },
  { keys: ["갈릴리","갈릴리 호수","긴네렛"], lat: 32.8231, lng: 35.5831 },
  { keys: ["사해","염해"], lat: 31.5590, lng: 35.4732 },
  { keys: ["갈멜산","갈멜"], lat: 32.7350, lng: 35.0444 },
  { keys: ["사마리아"], lat: 32.2764, lng: 35.1903 },
  { keys: ["시내산","호렙산"], lat: 28.5392, lng: 33.9750 },
  { keys: ["애굽","고센"], lat: 30.7865, lng: 31.8300 },
  { keys: ["바벨론","바빌론"], lat: 32.5364, lng: 44.4208 },
  { keys: ["니느웨","앗수르"], lat: 36.3594, lng: 43.1528 },
  { keys: ["갈대아 우르"], lat: 30.9628, lng: 46.1031 },
  { keys: ["우르"], lat: 30.9628, lng: 46.1031, exact: true },
  { keys: ["하란"], lat: 36.8667, lng: 39.0333 },
  { keys: ["다메섹","아람"], lat: 33.5138, lng: 36.2765 },
  { keys: ["두로"], lat: 33.2705, lng: 35.2038 },
  { keys: ["시돈"], lat: 33.5606, lng: 35.3758 },
  { keys: ["블레셋","가사"], lat: 31.5017, lng: 34.4668 },
  { keys: ["아스돗"], lat: 31.7580, lng: 34.6570 },
  { keys: ["아스글론"], lat: 31.6628, lng: 34.5478 },
  { keys: ["모압","모압 평지"], lat: 31.4980, lng: 35.7830 },
  { keys: ["에돔","세일산"], lat: 30.7375, lng: 35.6033 },
  { keys: ["바산"], lat: 32.8500, lng: 36.1000 },
  { keys: ["텔 단","단 지파"], lat: 33.2490, lng: 35.6522 },
  { keys: ["단"], lat: 33.2490, lng: 35.6522, exact: true },
  { keys: ["기브온"], lat: 31.8475, lng: 35.1856 },
  { keys: ["길갈"], lat: 31.8750, lng: 35.4750 },
  { keys: ["엔게디"], lat: 31.4628, lng: 35.3886 },
  { keys: ["므깃도"], lat: 32.5852, lng: 35.1844 },
  { keys: ["하솔"], lat: 33.0167, lng: 35.5681 },
  { keys: ["야복강","야복"], lat: 32.1950, lng: 35.6500 },
  { keys: ["아르논강","아르논"], lat: 31.4660, lng: 35.7500 },
  { keys: ["기손강","기손"], lat: 32.7200, lng: 35.1200 },
  { keys: ["수산 성","수산"], lat: 32.1892, lng: 48.2436 },
  { keys: ["아라랏 산","아라랏"], lat: 39.7024, lng: 44.2991 },
  // 신약 및 바울 전도여행 주요 지명
  { keys: ["나사렛"], lat: 32.7019, lng: 35.3035 },
  { keys: ["가버나움"], lat: 32.8803, lng: 35.5753 },
  { keys: ["벳새다"], lat: 32.9100, lng: 35.6305 },
  { keys: ["갈릴리 가나"], lat: 32.7467, lng: 35.3389 },
  { keys: ["가나"], lat: 32.7467, lng: 35.3389, exact: true },
  { keys: ["디베랴","디베랴 바다"], lat: 32.7940, lng: 35.5300 },
  { keys: ["베다니"], lat: 31.7717, lng: 35.2614 },
  { keys: ["감람산","겟세마네"], lat: 31.7780, lng: 35.2450 },
  { keys: ["엠마오"], lat: 31.8390, lng: 34.9890 },
  { keys: ["수가","수가성"], lat: 32.2128, lng: 35.2856 },
  { keys: ["가이사랴 빌립보"], lat: 33.2480, lng: 35.6940 },
  { keys: ["가이사랴"], lat: 32.5000, lng: 34.8920 },
  { keys: ["욥바"], lat: 32.0543, lng: 34.7516 },
  { keys: ["비시디아 안디옥"], lat: 38.3042, lng: 31.1897 },
  { keys: ["수리아 안디옥","안디옥"], lat: 36.2021, lng: 36.1606 },
  { keys: ["다소"], lat: 36.9165, lng: 34.8951 },
  { keys: ["구브로","살라미","바보"], lat: 34.9167, lng: 33.2000 },
  { keys: ["버가"], lat: 36.9608, lng: 30.8533 },
  { keys: ["이고니온"], lat: 37.8715, lng: 32.4846 },
  { keys: ["루스드라"], lat: 37.5750, lng: 32.4530 },
  { keys: ["더베"], lat: 37.3500, lng: 33.3600 },
  { keys: ["드로아"], lat: 39.7520, lng: 26.1530 },
  { keys: ["빌립보"], lat: 41.0131, lng: 24.2869 },
  { keys: ["데살로니가"], lat: 40.6401, lng: 22.9444 },
  { keys: ["베뢰아"], lat: 40.5244, lng: 22.2024 },
  { keys: ["아덴","아테네","아레오바고"], lat: 37.9715, lng: 23.7257 },
  { keys: ["고린도"], lat: 37.9058, lng: 22.8803 },
  { keys: ["에베소"], lat: 37.9411, lng: 27.3419 },
  { keys: ["밀레도"], lat: 37.5308, lng: 27.2783 },
  { keys: ["골로새"], lat: 37.7867, lng: 29.2617 },
  { keys: ["라오디게아"], lat: 37.8358, lng: 29.1086 },
  { keys: ["서머나"], lat: 38.4192, lng: 27.1287 },
  { keys: ["버가모"], lat: 39.1214, lng: 27.1806 },
  { keys: ["두아디라"], lat: 38.9186, lng: 27.8397 },
  { keys: ["사데"], lat: 38.4883, lng: 28.0403 },
  { keys: ["빌라델비아"], lat: 38.3508, lng: 28.5167 },
  { keys: ["그레데","미항"], lat: 35.2401, lng: 24.8093 },
  { keys: ["멜리데","몰타"], lat: 35.9375, lng: 14.3754 },
  { keys: ["로마"], lat: 41.9028, lng: 12.4964 },
  { keys: ["밧모섬","밧모"], lat: 37.3090, lng: 26.5470 }
];
