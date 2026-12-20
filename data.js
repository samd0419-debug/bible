// =============================================================================
// data.js — 다바르 구약 원어 성경 정적 데이터 및 기본 설정 상수
// =============================================================================

const PROXY_URL = "https://davar-bible-proxy.samd0419.workers.dev";

const BOOKS = [
  [1,"창세기",50,"genesis"],[2,"출애굽기",40,"exodus"],[3,"레위기",27,"leviticus"],
  [4,"민수기",36,"numbers"],[5,"신명기",34,"deuteronomy"],[6,"여호수아",24,"joshua"],
  [7,"사사기",21,"judges"],[8,"룻기",4,"ruth"],[9,"사무엘상",31,"1_samuel"],
  [10,"사무엘하",24,"2_samuel"],[11,"열왕기상",22,"1_kings"],[12,"열왕기하",25,"2_kings"],
  [13,"역대상",29,"1_chronicles"],[14,"역대하",36,"2_chronicles"],[15,"에스라",10,"ezra"],
  [16,"느헤미야",13,"nehemiah"],[17,"에스더",10,"esther"],[18,"욥기",42,"job"],
  [19,"시편",150,"psalms"],[20,"잠언",31,"proverbs"],[21,"전도서",12,"ecclesiastes"],
  [22,"아가",8,"songs"],[23,"이사야",66,"isaiah"],[24,"예레미야",52,"jeremiah"],
  [25,"예레미야애가",5,"lamentations"],[26,"에스겔",48,"ezekiel"],[27,"다니엘",12,"daniel"],
  [28,"호세아",14,"hosea"],[29,"요엘",3,"joel"],[30,"아모스",9,"amos"],
  [31,"오바댜",1,"obadiah"],[32,"요나",4,"jonah"],[33,"미가",7,"micah"],
  [34,"나훔",3,"nahum"],[35,"하박국",3,"habakkuk"],[36,"스바냐",3,"zephaniah"],
  [37,"학개",2,"haggai"],[38,"스가랴",14,"zechariah"],[39,"말라기",4,"malachi"]
].map(([id, name, chapters, slug]) => ({ id, name, chapters, slug }));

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
  }
};

const SPEED_MIN = 0.85;
const SPEED_MAX = 2.0;
const ADMIN_PASSCODE = "davar0419";
const ADMIN_KEY = "davar_admin_v1";
const SPEED_KEY = "davar_speed_v1";
const GUIDE_SEEN_KEY = "davar_guide_seen_v1";

const ICON_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>`;
const ICON_SPK = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;

const TOTAL_OT_CHAPTERS = BOOKS.reduce((acc, b) => acc + b.chapters, 0); // 929장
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
  "OBA","JON","MIC","NAM","HAB","ZEP","HAG","ZEC","MAL"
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

// 검증된 구약 주요 지명·강·산 표준 좌표 (exact: true는 정확히 일치할 때만 매칭해 오탐 방지)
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
  { keys: ["아라랏 산","아라랏"], lat: 39.7024, lng: 44.2991 }
];
