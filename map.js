// =============================================================================
// map.js — 다바르 · 로고스 성경 역사 아틀라스 v3
// (8대 시대 영토 · 12지파 · 출애굽/아브라함/포로귀환/바울 1~3차·로마압송 분리 · 지도 회전 · 뷰 유지)
// =============================================================================

let bibleMap = null;
let mapMarkersLayer = null;
let mapTerrLayer = null;
let mapTribesLayer = null;
let mapRouteLayer = null;
let mapBaseTileLayer = null;
let mapAncientRefLayer = null;
let mapStageEl = null;

let mapViewMode = "passage"; // "passage" | "theme:<id>" | "atlas" | "nt_atlas"
let currentMapPlaces = [];
let mapBaseMode = "ancient"; // "ancient" | "modern" | "satellite"
let mapBearing = 0; // 지도 회전 각도 (0 ~ 359)
let mapLayers = {
  territories: true,
  routes: true,
  tribes: false
};
let activePaulFilter = "paul1"; // "paul1" | "paul2" | "paul3" | "paul4" | "gospels" | "all"
let mapStyleInjected = false;

// -----------------------------------------------------------------------------
// 1. 내장 성경 역사 아틀라스 데이터 (AI 호출 0원 · 즉시 로딩)
// -----------------------------------------------------------------------------
const TWELVE_TRIBES = [
  { name: "아셀", color: "#38bdf8", coords: [[33.24, 35.18], [33.24, 35.38], [32.78, 35.22], [32.78, 35.02]] },
  { name: "납달리", color: "#2dd4bf", coords: [[33.26, 35.38], [33.26, 35.63], [32.72, 35.56], [32.74, 35.36]] },
  { name: "스불론", color: "#a78bfa", coords: [[32.82, 35.14], [32.82, 35.38], [32.65, 35.36], [32.66, 35.12]] },
  { name: "잇사갈", color: "#f472b6", coords: [[32.72, 35.26], [32.72, 35.56], [32.48, 35.55], [32.50, 35.25]] },
  { name: "므낫세(서)", color: "#fbbf24", coords: [[32.64, 34.88], [32.50, 35.55], [32.16, 35.52], [32.18, 34.82]] },
  { name: "므낫세(동)", color: "#f59e0b", coords: [[33.22, 35.64], [33.14, 36.22], [32.44, 36.14], [32.46, 35.58]] },
  { name: "에브라임", color: "#34d399", coords: [[32.18, 34.86], [32.16, 35.52], [31.92, 35.48], [31.94, 34.92]] },
  { name: "갓", color: "#60a5fa", coords: [[32.45, 35.58], [32.42, 36.02], [31.82, 35.95], [31.80, 35.55]] },
  { name: "단", color: "#fb7185", coords: [[32.15, 34.76], [32.15, 34.97], [31.79, 34.95], [31.79, 34.70]] },
  { name: "베냐민", color: "#c084fc", coords: [[31.94, 35.02], [31.92, 35.52], [31.76, 35.50], [31.76, 35.02]] },
  { name: "르우벤", color: "#f97316", coords: [[31.80, 35.55], [31.82, 35.98], [31.46, 35.92], [31.46, 35.55]] },
  { name: "유다", color: "#e2b07a", coords: [[31.78, 34.74], [31.76, 35.48], [31.02, 35.38], [31.08, 34.62]] },
  { name: "시므온", color: "#fb923c", coords: [[31.40, 34.63], [31.36, 35.02], [31.06, 34.99], [31.09, 34.58]] }
];

const PAUL_ROUTE_PLACES = {
  paul1: [
    {
      name: "수리아 안디옥", lat: 36.20, lng: 36.16, modernLocation: "튀르키예 남부 안타키아",
      accuracy: "고고학 확인",
      event: "1차 전도여행 파송 · 바울과 바나바가 성령의 인도하심으로 출발한 선교 본부",
      historicalBackground: "제자들이 처음 ‘그리스도인’이라 불린 로마 제국 3대 도시 중 하나입니다.",
      persons: ["바울", "바나바", "마가 요한"],
      verses: [{ label: "행 13:2", b: 44, c: 13, v: 2 }]
    },
    {
      name: "구브로 (살라미 · 바보)", lat: 34.77, lng: 32.42, modernLocation: "키프로스 서부 파포스",
      accuracy: "고고학 확인",
      event: "총독 서기오 바울이 복음을 믿고 사울이 ‘바울’로 불리기 시작함",
      historicalBackground: "바나바의 고향 섬으로, 이방인 고위 관료에게 복음이 전해진 첫 관문입니다.",
      persons: ["바울", "바나바", "서기오 바울"],
      verses: [{ label: "행 13:9", b: 44, c: 13, v: 9 }]
    },
    {
      name: "버가 (밤빌리아)", lat: 36.96, lng: 30.85, modernLocation: "튀르키예 안탈리아 인근 페르게",
      accuracy: "고고학 확인",
      event: "소아시아 상륙 항구 · 마가 요한이 예루살렘으로 돌아감",
      historicalBackground: "타우루스 산맥을 넘어 내륙 고원(갈라디아)으로 올라가는 길목입니다.",
      persons: ["바울", "바나바", "마가 요한"],
      verses: [{ label: "행 13:13", b: 44, c: 13, v: 13 }]
    },
    {
      name: "비시디아 안디옥", lat: 38.30, lng: 31.19, modernLocation: "튀르키예 이스파르타 주 얄바치",
      accuracy: "고고학 확인",
      event: "회당에서 바울의 첫 대표 설교를 전하고 이방인 선교를 본격 선언함",
      historicalBackground: "해발 약 1,150m 고원 위의 로마 식민 도시로 갈라디아 선교의 거점이었습니다.",
      persons: ["바울", "바나바"],
      verses: [{ label: "행 13:46", b: 44, c: 13, v: 46 }]
    },
    {
      name: "이고니온 · 루스드라 · 더베", lat: 37.58, lng: 32.45, modernLocation: "튀르키예 코니아 남부",
      accuracy: "고고학 확인",
      event: "앉은뱅이를 고치고 돌에 맞고도 다시 성에 들어가 교회를 세우고 장로들을 세움",
      historicalBackground: "더베까지 복음을 전한 뒤 왔던 길을 되돌아가며 각 교회를 굳건히 세웠습니다.",
      persons: ["바울", "바나바"],
      verses: [{ label: "행 14:19", b: 44, c: 14, v: 19 }, { label: "행 14:22", b: 44, c: 14, v: 22 }]
    }
  ],
  paul2: [
    {
      name: "수리아 안디옥", lat: 36.20, lng: 36.16, modernLocation: "튀르키예 남부 안타키아",
      accuracy: "고고학 확인",
      event: "2차 전도여행 출발 · 실라와 함께 육로로 소아시아 교회를 돌아보기 위해 떠남",
      historicalBackground: "예루살렘 공의회 이후 이방인 신자들에게 자유의 편지를 전하며 선교를 확장했습니다.",
      persons: ["바울", "실라"],
      verses: [{ label: "행 15:40", b: 44, c: 15, v: 40 }]
    },
    {
      name: "더베 · 루스드라", lat: 37.58, lng: 32.45, modernLocation: "튀르키예 코니아 남부",
      accuracy: "고고학 확인",
      event: "평생의 동역자 디모데를 만나 선교팀에 합류시킴",
      historicalBackground: "1차 여행에서 세운 갈라디아 교회들을 다시 방문해 믿음을 굳건히 했습니다.",
      persons: ["바울", "실라", "디모데"],
      verses: [{ label: "행 16:1", b: 44, c: 16, v: 1 }]
    },
    {
      name: "드로아", lat: 39.75, lng: 26.16, modernLocation: "튀르키예 북서부 알렉산드리아 트로아스",
      accuracy: "고고학 확인",
      event: "마게도냐인의 환상을 보고 아시아에서 유럽 대륙으로 건너간 항구",
      historicalBackground: "이곳에서 사도행전 저자 누가가 동행하기 시작합니다(‘우리’ 표현 시작).",
      persons: ["바울", "실라", "디모데", "누가"],
      verses: [{ label: "행 16:9", b: 44, c: 16, v: 9 }]
    },
    {
      name: "빌립보", lat: 41.01, lng: 24.29, modernLocation: "그리스 북동부 필리피 유적",
      accuracy: "고고학 확인",
      event: "유럽 최초의 교회 설립 · 루디아와 간수가 회심한 로마 식민지",
      historicalBackground: "감옥에서 한밤중에 찬송할 때 지진이 일어나 간수의 온 집이 세례를 받았습니다.",
      persons: ["바울", "실라", "루디아"],
      verses: [{ label: "행 16:14", b: 44, c: 16, v: 14 }, { label: "행 16:31", b: 44, c: 16, v: 31 }]
    },
    {
      name: "데살로니가 · 베뢰아", lat: 40.64, lng: 22.94, modernLocation: "그리스 테살로니키 · 베리아",
      accuracy: "고고학 확인",
      event: "세 안식일간 복음을 전하고, 베뢰아 성도들이 날마다 성경을 상고함",
      historicalBackground: "마게도냐 수도 데살로니가와 내륙 베뢰아에 굳건한 복음의 씨앗이 뿌려졌습니다.",
      persons: ["바울", "실라", "디모데"],
      verses: [{ label: "행 17:11", b: 44, c: 17, v: 11 }]
    },
    {
      name: "아덴 (아테네)", lat: 37.98, lng: 23.73, modernLocation: "그리스 아테네 아레오바고",
      accuracy: "고고학 확인",
      event: "아레오바고에서 ‘알지 못하는 신’을 인용해 창조주 하나님과 부활을 변증함",
      historicalBackground: "스토아·에피쿠로스 철학자들 앞에서 복음을 전했고 디오누시오가 믿었습니다.",
      persons: ["바울", "디오누시오"],
      verses: [{ label: "행 17:22", b: 44, c: 17, v: 22 }]
    },
    {
      name: "고린도", lat: 37.91, lng: 22.88, modernLocation: "그리스 코린토스 유적",
      accuracy: "고고학 확인",
      event: "아굴라·브리스길라와 동역하며 1년 6개월간 머물러 교회를 세우고 데살로니가서 기록",
      historicalBackground: "동서 해상 무역의 중심지이자 갈리오 총독의 재판석(베마)이 남아 있는 도시입니다.",
      persons: ["바울", "아굴라", "브리스길라"],
      verses: [{ label: "행 18:11", b: 44, c: 18, v: 11 }]
    },
    {
      name: "에베소 · 가이사랴 (귀환)", lat: 37.94, lng: 27.34, modernLocation: "튀르키예 서부 셀축 인근",
      accuracy: "고고학 확인",
      event: "잠시 들러 회당에서 변론한 뒤 3차 여행 재방문을 약속하고 예루살렘·안디옥으로 귀환",
      historicalBackground: "아굴라와 브리스길라가 남아 훗날 3차 전도여행의 토대를 닦았습니다.",
      persons: ["바울", "아굴라", "브리스길라"],
      verses: [{ label: "행 18:19", b: 44, c: 18, v: 19 }]
    }
  ],
  paul3: [
    {
      name: "수리아 안디옥", lat: 36.20, lng: 36.16, modernLocation: "튀르키예 남부 안타키아",
      accuracy: "고고학 확인",
      event: "3차 전도여행 출발 · 갈라디아와 브루기아 땅을 차례로 다니며 제자들을 굳게 함",
      historicalBackground: "예루살렘 교회를 돕기 위한 이방 교회 연보 모금도 이 여정의 중요한 사역이었습니다.",
      persons: ["바울"],
      verses: [{ label: "행 18:23", b: 44, c: 18, v: 23 }]
    },
    {
      name: "에베소", lat: 37.94, lng: 27.34, modernLocation: "튀르키예 이즈미르 주 셀축",
      accuracy: "고고학 확인",
      event: "두란노 서원에서 2년간 날마다 강론해 아시아 전역에 말씀이 퍼짐 (약 3년 사역)",
      historicalBackground: "이곳에서 고린도전서를 기록했으며, 아데미 은장색 소동 이후 마게도냐로 이동했습니다.",
      persons: ["바울", "아볼로", "디모데", "아굴라"],
      verses: [{ label: "행 19:9", b: 44, c: 19, v: 9 }, { label: "고전 16:8", b: 46, c: 16, v: 8 }]
    },
    {
      name: "마게도냐 (빌립보)", lat: 41.01, lng: 24.29, modernLocation: "그리스 북동부 필리피",
      accuracy: "고고학 확인",
      event: "마게도냐 교회들을 권면하고 고린도후서를 기록함",
      historicalBackground: "가난한 중에도 기쁨으로 연보에 동참한 마게도냐 성도들의 본이 기록된 곳입니다.",
      persons: ["바울", "디도", "디모데"],
      verses: [{ label: "행 20:1", b: 44, c: 20, v: 1 }, { label: "고후 8:1", b: 47, c: 8, v: 1 }]
    },
    {
      name: "고린도 (헬라)", lat: 37.91, lng: 22.88, modernLocation: "그리스 코린토스",
      accuracy: "고고학 확인",
      event: "겨울 석 달을 머물며 복음의 정수인 로마서를 기록함",
      historicalBackground: "예루살렘 방문 후 로마와 서바나(스페인)까지 복음을 전할 비전을 품었습니다.",
      persons: ["바울", "뵈뵈", "가이오"],
      verses: [{ label: "행 20:3", b: 44, c: 20, v: 3 }, { label: "롬 15:25", b: 45, c: 15, v: 25 }]
    },
    {
      name: "드로아", lat: 39.75, lng: 26.16, modernLocation: "튀르키예 북서부 트로아스",
      accuracy: "고고학 확인",
      event: "밤중까지 강론하다 창에서 떨어진 청년 유두고를 살리신 곳",
      historicalBackground: "주일 첫날 떡을 떼며 예배한 초대교회 주일 예배의 소중한 기록이 담겨 있습니다.",
      persons: ["바울", "누가", "유두고"],
      verses: [{ label: "행 20:9", b: 44, c: 20, v: 9 }]
    },
    {
      name: "밀레도", lat: 37.53, lng: 27.28, modernLocation: "튀르키예 서부 밀레토스 유적",
      accuracy: "고고학 확인",
      event: "에베소 교회 장로들을 불러 눈물의 고별 설교를 남김",
      historicalBackground: "“나의 달려갈 길과 주 예수께 받은 사명을 마치려 함에는 나의 생명조차 귀한 것으로 여기지 아니하노라”고 고백했습니다.",
      persons: ["바울", "에베소 장로들"],
      verses: [{ label: "행 20:24", b: 44, c: 20, v: 24 }]
    },
    {
      name: "두로 · 가이사랴 · 예루살렘", lat: 31.78, lng: 35.23, modernLocation: "이스라엘 예루살렘",
      accuracy: "고고학 확인",
      event: "결박과 환난 예고를 듣고도 예루살렘에 올라가 이방 교회 연보를 전달하고 체포됨",
      historicalBackground: "3차 전도여행의 종착지이자 로마 압송 여정의 시작점이 되었습니다.",
      persons: ["바울", "야고보", "아가보"],
      verses: [{ label: "행 21:13", b: 44, c: 21, v: 13 }, { label: "행 21:17", b: 44, c: 21, v: 17 }]
    }
  ],
  paul4: [
    {
      name: "가이사랴", lat: 32.50, lng: 34.89, modernLocation: "이스라엘 해안 카이사레아",
      accuracy: "고고학 확인",
      event: "2년간 구금되어 벨릭스·베스도·아그립바 왕 앞에서 복음을 변증하고 가이사께 상소함",
      historicalBackground: "백부장 율리오의 호송 아래 로마행 항해가 시작된 로마 총독부 소재지입니다.",
      persons: ["바울", "누가", "율리오", "아그립바"],
      verses: [{ label: "행 26:29", b: 44, c: 26, v: 29 }, { label: "행 27:1", b: 44, c: 27, v: 1 }]
    },
    {
      name: "무라 (루기아)", lat: 36.26, lng: 29.99, modernLocation: "튀르키예 남부 뎀레",
      accuracy: "고고학 확인",
      event: "이탈리아로 가는 알렉산드리아 곡물 선박으로 갈아탄 항구",
      historicalBackground: "늦가을 항해 위험 시기에 접어들어 험난한 지중해 항해가 시작되었습니다.",
      persons: ["바울", "율리오"],
      verses: [{ label: "행 27:5", b: 44, c: 27, v: 5 }]
    },
    {
      name: "그레데 (미항)", lat: 34.93, lng: 24.80, modernLocation: "그리스 크레타 섬 남안 칼리 리메네스",
      accuracy: "고고학 확인",
      event: "바울의 경고에도 출항했다가 광풍 ‘유라굴로’를 만나 14일간 표류함",
      historicalBackground: "절망 속에서 바울이 천사의 약속을 전하며 배 안 276명을 위로했습니다.",
      persons: ["바울", "율리오"],
      verses: [{ label: "행 27:14", b: 44, c: 27, v: 14 }, { label: "행 27:24", b: 44, c: 27, v: 24 }]
    },
    {
      name: "멜리데 (몰타)", lat: 35.94, lng: 14.38, modernLocation: "지중해 몰타 섬 (세인트폴 만)",
      accuracy: "고고학 유력",
      event: "배가 파선했으나 전원 구조되고, 독사에 물려도 무사하며 추장 부친을 고침",
      historicalBackground: "석 달간 겨울을 나며 섬 주민들에게 하나님의 능력을 드러냈습니다.",
      persons: ["바울", "누가", "보블리오"],
      verses: [{ label: "행 28:1", b: 44, c: 28, v: 1 }]
    },
    {
      name: "수라구사 · 보디올", lat: 40.82, lng: 14.12, modernLocation: "이탈리아 시라쿠사 · 나폴리 인근 포추올리",
      accuracy: "고고학 확인",
      event: "이탈리아 본토 상륙 · 로마 교회의 형제들이 압비오 광장까지 마중 나옴",
      historicalBackground: "형제들을 만난 바울이 하나님께 감사하고 담대한 마음을 얻었습니다.",
      persons: ["바울", "로마 성도들"],
      verses: [{ label: "행 28:13", b: 44, c: 28, v: 13 }, { label: "행 28:15", b: 44, c: 28, v: 15 }]
    },
    {
      name: "로마", lat: 41.90, lng: 12.50, modernLocation: "이탈리아 수도 로마",
      accuracy: "고고학 확인",
      event: "셋집에서 2년간 담대히 하나님 나라를 전하며 옥중서신(엡·빌·골·몬)을 기록함",
      historicalBackground: "사도행전의 마지막 무대이자 땅 끝까지 이르는 복음의 승리를 보여 주는 도성입니다.",
      persons: ["바울", "누가", "오네시모"],
      verses: [{ label: "행 28:30", b: 44, c: 28, v: 30 }, { label: "빌 1:12", b: 50, c: 1, v: 12 }]
    }
  ]
};

const HISTORICAL_ATLAS = {
  periods: [
    {
      id: "patriarchs",
      shortTitle: "족장 시대",
      title: "족장 시대 · 아브라함의 여정",
      color: "#e2b07a",
      sequential: true,
      summary: "아브라함이 갈대아 우르에서 부르심을 받아 하란을 거쳐 가나안 땅으로 이주하고, 이삭과 야곱을 거쳐 애굽 고센 땅에 정착하기까지의 무대입니다. (창세기 · 욥기)",
      territories: [
        { name: "메소포타미아 (갈대아·아람)", fill: "#f59e0b", stroke: "#fcd34d", coords: [[37.2, 38.2], [37.1, 43.2], [32.6, 46.8], [30.2, 47.0], [31.2, 43.8], [35.4, 38.0]] },
        { name: "가나안 땅", fill: "#2dd4bf", stroke: "#5eead4", coords: [[33.3, 35.1], [33.3, 35.7], [31.0, 35.5], [31.0, 34.4], [32.6, 34.8]] },
        { name: "애굽 (나일 삼각주)", fill: "#fb7185", stroke: "#fda4af", coords: [[31.5, 29.8], [31.4, 32.4], [28.4, 32.2], [28.4, 30.2]] }
      ],
      routes: [
        {
          id: "abraham",
          name: "아브라함의 이주 경로",
          color: "#f59e0b",
          dash: "7, 6",
          coords: [
            [30.96, 46.10], [32.54, 44.42], [34.90, 41.20], [36.86, 39.03],
            [35.20, 36.80], [33.51, 36.28], [32.21, 35.28], [31.93, 35.22],
            [31.52, 35.11], [31.24, 34.84], [30.79, 31.83]
          ]
        }
      ],
      places: [
        {
          name: "갈대아 우르", lat: 30.96, lng: 46.10, modernLocation: "이라크 남부 텔 엘 무카야르",
          accuracy: "고고학 확인",
          event: "아브라함의 출생지이자 하나님께서 처음 부르신 곳",
          historicalBackground: "수메르·바벨론 문명의 중심 도시로 지구라트(신전 탑) 유적이 남아 있습니다.",
          persons: ["아브라함", "데라", "사라", "롯"],
          verses: [{ label: "창 11:31", b: 1, c: 11, v: 31 }, { label: "창 12:1", b: 1, c: 12, v: 1 }]
        },
        {
          name: "하란", lat: 36.86, lng: 39.03, modernLocation: "튀르키예 남동부 샨르우르파 인근",
          accuracy: "고고학 확인",
          event: "데라가 머물다 별세하고 아브라함이 75세에 가나안으로 떠난 곳",
          historicalBackground: "메소포타미아와 가나안을 잇는 대상 무역의 요충지였으며, 훗날 야곱이 라반의 집에서 20년간 머물렀습니다.",
          persons: ["아브라함", "데라", "야곱", "리브가"],
          verses: [{ label: "창 12:4", b: 1, c: 12, v: 4 }, { label: "창 29:4", b: 1, c: 29, v: 4 }]
        },
        {
          name: "세겜", lat: 32.21, lng: 35.28, modernLocation: "팔레스타인 나블루스 인근 텔 발라타",
          accuracy: "고고학 확인",
          event: "아브라함이 가나안에서 처음으로 제단을 쌓은 곳",
          historicalBackground: "에발산과 그리심산 사이 길목에 자리한 가나안 중앙의 전략적 성읍입니다.",
          persons: ["아브라함", "야곱", "요셉"],
          verses: [{ label: "창 12:6", b: 1, c: 12, v: 6 }]
        },
        {
          name: "벧엘", lat: 31.93, lng: 35.22, modernLocation: "예루살렘 북쪽 베이틴",
          accuracy: "유력 추정",
          event: "아브라함이 제단을 쌓고, 야곱이 하늘 사닥다리 꿈을 꾼 곳",
          historicalBackground: "‘하나님의 집’이라는 뜻으로, 족장들의 신앙 고백이 서린 산지 성읍입니다.",
          persons: ["아브라함", "야곱"],
          verses: [{ label: "창 12:8", b: 1, c: 12, v: 8 }, { label: "창 28:19", b: 1, c: 28, v: 19 }]
        },
        {
          name: "헤브론 (마므레)", lat: 31.52, lng: 35.11, modernLocation: "이스라엘/팔레스타인 알칼릴",
          accuracy: "고고학 확인",
          event: "아브라함의 주요 거주지이자 막벨라 굴(족장들의 묘지)이 있는 곳",
          historicalBackground: "유다 산지의 고지대 성읍으로 아브라함·이삭·야곱 부부가 안장되었습니다.",
          persons: ["아브라함", "사라", "이삭", "야곱"],
          verses: [{ label: "창 13:18", b: 1, c: 13, v: 18 }, { label: "창 23:19", b: 1, c: 23, v: 19 }]
        },
        {
          name: "브엘세바", lat: 31.24, lng: 34.84, modernLocation: "이스라엘 남부 베르셰바",
          accuracy: "고고학 확인",
          event: "아브라함과 이삭이 우물을 파고 언약을 맺은 남방 경계",
          historicalBackground: "네게브 사막 초입의 오아시스 도시로 ‘단에서 브엘세바까지’의 남쪽 기준점입니다.",
          persons: ["아브라함", "이삭", "야곱"],
          verses: [{ label: "창 21:31", b: 1, c: 21, v: 31 }, { label: "창 46:1", b: 1, c: 46, v: 1 }]
        },
        {
          name: "애굽 고센 땅", lat: 30.79, lng: 31.83, modernLocation: "이집트 나일 삼각주 동부 와디 투밀라트",
          accuracy: "유력 추정",
          event: "요셉이 총리가 되어 야곱의 온 가족 70명을 초청해 정착시킨 땅",
          historicalBackground: "목축에 적합한 비옥한 삼각주 동편 지대로, 훗날 출애굽의 출발지가 됩니다.",
          persons: ["요셉", "야곱"],
          verses: [{ label: "창 47:6", b: 1, c: 47, v: 6 }]
        }
      ]
    },
    {
      id: "exodus",
      shortTitle: "출애굽 · 광야",
      title: "출애굽 · 광야 40년 여정",
      color: "#f97316",
      sequential: true,
      summary: "애굽 고센(라암셋)을 출발해 홍해를 건너 시내산에서 율법을 받고, 가데스 바네아와 에돔 우회를 거쳐 모압 평지·여리고 앞까지 이른 40년 여정입니다. (전통 시내산 추정 경로 기준 · 출애굽기~신명기)",
      territories: [
        { name: "애굽 (고센 포함)", fill: "#fb7185", stroke: "#fda4af", coords: [[31.4, 30.2], [31.2, 32.5], [28.4, 32.5], [28.4, 30.2]] },
        { name: "시내 반도 광야", fill: "#f59e0b", stroke: "#fcd34d", coords: [[31.1, 32.6], [30.9, 34.7], [29.5, 34.9], [27.8, 34.3], [28.6, 33.1], [30.0, 32.5]] },
        { name: "미디안", fill: "#eab308", stroke: "#fde047", coords: [[29.5, 34.95], [29.4, 36.4], [27.9, 36.2], [28.0, 34.7]] },
        { name: "에돔", fill: "#ef4444", stroke: "#fca5a5", coords: [[30.9, 35.1], [30.9, 36.0], [29.6, 35.8], [29.6, 35.0]] },
        { name: "모압", fill: "#a855f7", stroke: "#d8b4fe", coords: [[31.6, 35.5], [31.6, 36.1], [30.9, 36.0], [30.9, 35.4]] },
        { name: "암몬", fill: "#60a5fa", stroke: "#93c5fd", coords: [[32.2, 35.8], [32.2, 36.4], [31.6, 36.3], [31.6, 35.7]] }
      ],
      routes: [
        {
          id: "exodus_main",
          name: "출애굽 · 광야 이동 경로 (전통 시내산 추정)",
          color: "#f97316",
          dash: "7, 5",
          coords: [
            [30.79, 31.83], [30.55, 32.10], [29.97, 32.55], [29.35, 32.98],
            [29.15, 33.10], [28.72, 33.63], [28.54, 33.97], [29.55, 34.95],
            [30.65, 34.42], [29.58, 35.03], [30.32, 35.44], [31.18, 35.70],
            [31.77, 35.72], [31.87, 35.44]
          ]
        }
      ],
      places: [
        {
          name: "고센 (라암셋)", lat: 30.79, lng: 31.83, modernLocation: "이집트 나일 삼각주 동부 콴티르",
          accuracy: "유력 추정",
          event: "유월절 밤 이스라엘 백성이 출애굽을 시작한 집결지",
          historicalBackground: "이스라엘 백성이 430년간 머물며 국고성 비돔과 라암셋을 건축했던 지역입니다.",
          persons: ["모세", "아론", "바로"],
          verses: [{ label: "출 12:37", b: 2, c: 12, v: 37 }]
        },
        {
          name: "숙곳", lat: 30.55, lng: 32.10, modernLocation: "이집트 텔 엘 마스쿠타 인근",
          accuracy: "추정 위치",
          event: "라암셋을 떠나 첫 번째로 진을 친 광야 입구",
          historicalBackground: "낮에는 구름 기둥, 밤에는 불 기둥의 인도가 본격화된 구간입니다.",
          persons: ["모세", "이스라엘 백성"],
          verses: [{ label: "출 13:20", b: 2, c: 13, v: 20 }]
        },
        {
          name: "홍해 (갈대바다)", lat: 29.97, lng: 32.55, modernLocation: "수에즈 만 북단 · 비터 호수 부근",
          accuracy: "전통 추정",
          event: "하나님께서 바다를 가르시고 애굽 군대를 수장하신 구원의 사건",
          historicalBackground: "히브리어 ‘얌 수프(갈대바다)’로 표기되며, 수에즈 만 북단 또는 호수 지대로 추정됩니다.",
          persons: ["모세", "미리암"],
          verses: [{ label: "출 14:21", b: 2, c: 14, v: 21 }, { label: "출 15:1", b: 2, c: 15, v: 1 }]
        },
        {
          name: "마라 · 엘림", lat: 29.15, lng: 33.10, modernLocation: "시내 반도 서부 와디 가란델",
          accuracy: "전통 추정",
          event: "쓴 물이 단 물로 변하고(마라), 물샘 12과 종려나무 70그루에서 쉼을 얻음(엘림)",
          historicalBackground: "광야 시험 속에서 ‘치료하시는 여호와(여호와 라파)’를 경험한 곳입니다.",
          persons: ["모세"],
          verses: [{ label: "출 15:23", b: 2, c: 15, v: 23 }, { label: "출 15:27", b: 2, c: 15, v: 27 }]
        },
        {
          name: "르비딤", lat: 28.72, lng: 33.63, modernLocation: "시내 반도 남부 와디 페이란",
          accuracy: "전통 추정",
          event: "반석에서 물이 나고 아말렉과의 첫 전투에서 승리한 곳",
          historicalBackground: "모세가 손을 들 때 여호수아가 승리하여 ‘여호와 닛시’ 제단을 쌓았습니다.",
          persons: ["모세", "아론", "훌", "여호수아"],
          verses: [{ label: "출 17:6", b: 2, c: 17, v: 6 }, { label: "출 17:15", b: 2, c: 17, v: 15 }]
        },
        {
          name: "시내산 (호렙산)", lat: 28.54, lng: 33.97, modernLocation: "이집트 시내 반도 제벨 무사 (전통 추정)",
          accuracy: "전통 추정",
          event: "십계명과 율법을 받고 성막을 완성해 약 1년간 머문 언약의 산",
          historicalBackground: "출애굽기 19장부터 민수기 10장까지 이스라엘이 하나님 나라의 백성으로 세워진 곳입니다.",
          persons: ["모세", "아론", "여호수아"],
          verses: [{ label: "출 19:20", b: 2, c: 19, v: 20 }, { label: "출 20:1", b: 2, c: 20, v: 1 }]
        },
        {
          name: "가데스 바네아", lat: 30.65, lng: 34.42, modernLocation: "시내 반도 북동부 아인 엘 쿠데이라트",
          accuracy: "고고학 유력",
          event: "12정탐꾼을 보냈다가 불신앙으로 38년 광야 방황이 결정된 곳",
          historicalBackground: "가나안 남쪽 경계 오아시스로, 광야 40년 중 오랜 기간 중심 기지가 되었습니다.",
          persons: ["모세", "여호수아", "갈렙", "미리암"],
          verses: [{ label: "민 13:26", b: 4, c: 13, v: 26 }, { label: "민 20:1", b: 4, c: 20, v: 1 }]
        },
        {
          name: "호르산 · 에돔 우회", lat: 30.32, lng: 35.44, modernLocation: "요르단 남부 페트라 서쪽 인근",
          accuracy: "전통 추정",
          event: "에돔이 통과를 거절해 남쪽으로 우회하고, 아론이 호르산에서 별세함",
          historicalBackground: "우회 길에서 백성이 원망하다 불뱀 사건과 놋뱀 사건이 일어났습니다.",
          persons: ["모세", "아론", "엘르아살"],
          verses: [{ label: "민 20:22", b: 4, c: 20, v: 22 }, { label: "민 21:9", b: 4, c: 21, v: 9 }]
        },
        {
          name: "느보산 · 모압 평지", lat: 31.77, lng: 35.72, modernLocation: "요르단 마다바 서쪽 느보산",
          accuracy: "고고학 확인",
          event: "모세가 신명기 고별 설교를 전하고 가나안 땅을 바라본 뒤 별세한 곳",
          historicalBackground: "사해 북동편 고지대로 맑은 날 요단 계곡과 여리고·예루살렘 산지가 한눈에 보입니다.",
          persons: ["모세", "여호수아"],
          verses: [{ label: "신 34:1", b: 5, c: 34, v: 1 }]
        },
        {
          name: "요단강 · 여리고", lat: 31.87, lng: 35.44, modernLocation: "팔레스타인 텔 에스 술탄",
          accuracy: "고고학 확인",
          event: "출애굽 40년 광야 여정을 마치고 약속의 땅 가나안으로 건넌 첫 성읍",
          historicalBackground: "언약궤를 멘 제사장들이 요단강에 발을 디디자 강물이 멈추고 백성이 건넜습니다.",
          persons: ["여호수아", "라합"],
          verses: [{ label: "수 3:16", b: 6, c: 3, v: 16 }, { label: "수 6:20", b: 6, c: 6, v: 20 }]
        }
      ]
    },
    {
      id: "conquest",
      shortTitle: "정복 · 사사(12지파)",
      title: "가나안 정복 · 12지파 분배와 사사 시대",
      color: "#2dd4bf",
      sequential: true,
      autoTribes: true,
      summary: "여호수아와 함께 요단강을 건너 중부·남부·북부 가나안을 정복하고 12지파가 땅을 분배받은 시대입니다. 상단 [12지파] 레이어와 함께 살펴보세요. (여호수아~룻기)",
      territories: [
        { name: "블레셋 5대 성읍", fill: "#ef4444", stroke: "#fca5a5", coords: [[31.88, 34.68], [31.82, 34.86], [31.26, 34.56], [31.34, 34.26]] }
      ],
      routes: [
        {
          id: "conquest_path",
          name: "가나안 정복 주요 전선 (중부→남부→북부)",
          color: "#2dd4bf",
          dash: "6, 5",
          coords: [[31.85, 35.49], [31.87, 35.44], [31.92, 35.26], [31.85, 35.18], [31.52, 35.11], [32.05, 35.29], [33.02, 35.57]]
        }
      ],
      places: [
        {
          name: "길갈 · 여리고", lat: 31.87, lng: 35.44, modernLocation: "요단 계곡 서편 여리고",
          accuracy: "고고학 확인",
          event: "할례와 유월절을 지키고 여리고 성이 무너진 가나안 첫 승리",
          historicalBackground: "길갈은 정복 전쟁 동안 이스라엘 군대의 본부 기지 역할을 했습니다.",
          persons: ["여호수아", "라합"],
          verses: [{ label: "수 5:9", b: 6, c: 5, v: 9 }, { label: "수 6:20", b: 6, c: 6, v: 20 }]
        },
        {
          name: "아이 · 기브온", lat: 31.92, lng: 35.26, modernLocation: "베냐민 산지 엘 지브 인근",
          accuracy: "유력 추정",
          event: "중부 산지 정복과 태양·달이 머문 기브온 대승",
          historicalBackground: "가나안 중앙을 가로질러 남부 연합군과 북부 연합군을 분리시켰습니다.",
          persons: ["여호수아"],
          verses: [{ label: "수 8:1", b: 6, c: 8, v: 1 }, { label: "수 10:12", b: 6, c: 10, v: 12 }]
        },
        {
          name: "헤브론", lat: 31.52, lng: 35.11, modernLocation: "유다 산지 남부",
          accuracy: "고고학 확인",
          event: "85세의 갈렙이 ‘이 산지를 내게 주소서’라며 기업으로 받은 곳",
          historicalBackground: "남부 정복의 중심이자 훗날 유다 지파의 대표 도피성이 되었습니다.",
          persons: ["갈렙", "여호수아"],
          verses: [{ label: "수 14:12", b: 6, c: 14, v: 12 }]
        },
        {
          name: "실로", lat: 32.05, lng: 35.29, modernLocation: "에브라임 산지 키르벳 세일룬",
          accuracy: "고고학 확인",
          event: "회막(성막)을 세우고 남은 일곱 지파의 땅을 제비 뽑아 분배한 곳",
          historicalBackground: "사사 시대 내내 이스라엘 예배의 중심지였으며 사무엘이 자란 곳입니다.",
          persons: ["여호수아", "엘리", "한나", "사무엘"],
          verses: [{ label: "수 18:1", b: 6, c: 18, v: 1 }, { label: "삼상 1:24", b: 9, c: 1, v: 24 }]
        },
        {
          name: "하솔", lat: 33.02, lng: 35.57, modernLocation: "갈릴리 호수 북쪽 텔 하솔",
          accuracy: "고고학 확인",
          event: "북부 가나안 연합군의 수도를 격파하고 드보라·바락 시대에도 승리한 곳",
          historicalBackground: "당시 가나안 북부 최대 규모 성읍으로, 이곳 점령으로 가나안 정복의 큰 틀이 완성되었습니다.",
          persons: ["여호수아", "드보라", "바락"],
          verses: [{ label: "수 11:10", b: 6, c: 11, v: 10 }, { label: "삿 4:2", b: 7, c: 4, v: 2 }]
        },
        {
          name: "베들레헴", lat: 31.70, lng: 35.20, modernLocation: "예루살렘 남쪽 8km 베들레헴",
          accuracy: "고고학 확인",
          event: "사사 시대 말기 룻과 보아스의 은혜로운 만남이 일어난 유다 성읍",
          historicalBackground: "다윗 왕가의 뿌리가 시작된 곳이자 훗날 메시아 탄생의 무대가 됩니다.",
          persons: ["나오미", "룻", "보아스"],
          verses: [{ label: "룻 1:19", b: 8, c: 1, v: 19 }, { label: "룻 4:13", b: 8, c: 4, v: 13 }]
        }
      ]
    },
    {
      id: "united",
      shortTitle: "통일왕국",
      title: "통일왕국 · 사울·다윗·솔로몬",
      color: "#a78bfa",
      sequential: false,
      summary: "사울에서 시작해 다윗이 예루살렘을 수도로 삼고 주변국을 평정했으며, 솔로몬이 성전을 건축해 이스라엘 역사상 최대 판도를 이룬 시대입니다. (사무엘상하 · 왕상 1~11장 · 시가서)",
      territories: [
        { name: "통일왕국 (다윗·솔로몬)", fill: "#8b5cf6", stroke: "#c4b5fd", coords: [[33.45, 35.35], [33.65, 36.45], [32.35, 36.25], [30.10, 35.75], [29.55, 34.95], [30.85, 34.45], [31.50, 34.55], [32.78, 34.98]] },
        { name: "두로 · 시돈 (페니키아)", fill: "#38bdf8", stroke: "#7dd3fc", coords: [[34.10, 35.55], [34.05, 35.95], [33.15, 35.42], [33.15, 35.12]] },
        { name: "아람 (다메섹)", fill: "#f59e0b", stroke: "#fcd34d", coords: [[34.60, 36.10], [34.50, 37.30], [33.20, 37.00], [33.25, 36.10]] }
      ],
      routes: [],
      places: [
        {
          name: "예루살렘 (시온성)", lat: 31.78, lng: 35.23, modernLocation: "이스라엘 예루살렘 다윗성·성전산",
          accuracy: "고고학 확인",
          event: "다윗이 수도로 삼아 언약궤를 옮기고 솔로몬이 성전을 건축한 도성",
          historicalBackground: "지파 간 중립 지대였던 여부스 성읍을 점령해 정치·신앙의 중심지로 세웠습니다.",
          persons: ["다윗", "솔로몬", "나단"],
          verses: [{ label: "삼하 5:7", b: 10, c: 5, v: 7 }, { label: "왕상 6:1", b: 11, c: 6, v: 1 }]
        },
        {
          name: "헤브론", lat: 31.52, lng: 35.11, modernLocation: "유다 산지 헤브론",
          accuracy: "고고학 확인",
          event: "다윗이 유다 왕으로 7년 6개월간 통치한 첫 수도",
          historicalBackground: "이곳에서 온 이스라엘 지파 장로들이 모여 다윗에게 기름을 부었습니다.",
          persons: ["다윗"],
          verses: [{ label: "삼하 2:4", b: 10, c: 2, v: 4 }, { label: "삼하 5:3", b: 10, c: 5, v: 3 }]
        },
        {
          name: "단 (텔 단)", lat: 33.25, lng: 35.65, modernLocation: "이스라엘 최북단 텔 단 유적",
          accuracy: "고고학 확인",
          event: "통일왕국 최북단 경계이자 ‘다윗의 집’ 비문이 출토된 성읍",
          historicalBackground: "1993년 ‘다윗의 집(Bytdwd)’이 새겨진 텔 단 석비가 발견되어 다윗 왕가의 역사성을 입증했습니다.",
          persons: ["다윗", "여로보암"],
          verses: [{ label: "삼하 3:10", b: 10, c: 3, v: 10 }, { label: "왕상 4:25", b: 11, c: 4, v: 25 }]
        },
        {
          name: "엔게디 · 아둘람", lat: 31.46, lng: 35.39, modernLocation: "사해 서안 엔게디 오아시스",
          accuracy: "고고학 확인",
          event: "다윗이 사울을 피해 숨으며 수많은 시편을 지은 광야 피난처",
          historicalBackground: "사울을 죽일 기회에서 옷자락만 베어 여호와의 기름 부음 받은 자를 존중했습니다.",
          persons: ["다윗", "사울"],
          verses: [{ label: "삼상 24:1", b: 9, c: 24, v: 1 }, { label: "시 57:1", b: 19, c: 57, v: 1 }]
        },
        {
          name: "두로", lat: 33.27, lng: 35.20, modernLocation: "레바논 남부 티레",
          accuracy: "고고학 확인",
          event: "두로 왕 히람이 솔로몬 성전 건축을 위해 백향목과 기술자를 보낸 항구",
          historicalBackground: "지중해 해상 무역을 주도한 페니키아의 핵심 도시국가입니다.",
          persons: ["히람", "솔로몬"],
          verses: [{ label: "왕상 5:8", b: 11, c: 5, v: 8 }]
        },
        {
          name: "므깃도", lat: 32.58, lng: 35.18, modernLocation: "이스라엘 북부 텔 므깃도",
          accuracy: "고고학 확인",
          event: "솔로몬이 하솔·게셀과 함께 건설한 핵심 병거성(요새)",
          historicalBackground: "애굽과 메소포타미아를 잇는 국제 도로(해변 길)의 목을 지키는 전략 요충지입니다.",
          persons: ["솔로몬"],
          verses: [{ label: "왕상 9:15", b: 11, c: 9, v: 15 }]
        },
        {
          name: "에시온게벨", lat: 29.55, lng: 34.95, modernLocation: "홍해 아카바 만 북단 에일랏 인근",
          accuracy: "유력 추정",
          event: "솔로몬이 무역 선단을 건조해 오빌의 금을 실어 나른 홍해 항구",
          historicalBackground: "통일왕국의 무역 영향력이 홍해와 아라비아 해로까지 뻗었음을 보여 줍니다.",
          persons: ["솔로몬"],
          verses: [{ label: "왕상 9:26", b: 11, c: 9, v: 26 }]
        }
      ]
    },
    {
      id: "divided",
      shortTitle: "분열왕국",
      title: "분열왕국 · 북이스라엘과 남유다, 열강",
      color: "#ef4444",
      sequential: false,
      summary: "솔로몬 사후 나라가 북이스라엘(사마리아)과 남유다(예루살렘)로 나뉘고, 엘리야·이사야·예레미야 등 선지자들이 아람·앗수르·바벨론의 위협 속에서 회개를 외친 시대입니다. (왕상 12장~왕하 · 선지서)",
      territories: [
        { name: "북이스라엘", fill: "#38bdf8", stroke: "#7dd3fc", coords: [[33.25, 35.15], [33.25, 35.85], [32.02, 35.85], [31.95, 34.86], [32.80, 34.98]] },
        { name: "남유다", fill: "#f59e0b", stroke: "#fcd34d", coords: [[31.94, 34.88], [31.92, 35.50], [31.02, 35.38], [31.08, 34.58]] },
        { name: "아람 (다메섹)", fill: "#a855f7", stroke: "#d8b4fe", coords: [[34.6, 36.0], [34.5, 37.8], [33.1, 37.5], [33.2, 35.9]] },
        { name: "앗수르 제국", fill: "#ef4444", stroke: "#fca5a5", coords: [[37.2, 40.5], [37.0, 44.8], [34.5, 44.5], [34.8, 40.2]] },
        { name: "바벨론", fill: "#fb923c", stroke: "#fdba74", coords: [[33.6, 43.2], [33.5, 46.2], [30.8, 46.5], [31.2, 43.2]] }
      ],
      routes: [],
      places: [
        {
          name: "사마리아", lat: 32.28, lng: 35.19, modernLocation: "팔레스타인 세바스티야",
          accuracy: "고고학 확인",
          event: "오므리 왕이 세운 북이스라엘의 수도, 주전 722년 앗수르에 함락됨",
          historicalBackground: "아합과 이세벨 시대 바알 숭배의 중심이 되었으며 호세아·아모스의 경고를 받았습니다.",
          persons: ["오므리", "아합", "엘리야", "엘리사"],
          verses: [{ label: "왕상 16:24", b: 11, c: 16, v: 24 }, { label: "왕하 17:6", b: 12, c: 17, v: 6 }]
        },
        {
          name: "갈멜산", lat: 32.74, lng: 35.04, modernLocation: "이스라엘 하이파 남쪽 갈멜 산맥",
          accuracy: "고고학 확인",
          event: "엘리야가 바알 선지자 450명과 대결해 하늘에서 불이 내린 곳",
          historicalBackground: "지중해가 내려다보이는 해발 500m 산지로, 3년 반 가뭄 끝에 큰 비가 내렸습니다.",
          persons: ["엘리야", "아합"],
          verses: [{ label: "왕상 18:38", b: 11, c: 18, v: 38 }]
        },
        {
          name: "예루살렘", lat: 31.78, lng: 35.23, modernLocation: "이스라엘 예루살렘",
          accuracy: "고고학 확인",
          event: "히스기야 때 앗수르 산헤립에서 기적적으로 구원받았으나, 주전 586년 바벨론에 함락됨",
          historicalBackground: "남유다의 수도이자 이사야·예레미야가 활동한 다윗 언약의 도성입니다.",
          persons: ["히스기야", "요시야", "이사야", "예레미야"],
          verses: [{ label: "왕하 19:35", b: 12, c: 19, v: 35 }, { label: "왕하 25:9", b: 12, c: 25, v: 9 }]
        },
        {
          name: "다메섹", lat: 33.51, lng: 36.28, modernLocation: "시리아 수도 다마스쿠스",
          accuracy: "고고학 확인",
          event: "분열왕국 내내 북이스라엘과 격돌한 아람 왕국의 수도",
          historicalBackground: "아람 장군 나아만이 엘리사를 찾아 문둥병을 고침받은 배경 도시입니다.",
          persons: ["나아만", "벤하닷", "하사엘"],
          verses: [{ label: "왕하 5:1", b: 12, c: 5, v: 1 }]
        },
        {
          name: "니느웨", lat: 36.36, lng: 43.15, modernLocation: "이라크 북부 모술 동편",
          accuracy: "고고학 확인",
          event: "요나가 회개를 선포해 온 성이 돌이켰고, 훗날 나훔이 멸망을 예언한 앗수르 수도",
          historicalBackground: "티그리스 강변의 대제국 수도로 북이스라엘 멸망의 주역이었습니다.",
          persons: ["요나", "나훔", "산헤립"],
          verses: [{ label: "욘 3:5", b: 32, c: 3, v: 5 }, { label: "나 1:1", b: 34, c: 1, v: 1 }]
        },
        {
          name: "바벨론", lat: 32.54, lng: 44.42, modernLocation: "이라크 바빌 주 힐라 인근",
          accuracy: "고고학 확인",
          event: "느부갓네살이 남유다를 멸망시키고 백성을 포로로 사로잡아 간 제국 수도",
          historicalBackground: "유브라데 강변의 거대 성읍으로 예레미야가 70년 포로기를 예언했습니다.",
          persons: ["느부갓네살", "예레미야", "다니엘"],
          verses: [{ label: "렘 29:10", b: 24, c: 29, v: 10 }]
        }
      ]
    },
    {
      id: "exile",
      shortTitle: "포로 · 귀환기",
      title: "바벨론 포로와 바사(페르시아) 귀환",
      color: "#ec4899",
      sequential: true,
      summary: "남유다 백성이 바벨론으로 끌려가 70년간 연단받고(다니엘·에스겔), 바사 왕 고레스의 칙령으로 스룹바벨·에스라·느헤미야가 돌아와 성전과 성벽을 재건한 시대입니다. (에스라·느헤미야·에스더·에스겔·다니엘)",
      territories: [
        { name: "바사(페르시아) 제국 중심권", fill: "#ec4899", stroke: "#f9a8d4", coords: [[37.2, 36.5], [36.8, 50.5], [29.8, 51.0], [30.4, 44.0], [33.5, 37.0]] },
        { name: "유다 속주 (예후드)", fill: "#2dd4bf", stroke: "#5eead4", coords: [[32.02, 34.92], [32.00, 35.50], [31.42, 35.42], [31.45, 34.90]] }
      ],
      routes: [
        {
          id: "exile_out",
          name: "바벨론 포로 이송 경로 (주전 605~586년)",
          color: "#f87171",
          dash: "4, 6",
          coords: [[31.78, 35.23], [33.51, 36.28], [35.80, 37.80], [36.80, 38.00], [35.30, 40.20], [32.54, 44.42]]
        },
        {
          id: "exile_return",
          name: "포로 귀환 경로 (스룹바벨·에스라·느헤미야)",
          color: "#2dd4bf",
          dash: "8, 5",
          coords: [[32.19, 48.25], [32.54, 44.42], [35.10, 40.40], [36.40, 38.20], [34.90, 36.70], [33.51, 36.28], [31.78, 35.23]]
        }
      ],
      places: [
        {
          name: "수산 성", lat: 32.19, lng: 48.25, modernLocation: "이란 후제스탄 주 슈시",
          accuracy: "고고학 확인",
          event: "에스더가 민족을 구하고, 느헤미야가 예루살렘 성벽 소식을 듣고 기도한 바사 겨울 궁전",
          historicalBackground: "페르시아 제국의 행정 중심지 중 하나로, 다니엘도 이곳에서 환상을 보았습니다.",
          persons: ["에스더", "모르드개", "느헤미야", "다니엘"],
          verses: [{ label: "에 1:2", b: 17, c: 1, v: 2 }, { label: "느 1:1", b: 16, c: 1, v: 1 }]
        },
        {
          name: "바벨론 · 그발 강가", lat: 32.54, lng: 44.42, modernLocation: "이라크 중부 바빌 · 니푸르 운하",
          accuracy: "고고학 확인",
          event: "다니엘이 뜻을 정해 신앙을 지키고, 에스겔이 그발 강가에서 하늘의 이상을 본 곳",
          historicalBackground: "포로 공동체가 회당 예배와 말씀 연구의 전통을 세워 나간 무대입니다.",
          persons: ["다니엘", "에스겔", "스룹바벨", "에스라"],
          verses: [{ label: "단 1:8", b: 27, c: 1, v: 8 }, { label: "겔 1:1", b: 26, c: 1, v: 1 }]
        },
        {
          name: "유브라데 상류 (귀환 행로)", lat: 36.20, lng: 38.10, modernLocation: "시리아 북부 유브라데 강 유역",
          accuracy: "역사 경로",
          event: "아라비아 사막을 피해 비옥한 초승달 북쪽을 돌아 4개월간 걸어 돌아온 행로",
          historicalBackground: "에스라가 아하와 강가에서 금식하며 안전한 귀환을 구한 뒤 약 1,500km를 이동했습니다.",
          persons: ["스룹바벨", "에스라", "느헤미야"],
          verses: [{ label: "스 7:9", b: 15, c: 7, v: 9 }, { label: "스 8:21", b: 15, c: 8, v: 21 }]
        },
        {
          name: "예루살렘 (성전·성벽 재건)", lat: 31.78, lng: 35.23, modernLocation: "이스라엘 예루살렘",
          accuracy: "고고학 확인",
          event: "스룹바벨 성전 완공, 에스라의 율법 부흥, 느헤미야의 52일 성벽 재건",
          historicalBackground: "학개·스가랴·말라기 선지자가 무너진 공동체를 다시 일으키며 메시아 소망을 전했습니다.",
          persons: ["스룹바벨", "에스라", "느헤미야", "학개", "스가랴"],
          verses: [{ label: "스 6:15", b: 15, c: 6, v: 15 }, { label: "느 6:15", b: 16, c: 6, v: 15 }]
        }
      ]
    },
    {
      id: "gospels",
      shortTitle: "복음서 시대",
      title: "복음서 시대 · 예수님의 사역과 로마 속주",
      color: "#60a5fa",
      sequential: true,
      summary: "로마 통치 아래 갈릴리·사마리아·유대·베뢰아·데가볼리로 나뉜 팔레스타인에서 예수님께서 탄생하시고 공생애와 십자가·부활을 이루신 무대입니다. (마태~요한복음)",
      territories: [
        { name: "갈릴리", fill: "#2dd4bf", stroke: "#5eead4", coords: [[33.14, 35.08], [33.12, 35.62], [32.56, 35.56], [32.60, 35.06]] },
        { name: "사마리아", fill: "#fbbf24", stroke: "#fde047", coords: [[32.55, 34.92], [32.48, 35.54], [32.02, 35.50], [32.05, 34.86]] },
        { name: "유대", fill: "#60a5fa", stroke: "#93c5fd", coords: [[32.03, 34.72], [32.00, 35.52], [31.18, 35.40], [31.22, 34.58]] },
        { name: "데가볼리", fill: "#c084fc", stroke: "#d8b4fe", coords: [[32.92, 35.62], [32.90, 36.22], [32.22, 36.12], [32.25, 35.58]] },
        { name: "베뢰아", fill: "#fb923c", stroke: "#fdba74", coords: [[32.24, 35.56], [32.22, 35.98], [31.52, 35.90], [31.54, 35.54]] }
      ],
      routes: [
        {
          id: "jesus_ministry",
          name: "예수님 주요 사역 무대 연결",
          color: "#60a5fa",
          dash: "6, 5",
          coords: [[31.70, 35.20], [32.70, 35.30], [32.88, 35.57], [33.25, 35.69], [32.21, 35.28], [31.87, 35.44], [31.78, 35.23]]
        }
      ],
      places: [
        {
          name: "베들레헴", lat: 31.70, lng: 35.20, modernLocation: "예루살렘 남쪽 베들레헴",
          accuracy: "고고학 확인",
          event: "예수님께서 다윗의 동네 구유에서 탄생하시고 목자·박사들이 경배한 곳",
          historicalBackground: "미가 5장 2절의 예언대로 메시아 탄생의 무대가 되었습니다.",
          persons: ["예수님", "마리아", "요셉"],
          verses: [{ label: "마 2:1", b: 40, c: 2, v: 1 }, { label: "눅 2:11", b: 42, c: 2, v: 11 }]
        },
        {
          name: "나사렛", lat: 32.70, lng: 35.30, modernLocation: "이스라엘 북부 나사렛",
          accuracy: "고고학 확인",
          event: "예수님께서 성장하시고 회당에서 이사야 두루마리를 읽으신 고향",
          historicalBackground: "갈릴리 남부 언덕 마을로, 당시 유대인들에게는 작고 소박한 고을로 여겨졌습니다.",
          persons: ["예수님", "마리아", "요셉"],
          verses: [{ label: "눅 4:16", b: 42, c: 4, v: 16 }]
        },
        {
          name: "가버나움 (갈릴리 호수)", lat: 32.88, lng: 35.57, modernLocation: "갈릴리 호수 북서안 크파르 나훔",
          accuracy: "고고학 확인",
          event: "예수님 갈릴리 공생애의 본부, 베드로·안드레·마태를 부르신 어촌",
          historicalBackground: "팔복산·오병이어·폭풍을 잠잠케 하신 기적이 모두 이 호수 주변에서 일어났습니다.",
          persons: ["예수님", "베드로", "요한", "마태"],
          verses: [{ label: "마 4:13", b: 40, c: 4, v: 13 }, { label: "막 2:1", b: 41, c: 2, v: 1 }]
        },
        {
          name: "가이사랴 빌립보", lat: 33.25, lng: 35.69, modernLocation: "골란 고원 북단 바니아스",
          accuracy: "고고학 확인",
          event: "베드로가 ‘주는 그리스도시요 살아 계신 하나님의 아들이시니이다’ 고백한 곳",
          historicalBackground: "헬몬산 기슭의 이방 신전 지대 앞에서 예수님의 정체성과 교회가 선포되었습니다.",
          persons: ["예수님", "베드로"],
          verses: [{ label: "마 16:16", b: 40, c: 16, v: 16 }]
        },
        {
          name: "수가성 (사마리아)", lat: 32.21, lng: 35.28, modernLocation: "세겜 인근 야곱의 우물",
          accuracy: "고고학 확인",
          event: "예수님께서 사마리아 여인에게 영원히 목마르지 않는 생수를 말씀하신 곳",
          historicalBackground: "유대인과 사마리아인의 장벽을 넘어 영과 진리의 예배를 가르치셨습니다.",
          persons: ["예수님", "사마리아 여인"],
          verses: [{ label: "요 4:14", b: 43, c: 4, v: 14 }]
        },
        {
          name: "여리고", lat: 31.87, lng: 35.44, modernLocation: "요단 계곡 서편 여리고",
          accuracy: "고고학 확인",
          event: "예루살렘으로 올라가시는 길에 바디매오를 고치시고 삭개오를 만나신 곳",
          historicalBackground: "갈릴리 순례객들이 베뢰아를 거쳐 예루살렘으로 올라갈 때 통과하던 마지막 관문입니다.",
          persons: ["예수님", "삭개오", "바디매오"],
          verses: [{ label: "눅 19:5", b: 42, c: 19, v: 5 }]
        },
        {
          name: "예루살렘 · 감람산", lat: 31.78, lng: 35.23, modernLocation: "이스라엘 예루살렘 구시가지",
          accuracy: "고고학 확인",
          event: "최후의 만찬, 겟세마네 기도, 골고다 십자가, 부활과 승천이 일어난 구속의 중심",
          historicalBackground: "유월절 어린양으로 오신 예수님께서 모든 구약 예언을 완성하신 도성입니다.",
          persons: ["예수님", "열두 제자", "빌라도"],
          verses: [{ label: "요 19:30", b: 43, c: 19, v: 30 }, { label: "눅 24:6", b: 42, c: 24, v: 6 }]
        }
      ]
    },
    {
      id: "acts_paul",
      shortTitle: "초대교회 · 바울 선교",
      title: "초대교회 · 사도 바울 1~3차 전도여행과 로마 압송",
      color: "#38bdf8",
      sequential: true,
      hasPaulFilters: true,
      summary: "사도 바울의 선교 여정이 차수별로 겹치지 않게 아래 버튼으로 1차·2차·3차 전도여행과 로마 압송 항로를 각각 선택해 보실 수 있습니다. (사도행전~요한계시록)",
      territories: [
        { name: "유대 · 수리아", fill: "#2dd4bf", stroke: "#5eead4", coords: [[36.8, 35.5], [36.6, 37.6], [31.1, 36.2], [31.2, 34.4]] },
        { name: "소아시아 (갈라디아·아시아)", fill: "#f59e0b", stroke: "#fcd34d", coords: [[40.4, 26.2], [40.2, 35.2], [36.5, 35.2], [36.7, 26.8]] },
        { name: "마게도냐 · 아가야", fill: "#a78bfa", stroke: "#c4b5fd", coords: [[41.6, 20.5], [41.5, 25.5], [37.0, 24.4], [37.2, 21.0]] },
        { name: "이탈리아 (로마)", fill: "#fb7185", stroke: "#fda4af", coords: [[43.4, 10.6], [42.6, 15.8], [38.0, 16.5], [37.4, 12.2], [41.6, 11.6]] }
      ],
      routes: [
        {
          id: "paul1", label: "1차 전도", color: "#2dd4bf", dash: "7, 5",
          name: "바울 1차 전도여행 (주후 46~48년 · 행 13~14장)",
          summary: "수리아 안디옥에서 파송되어 구브로(바보)와 버가를 거쳐 갈라디아 내륙(비시디아 안디옥·이고니온·루스드라·더베)에 교회를 세우고 돌아온 첫 선교 여정입니다.",
          coords: [[36.20, 36.16], [35.18, 33.90], [34.77, 32.42], [36.96, 30.85], [38.30, 31.19], [37.87, 32.48], [37.58, 32.45], [37.35, 33.16], [36.96, 30.85], [36.20, 36.16]]
        },
        {
          id: "paul2", label: "2차 전도", color: "#f59e0b", dash: "8, 5",
          name: "바울 2차 전도여행 (주후 49~52년 · 행 15~18장)",
          summary: "실라·디모데와 함께 육로로 소아시아를 지나 드로아에서 유럽으로 건너가 빌립보·데살로니가·베뢰아·아덴·고린도에 복음을 전한 여정입니다.",
          coords: [[36.20, 36.16], [36.92, 34.90], [37.58, 32.45], [39.75, 26.16], [41.01, 24.29], [40.64, 22.94], [40.52, 22.20], [37.98, 23.73], [37.91, 22.88], [37.94, 27.34], [32.50, 34.89], [31.78, 35.23]]
        },
        {
          id: "paul3", label: "3차 전도", color: "#a78bfa", dash: "6, 5",
          name: "바울 3차 전도여행 (주후 53~57년 · 행 18~21장)",
          summary: "에베소 두란노 서원에서 약 3년간 집중 사역하고, 마게도냐와 고린도(로마서 기록)를 돌아 밀레도 고별 설교 후 예루살렘으로 올라간 여정입니다.",
          coords: [[36.20, 36.16], [38.30, 31.19], [37.94, 27.34], [39.75, 26.16], [41.01, 24.29], [37.91, 22.88], [39.75, 26.16], [37.53, 27.28], [33.27, 35.20], [31.78, 35.23]]
        },
        {
          id: "paul4", label: "로마 압송", color: "#fb7185", dash: "4, 5",
          name: "바울 로마 압송 항해 (주후 59~60년 · 행 27~28장)",
          summary: "가이사랴에서 죄수의 몸으로 출항해 그레데 광풍과 멜리데(몰타) 파선을 거쳐 제국의 수도 로마에 도착해 2년간 복음을 전한 항해입니다.",
          coords: [[32.50, 34.89], [33.56, 35.37], [36.26, 29.99], [34.93, 24.80], [35.94, 14.38], [37.07, 15.29], [40.82, 14.12], [41.90, 12.50]]
        }
      ],
      places: [] // 차수별 PAUL_ROUTE_PLACES에서 동적으로 조합
    }
  ]
};

// -----------------------------------------------------------------------------
// 2. 유틸 (성경 권·장 → 시대 및 바울 차수 자동 매칭, 거리 계산, 스타일 주입)
// -----------------------------------------------------------------------------
function resolvePeriodByChapter(bookId, chapter) {
  const b = Number(bookId);
  const c = Number(chapter) || 1;
  let pid = null;
  if (b === 1 || b === 18) pid = "patriarchs";
  else if (b >= 2 && b <= 5) pid = "exodus";
  else if (b >= 6 && b <= 8) pid = "conquest";
  else if (b === 9 || b === 10 || b === 13 || (b >= 19 && b <= 22)) pid = "united";
  else if (b === 11) pid = c <= 11 ? "united" : "divided";
  else if (b === 14) pid = c <= 9 ? "united" : "divided";
  else if (b === 12 || (b >= 23 && b <= 25) || (b >= 28 && b <= 36)) pid = "divided";
  else if ((b >= 15 && b <= 17) || b === 26 || b === 27 || (b >= 37 && b <= 39)) pid = "exile";
  else if (b >= 40 && b <= 43) pid = "gospels";
  else if (b >= 44 && b <= 66) pid = "acts_paul";
  return HISTORICAL_ATLAS.periods.find((p) => p.id === pid) || null;
}

function resolvePaulFilterByChapter(bookId, chapter) {
  const b = Number(bookId), c = Number(chapter) || 1;
  if (b === 44) {
    if (c <= 14) return "paul1";
    if (c <= 18) return "paul2";
    if (c <= 21) return "paul3";
    return "paul4";
  }
  if (b === 48) return "paul1"; // 갈라디아서
  if (b === 52 || b === 53) return "paul2"; // 데살로니가전후서
  if (b === 45 || b === 46 || b === 47) return "paul3"; // 로마서·고린도전후서
  if (b === 49 || b === 50 || b === 51 || b === 57) return "paul4"; // 옥중서신
  return "paul1";
}

function getAllPaulPlacesMerged() {
  const seen = new Set();
  const merged = [];
  ["paul1", "paul2", "paul3", "paul4"].forEach((rk) => {
    (PAUL_ROUTE_PLACES[rk] || []).forEach((pl) => {
      const key = `${pl.lat.toFixed(2)},${pl.lng.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(pl);
      }
    });
  });
  return merged;
}

function calcDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatWalkEstimate(km) {
  if (!km || km < 5) return "";
  const dist = Math.round(km);
  const walkDays = Math.max(1, Math.round((dist * 1.2) / 28));
  if (dist >= 450) return `직선 약 ${dist.toLocaleString()}km · 당시 여정 약 ${walkDays}일+`;
  return `직선 약 ${dist.toLocaleString()}km · 도보 약 ${walkDays}일`;
}

function getPolygonCenter(coords) {
  if (!Array.isArray(coords) || !coords.length) return [31.95, 35.35];
  let sumLat = 0, sumLng = 0;
  coords.forEach(([lat, lng]) => { sumLat += lat; sumLng += lng; });
  return [sumLat / coords.length, sumLng / coords.length];
}

function wrapUpright(text) {
  return `<span class="rot-upright">${escapeHtml(text)}</span>`;
}

function injectMapUpgradeStyles() {
  if (mapStyleInjected) return;
  mapStyleInjected = true;
  const st = document.createElement("style");
  st.id = "davarMapUpgradeStyles";
  st.textContent = `
    /* iOS Safari에서 flex 자식들이 세로 0px로 압축되는 버그 원천 차단 */
    #mapModal .modal-body > * {
      flex-shrink: 0;
    }
    #mapModal .map-tabs {
      gap: 6px;
    }
    #mapModal .map-tab-group {
      width: 100%;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
    }
    #mapModal .map-tab-btn {
      font-size: 0.74rem;
      padding: 7px 4px;
      white-space: nowrap;
      word-break: keep-all;
      text-align: center;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* 2줄째: 8대 시대 가로 슬라이딩 바 (확실한 높이 + 부드러운 터치 스크롤) */
    .map-theme-bar {
      display: flex;
      flex-wrap: nowrap;
      align-items: center;
      gap: 6px;
      width: 100%;
      min-height: 36px;
      overflow-x: auto;
      overflow-y: hidden;
      padding: 2px 2px 6px;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-x;
      scrollbar-width: thin;
      scrollbar-color: rgba(226, 176, 122, 0.35) transparent;
    }
    .map-theme-bar::-webkit-scrollbar { height: 4px; }
    .map-theme-bar::-webkit-scrollbar-thumb {
      background: rgba(226, 176, 122, 0.35);
      border-radius: 99px;
    }
    .map-era-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid var(--border-hi);
      color: var(--ink);
      font-size: 0.75rem;
      font-weight: 600;
      padding: 6px 11px;
      border-radius: 99px;
      white-space: nowrap;
      line-height: 1.2;
    }
    .map-era-btn:hover { border-color: var(--gold); }
    .map-era-btn.active {
      background: rgba(226, 176, 122, 0.24);
      color: #fff;
      font-weight: 700;
    }

    /* 3줄째: 레이어 토글 + 고대/현대/위성 스위치 */
    .map-controls-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      width: 100%;
    }
    .map-chip-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
    }
    .map-layer-chip {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border);
      color: var(--sub);
      font-size: 0.72rem;
      font-weight: 600;
      padding: 4px 9px;
      border-radius: 8px;
      white-space: nowrap;
    }
    .map-layer-chip.active {
      background: rgba(45, 212, 191, 0.16);
      border-color: rgba(45, 212, 191, 0.5);
      color: var(--teal);
    }
    .map-base-seg {
      display: inline-flex;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 2px;
      gap: 2px;
    }
    .map-base-btn {
      background: transparent;
      color: var(--sub);
      font-size: 0.71rem;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .map-base-btn.active {
      background: rgba(96, 165, 250, 0.24);
      color: #93c5fd;
    }

    /* 바울 전도여행 차수 분리 바 */
    .map-subroute-bar {
      display: none;
      flex-wrap: nowrap;
      align-items: center;
      gap: 6px;
      width: 100%;
      min-height: 34px;
      overflow-x: auto;
      overflow-y: hidden;
      padding: 2px 2px 4px;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-x;
    }
    .map-subroute-bar.show { display: flex; }
    .map-sub-chip {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-hi);
      color: var(--sub);
      font-size: 0.73rem;
      font-weight: 600;
      padding: 5px 10px;
      border-radius: 99px;
      white-space: nowrap;
    }
    .map-sub-chip.active {
      background: rgba(56, 189, 248, 0.22);
      border-color: rgba(56, 189, 248, 0.65);
      color: #fff;
      font-weight: 700;
    }
    .map-sub-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }

    /* 회전 가능한 지도 캔버스 & 스테이지 */
    #bibleMapCanvas {
      --map-inv-rot: 0deg;
      position: relative;
      overflow: hidden;
      touch-action: none;
    }
    #bibleMapCanvas.map-modern-mode .leaflet-tile-pane {
      filter: none !important;
    }
    .map-rot-stage {
      position: absolute;
      width: 160%;
      height: 160%;
      left: -30%;
      top: -30%;
      transform-origin: 50% 50%;
      will-change: transform;
      touch-action: none;
    }
    .rot-upright {
      display: inline-block;
      transform: rotate(var(--map-inv-rot, 0deg));
      transform-origin: center center;
    }
    #bibleMapCanvas[data-rotated="1"] .leaflet-popup-content-wrapper {
      transform: rotate(var(--map-inv-rot, 0deg));
      transform-origin: center center;
    }
    #bibleMapCanvas[data-rotated="1"] .leaflet-popup-tip-container {
      display: none;
    }

    /* 지도 고정 오버레이 컨트롤 (줌 · 회전 나침반 · 범례) */
    .map-zoom-ctrl {
      position: absolute;
      left: 10px;
      top: 10px;
      z-index: 600;
      display: flex;
      flex-direction: column;
      background: rgba(18, 24, 33, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 9px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
    }
    .map-zoom-ctrl button {
      width: 30px;
      height: 30px;
      border-radius: 0;
      background: transparent;
      color: #f8fafc;
      font-size: 1.05rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
    }
    .map-zoom-ctrl button + button {
      border-top: 1px solid rgba(255, 255, 255, 0.14);
    }
    .map-zoom-ctrl button:hover { background: rgba(255, 255, 255, 0.14); }

    .map-rot-ctrl {
      position: absolute;
      right: 10px;
      top: 10px;
      z-index: 600;
      display: inline-flex;
      align-items: center;
      background: rgba(18, 24, 33, 0.9);
      backdrop-filter: blur(6px);
      border: 1px solid rgba(226, 176, 122, 0.35);
      border-radius: 9px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
    }
    .map-rot-ctrl button {
      height: 30px;
      padding: 0 8px;
      border-radius: 0;
      background: transparent;
      color: #f8fafc;
      font-size: 0.78rem;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
    }
    .map-rot-ctrl button + button {
      border-left: 1px solid rgba(255, 255, 255, 0.14);
    }
    .map-rot-ctrl button:hover { background: rgba(255, 255, 255, 0.14); }
    .map-compass-needle {
      display: inline-block;
      color: #f87171;
      font-size: 0.68rem;
      line-height: 1;
      transition: transform 0.12s ease;
    }
    .map-fixed-legend {
      position: absolute;
      right: 10px;
      bottom: 10px;
      z-index: 600;
    }

    /* 영토 · 12지파 라벨 & 순서 마커 */
    .bible-terr-label {
      background: rgba(15, 23, 42, 0.72) !important;
      border: 1px solid rgba(255, 255, 255, 0.22) !important;
      border-radius: 6px !important;
      padding: 2px 7px !important;
      color: #f8fafc !important;
      font-family: 'Noto Serif KR', serif;
      font-size: 0.71rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35) !important;
      pointer-events: none;
      white-space: nowrap;
    }
    .bible-terr-label::before { display: none !important; }
    .bible-tribe-label {
      background: rgba(10, 14, 20, 0.68) !important;
      border: 1px solid rgba(45, 212, 191, 0.45) !important;
      border-radius: 5px !important;
      padding: 1px 5px !important;
      color: #5eead4 !important;
      font-family: 'Noto Sans KR', sans-serif;
      font-size: 0.66rem;
      font-weight: 700;
      pointer-events: none;
      white-space: nowrap;
    }
    .bible-tribe-label::before { display: none !important; }
    .map-step-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      color: #0a0e14;
      font-size: 0.72rem;
      font-weight: 800;
      border: 2px solid #0f172a;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.55);
      font-family: 'Noto Sans KR', sans-serif;
    }
    .map-route-arrow {
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }
    .map-dist-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 0.71rem;
      color: #93c5fd;
      background: rgba(96, 165, 250, 0.12);
      border: 1px solid rgba(96, 165, 250, 0.25);
      padding: 2px 7px;
      border-radius: 99px;
      margin-top: 5px;
    }
    .map-step-num-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      border-radius: 99px;
      font-size: 0.72rem;
      font-weight: 800;
      color: #0a0e14;
      margin-right: 4px;
    }
    .map-popup-jump {
      display: inline-block;
      margin-top: 6px;
      margin-right: 4px;
      padding: 3px 8px;
      border-radius: 99px;
      background: rgba(96, 165, 250, 0.2);
      border: 1px solid rgba(96, 165, 250, 0.45);
      color: #93c5fd;
      font-size: 0.71rem;
      font-weight: 700;
      cursor: pointer;
    }
    .map-popup-jump:hover { background: rgba(96, 165, 250, 0.35); color: #fff; }
  `;
  document.head.appendChild(st);
}

// -----------------------------------------------------------------------------
// 3. 지도 회전 엔진 (버튼 + 2손가락 트위스트 + 회전 상태 드래그 방향 보정)
// -----------------------------------------------------------------------------
function setMapBearing(deg) {
  let norm = ((Number(deg) || 0) % 360 + 360) % 360;
  if (norm < 2 || norm > 358) norm = 0;
  mapBearing = norm;

  const canvas = $("bibleMapCanvas");
  if (mapStageEl) {
    mapStageEl.style.transform = `rotate(${mapBearing}deg)`;
  }
  if (canvas) {
    canvas.style.setProperty("--map-inv-rot", `${-mapBearing}deg`);
    canvas.dataset.rotated = mapBearing === 0 ? "0" : "1";
  }

  const needle = $("mapCompassNeedle");
  const degLbl = $("mapRotDegLabel");
  if (needle) needle.style.transform = `rotate(${mapBearing}deg)`;
  if (degLbl) degLbl.textContent = mapBearing === 0 ? "N" : `${Math.round(mapBearing)}°`;

  // 회전된 상태에서는 기본 Leaflet 드래그 대신 회전 보정 드래그를 사용
  if (bibleMap && bibleMap.dragging) {
    if (mapBearing === 0) {
      if (!bibleMap.dragging.enabled()) bibleMap.dragging.enable();
    } else {
      if (bibleMap.dragging.enabled()) bibleMap.dragging.disable();
    }
  }
}

function bindMapRotationGestures(canvas) {
  let rotPanActive = false;
  let lastX = 0, lastY = 0;
  let pinchStartAngle = null;
  let pinchStartBearing = 0;
  let pinchRotated = false;

  const isOverlayUi = (target) =>
    Boolean(target?.closest?.(".map-zoom-ctrl, .map-rot-ctrl, .map-fixed-legend, .leaflet-popup"));

  const panRotated = (dx, dy) => {
    if (!bibleMap) return;
    const rad = (mapBearing * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const sx = dx * cos + dy * sin;
    const sy = -dx * sin + dy * cos;
    bibleMap.panBy([-sx, -sy], { animate: false });
  };

  // 마우스 드래그 (회전 각도 != 0 일 때만 개입)
  canvas.addEventListener("mousedown", (e) => {
    if (mapBearing === 0 || e.button !== 0 || isOverlayUi(e.target)) return;
    rotPanActive = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener("mousemove", (e) => {
    if (!rotPanActive || mapBearing === 0) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    panRotated(dx, dy);
  });
  window.addEventListener("mouseup", () => { rotPanActive = false; });

  // 터치: 1손가락 회전 드래그 보정 + 2손가락 트위스트 회전
  canvas.addEventListener("touchstart", (e) => {
    if (isOverlayUi(e.target)) return;
    if (e.touches.length === 2) {
      rotPanActive = false;
      const [t1, t2] = e.touches;
      pinchStartAngle = Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX) * (180 / Math.PI);
      pinchStartBearing = mapBearing;
      pinchRotated = false;
    } else if (e.touches.length === 1 && mapBearing !== 0) {
      rotPanActive = true;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    }
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (isOverlayUi(e.target)) return;
    if (e.touches.length === 2 && pinchStartAngle !== null) {
      const [t1, t2] = e.touches;
      const curAngle = Math.atan2(t2.clientY - t1.clientY, t2.clientX - t1.clientX) * (180 / Math.PI);
      let delta = curAngle - pinchStartAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      if (pinchRotated || Math.abs(delta) > 5) {
        pinchRotated = true;
        setMapBearing(pinchStartBearing + delta);
      }
      return;
    }
    if (e.touches.length === 1 && rotPanActive && mapBearing !== 0) {
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - lastX;
      const dy = t.clientY - lastY;
      lastX = t.clientX;
      lastY = t.clientY;
      panRotated(dx, dy);
    }
  }, { passive: false });

  const endTouch = () => {
    rotPanActive = false;
    pinchStartAngle = null;
    pinchRotated = false;
  };
  canvas.addEventListener("touchend", endTouch, { passive: true });
  canvas.addEventListener("touchcancel", endTouch, { passive: true });
}

// -----------------------------------------------------------------------------
// 4. Leaflet 지도 초기화 & 배경 지도(고대 지형 / 현대 지도 / 위성) 전환
// -----------------------------------------------------------------------------
function applyBasemap(mode) {
  mapBaseMode = mode || "ancient";
  const canvas = $("bibleMapCanvas");
  if (canvas) {
    canvas.classList.toggle("map-modern-mode", mapBaseMode !== "ancient");
  }
  if (!bibleMap) return;
  if (mapBaseTileLayer) {
    bibleMap.removeLayer(mapBaseTileLayer);
    mapBaseTileLayer = null;
  }

  if (mapBaseMode === "modern") {
    mapBaseTileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 16,
      minZoom: 3
    }).addTo(bibleMap);
  } else if (mapBaseMode === "satellite") {
    mapBaseTileLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 16, minZoom: 3 }
    ).addTo(bibleMap);
  } else {
    mapBaseTileLayer = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}",
      { maxNativeZoom: 13, maxZoom: 15, minZoom: 3 }
    ).addTo(bibleMap);
  }
  mapBaseTileLayer.bringToBack();

  if (mapAncientRefLayer) {
    if (mapBaseMode === "modern") {
      if (bibleMap.hasLayer(mapAncientRefLayer)) bibleMap.removeLayer(mapAncientRefLayer);
    } else {
      if (!bibleMap.hasLayer(mapAncientRefLayer)) bibleMap.addLayer(mapAncientRefLayer);
    }
  }
}

function updateMapLegend() {
  const el = $("mapFixedLegend");
  if (!el) return;
  const parts = [`<span><i class="bml-dot"></i>주요 지명</span>`];
  if (mapLayers.territories) {
    parts.push(`<span><i class="bml-ref" style="background:#a78bfa;border-color:#c4b5fd;"></i>시대 영역</span>`);
  }
  if (mapLayers.routes) {
    parts.push(`<span><i class="bml-line" style="background:#f97316;"></i>이동 경로</span>`);
  }
  if (mapLayers.tribes) {
    parts.push(`<span><i class="bml-ref" style="background:#2dd4bf;border-color:#5eead4;"></i>12지파</span>`);
  }
  el.innerHTML = parts.join("");
}

function ensureLeafletMap() {
  injectMapUpgradeStyles();
  const canvas = $("bibleMapCanvas");
  if (typeof L === "undefined") {
    if (canvas) {
      canvas.innerHTML = `<div class="empty-box" style="height:100%;display:flex;align-items:center;justify-content:center;">지도를 불러오려면 인터넷 연결이 필요합니다.</div>`;
    }
    return null;
  }
  if (!bibleMap && canvas) {
    canvas.innerHTML = `
      <div id="bibleMapStage" class="map-rot-stage"></div>
      <div class="map-zoom-ctrl">
        <button type="button" data-map-zoom="in" title="지도 확대" aria-label="확대">+</button>
        <button type="button" data-map-zoom="out" title="지도 축소" aria-label="축소">−</button>
      </div>
      <div class="map-rot-ctrl" role="group" aria-label="지도 회전">
        <button type="button" data-map-rot="-15" title="왼쪽 15도 회전">↺</button>
        <button type="button" data-map-rot="reset" id="btnMapCompass" title="정북(0°)으로 복귀">
          <span class="map-compass-needle" id="mapCompassNeedle">▲</span>
          <span id="mapRotDegLabel">N</span>
        </button>
        <button type="button" data-map-rot="15" title="오른쪽 15도 회전">↻</button>
      </div>
      <div class="bible-map-legend map-fixed-legend" id="mapFixedLegend"></div>
    `;
    mapStageEl = $("bibleMapStage");

    bibleMap = L.map(mapStageEl, {
      zoomControl: false,
      attributionControl: false
    }).setView([31.95, 35.35], 7);

    // 성경 주요 강줄기 + 수역 + 기준 성읍
    mapAncientRefLayer = L.layerGroup().addTo(bibleMap);

    const rivers = [
      { name: "요단강", weight: 3.0, coords: [
        [33.24, 35.62], [33.05, 35.62], [32.89, 35.61],
        [32.71, 35.57], [32.62, 35.56], [32.49, 35.56],
        [32.35, 35.56], [32.22, 35.55], [32.10, 35.53],
        [31.98, 35.54], [31.86, 35.55], [31.76, 35.55]
      ]},
      { name: "야복강", weight: 1.8, coords: [[32.11, 35.55], [32.19, 35.68], [32.20, 35.85], [32.15, 36.02]] },
      { name: "아르논강", weight: 1.8, coords: [[31.46, 35.56], [31.46, 35.72], [31.44, 35.90]] },
      { name: "야르묵강", weight: 1.6, coords: [[32.64, 35.57], [32.70, 35.72], [32.74, 35.88]] },
      { name: "기손강", weight: 1.6, coords: [[32.81, 35.03], [32.73, 35.12], [32.63, 35.22]] }
    ];
    rivers.forEach((r) => {
      L.polyline(r.coords, { color: "#2563eb", weight: r.weight, opacity: 0.8, smoothFactor: 1.2 }).addTo(mapAncientRefLayer);
    });

    const waterRefs = [
      ["지중해", 32.25, 34.10],
      ["갈릴리 호수", 32.82, 35.59],
      ["요단강", 32.33, 35.55],
      ["사해", 31.52, 35.48],
      ["홍해", 28.40, 33.20]
    ];
    waterRefs.forEach(([label, lat, lng]) => {
      L.marker([lat, lng], { interactive: false, opacity: 0 })
        .bindTooltip(wrapUpright(label), { permanent: true, direction: "center", className: "bible-water-label" })
        .addTo(mapAncientRefLayer);
    });

    const refCities = [
      ["예루살렘", 31.7781, 35.2354],
      ["여리고", 31.8711, 35.4444],
      ["세겜", 32.2136, 35.2817],
      ["헤브론", 31.5247, 35.1107],
      ["브엘세바", 31.2448, 34.8407],
      ["다메섹", 33.5138, 36.2765]
    ];
    const localCityLayer = L.layerGroup();
    refCities.forEach(([label, lat, lng]) => {
      L.circleMarker([lat, lng], {
        radius: 3.2,
        color: "#ffffff",
        weight: 1.1,
        fillColor: "#475569",
        fillOpacity: 0.88,
        interactive: false
      }).bindTooltip(wrapUpright(label), {
        permanent: true,
        direction: "right",
        offset: [5, 0],
        className: "bible-ref-city"
      }).addTo(localCityLayer);
    });

    const syncLocalCities = () => {
      if (!bibleMap || !mapAncientRefLayer) return;
      const show = bibleMap.getZoom() >= 7 && mapBaseMode !== "modern";
      if (show) {
        if (!mapAncientRefLayer.hasLayer(localCityLayer)) mapAncientRefLayer.addLayer(localCityLayer);
      } else {
        if (mapAncientRefLayer.hasLayer(localCityLayer)) mapAncientRefLayer.removeLayer(localCityLayer);
      }
    };
    bibleMap.on("zoomend", syncLocalCities);
    syncLocalCities();

    // 팝업 내부 '해당 장 바로가기' 버튼 이벤트 연결
    bibleMap.on("popupopen", (e) => {
      const container = e.popup?.getElement?.();
      if (!container) return;
      container.querySelectorAll(".map-jump-verse").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const jb = Number(btn.dataset.jb);
          const jc = Number(btn.dataset.jc);
          const jv = Number(btn.dataset.jv) || 1;
          closeMapModal();
          loadChapter(jb, jc, jv, true, false);
        });
      });
    });

    mapTerrLayer = L.layerGroup().addTo(bibleMap);
    mapTribesLayer = L.layerGroup().addTo(bibleMap);
    mapRouteLayer = L.layerGroup().addTo(bibleMap);
    mapMarkersLayer = L.layerGroup().addTo(bibleMap);

    bindMapRotationGestures(canvas);
    applyBasemap(mapBaseMode);
    setMapBearing(mapBearing);
    updateMapLegend();
  }
  setTimeout(() => { bibleMap && bibleMap.invalidateSize(true); }, 60);
  setTimeout(() => { bibleMap && bibleMap.invalidateSize(true); }, 320);
  return bibleMap;
}

function resolvePlaceCoords(p) {
  if (p && typeof p.lat === "number" && typeof p.lng === "number" && p.lat !== 0 && p.lng !== 0) {
    return [p.lat, p.lng];
  }
  const name = String(p?.name || "").trim();
  if (name && typeof BIBLICAL_COORDS !== "undefined" && Array.isArray(BIBLICAL_COORDS)) {
    for (const entry of BIBLICAL_COORDS) {
      if (entry.exact) {
        if (entry.keys.some((k) => name === k)) return [entry.lat, entry.lng];
      } else {
        if (entry.keys.some((k) => name.includes(k))) return [entry.lat, entry.lng];
      }
    }
  }
  const lat = Number(p?.lat), lng = Number(p?.lng);
  if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) return [lat, lng];
  return null;
}

// -----------------------------------------------------------------------------
// 5. 영토 · 12지파 · 방향 화살표 경로 · 마커 렌더링
// -----------------------------------------------------------------------------
function addRouteWithArrows(coords, color, dash, tooltipText, targetLayer) {
  if (!Array.isArray(coords) || coords.length < 2 || !targetLayer) return;
  const poly = L.polyline(coords, {
    color: color || "#f59e0b",
    weight: 3.4,
    opacity: 0.92,
    dashArray: dash || "7, 5",
    smoothFactor: 1.1
  }).addTo(targetLayer);
  if (tooltipText) poly.bindTooltip(wrapUpright(tooltipText), { sticky: true });

  for (let i = 0; i < coords.length - 1; i++) {
    const [lat1, lng1] = coords[i];
    const [lat2, lng2] = coords[i + 1];
    const segKm = calcDistanceKm(lat1, lng1, lat2, lng2);
    if (segKm < 22) continue;
    const midLat = (lat1 + lat2) / 2;
    const midLng = (lng1 + lng2) / 2;
    const dx = (lng2 - lng1) * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
    const dy = lat2 - lat1;
    const deg = Math.atan2(-dy, dx) * (180 / Math.PI);

    const arrowIcon = L.divIcon({
      className: "map-route-arrow",
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      html: `<svg width="14" height="14" viewBox="0 0 16 16" style="transform:rotate(${deg.toFixed(1)}deg);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.85));"><path d="M2 3 L14 8 L2 13 L5.2 8 Z" fill="${color || "#f59e0b"}" stroke="#0a0e14" stroke-width="1"/></svg>`
    });
    L.marker([midLat, midLng], { icon: arrowIcon, interactive: false }).addTo(targetLayer);
  }
}

function renderOverlaysForPeriod(period, passagePlaces = null, paulFilter = null) {
  const map = ensureLeafletMap();
  if (!map || !mapTerrLayer || !mapTribesLayer || !mapRouteLayer) return;
  mapTerrLayer.clearLayers();
  mapTribesLayer.clearLayers();
  mapRouteLayer.clearLayers();

  // 1) 시대별 영토·제국 폴리곤
  if (mapLayers.territories && period && Array.isArray(period.territories)) {
    period.territories.forEach((t) => {
      if (!Array.isArray(t.coords) || t.coords.length < 3) return;
      const polygon = L.polygon(t.coords, {
        color: t.stroke || "#cbd5e1",
        weight: 1.8,
        opacity: 0.85,
        fillColor: t.fill || "#8b5cf6",
        fillOpacity: mapBaseMode === "satellite" ? 0.28 : 0.22
      }).addTo(mapTerrLayer);
      polygon.bindTooltip(wrapUpright(t.name), { sticky: true });

      const center = getPolygonCenter(t.coords);
      L.marker(center, { interactive: false, opacity: 0 })
        .bindTooltip(wrapUpright(t.name), {
          permanent: true,
          direction: "center",
          className: "bible-terr-label"
        })
        .addTo(mapTerrLayer);
    });
  }

  // 2) 이스라엘 12지파 분배 영역
  if (mapLayers.tribes) {
    TWELVE_TRIBES.forEach((tr) => {
      L.polygon(tr.coords, {
        color: tr.color,
        weight: 1.5,
        opacity: 0.85,
        dashArray: "3, 3",
        fillColor: tr.color,
        fillOpacity: 0.19
      }).addTo(mapTribesLayer);

      const center = getPolygonCenter(tr.coords);
      L.marker(center, { interactive: false, opacity: 0 })
        .bindTooltip(wrapUpright(tr.name), {
          permanent: true,
          direction: "center",
          className: "bible-tribe-label"
        })
        .addTo(mapTribesLayer);
    });
  }

  // 3) 이동 경로
  if (mapLayers.routes) {
    if (period && Array.isArray(period.routes) && period.routes.length && !passagePlaces) {
      let targetRoutes = period.routes;
      if (period.hasPaulFilters && paulFilter && paulFilter !== "all") {
        targetRoutes = period.routes.filter((r) => r.id === paulFilter);
      }
      targetRoutes.forEach((r) => {
        addRouteWithArrows(r.coords, r.color, r.dash, r.name, mapRouteLayer);
      });
    } else if (Array.isArray(passagePlaces) && passagePlaces.length >= 2) {
      const pts = passagePlaces.map((p) => resolvePlaceCoords(p)).filter(Boolean);
      if (pts.length >= 2) {
        addRouteWithArrows(pts, "#2dd4bf", "6, 6", "본문 지명 연결 동선", mapRouteLayer);
      }
    }
  }

  updateMapLegend();
}

function fitVisibleMapBounds(bounds, singleMarker = null) {
  if (!bibleMap || !bounds || !bounds.length) return;
  bibleMap.invalidateSize(true);
  if (bounds.length === 1) {
    bibleMap.setView(bounds[0], 8);
    if (singleMarker) singleMarker.openPopup();
    return;
  }
  const canvas = $("bibleMapCanvas");
  const cw = canvas?.clientWidth || 340;
  const ch = canvas?.clientHeight || 320;
  const sw = mapStageEl?.clientWidth || cw * 1.6;
  const sh = mapStageEl?.clientHeight || ch * 1.6;
  const padX = Math.max(36, Math.round((sw - cw) / 2) + 34);
  const padY = Math.max(40, Math.round((sh - ch) / 2) + 44);
  bibleMap.fitBounds(bounds, {
    paddingTopLeft: [padX, padY],
    paddingBottomRight: [padX, padY],
    maxZoom: 9
  });
}

function plotPlacesOnMap(places, markerColor = "#f59e0b", sequential = false, preserveView = false) {
  const map = ensureLeafletMap();
  if (!map || !mapMarkersLayer) return;
  mapMarkersLayer.clearLayers();

  const valid = (places || []).map((p) => {
    const coords = resolvePlaceCoords(p);
    if (coords) {
      p._lat = coords[0];
      p._lng = coords[1];
      return p;
    }
    return null;
  }).filter(Boolean);

  if (valid.length === 0) {
    if (!preserveView) map.setView([31.95, 35.35], 7);
    return;
  }

  const bounds = [];
  valid.forEach((p, idx) => {
    let marker;
    if (sequential) {
      const stepIcon = L.divIcon({
        className: "",
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        html: `<div class="map-step-icon" style="background:${markerColor};"><span class="rot-upright">${idx + 1}</span></div>`
      });
      marker = L.marker([p._lat, p._lng], { icon: stepIcon }).addTo(mapMarkersLayer);
    } else {
      marker = L.circleMarker([p._lat, p._lng], {
        radius: 8,
        color: "#0f172a",
        weight: 2.5,
        fillColor: markerColor,
        fillOpacity: 1
      }).addTo(mapMarkersLayer);
    }

    const accTag = p.accuracy
      ? `<div style="font-size:0.68rem;color:#94a3b8;margin-bottom:2px;">${escapeHtml(p.accuracy)}</div>`
      : "";
    const jumpBtns = Array.isArray(p.verses) && p.verses.length
      ? `<div>${p.verses.map((vs) =>
          `<button type="button" class="map-popup-jump map-jump-verse" data-jb="${vs.b}" data-jc="${vs.c}" data-jv="${vs.v || 1}">📖 ${escapeHtml(vs.label)} 보기</button>`
        ).join("")}</div>`
      : "";

    marker.bindPopup(`
      <div style="font-family:'Noto Sans KR',sans-serif;min-width:175px;">
        <div style="font-weight:700;color:#e2b07a;font-size:0.9rem;margin-bottom:2px;">${sequential ? `${idx + 1}. ` : ""}${escapeHtml(p.name)}</div>
        ${accTag}
        <div style="font-size:0.74rem;color:#2dd4bf;margin-bottom:4px;">${escapeHtml(p.modernLocation || "")}</div>
        <div style="font-size:0.78rem;line-height:1.48;">${escapeHtml(p.event || "")}</div>
        ${jumpBtns}
      </div>
    `);
    marker.bindTooltip(wrapUpright(p.name), {
      permanent: true,
      direction: "top",
      offset: [0, sequential ? -13 : -9],
      className: "bible-map-label"
    });
    marker.on("click", () => highlightPlaceCard(idx));
    p._marker = marker;
    bounds.push([p._lat, p._lng]);
  });

  if (!preserveView) {
    const singleMarker = bounds.length === 1 ? valid[0]._marker : null;
    fitVisibleMapBounds(bounds, singleMarker);
    setTimeout(() => fitVisibleMapBounds(bounds, singleMarker), 280);
  }
}

function highlightPlaceCard(idx) {
  document.querySelectorAll("#mapPlaceList .place-card").forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });
}

function renderPlaceCards(places, opts = {}) {
  const sequential = Boolean(opts.sequential);
  const badgeColor = opts.color || "#e2b07a";
  currentMapPlaces = places || [];
  if (!currentMapPlaces.length) {
    $("mapPlaceList").innerHTML = `<div class="empty-box">표시할 지명 정보가 없습니다. 상단의 시대 버튼이나 구약·신약 성지 탭을 선택해 살펴보실 수 있습니다.</div>`;
    return;
  }

  $("mapPlaceList").innerHTML = currentMapPlaces.map((p, i) => {
    const coords = resolvePlaceCoords(p);
    let distHtml = "";
    if (coords) {
      if (sequential && i > 0) {
        const prevCoords = resolvePlaceCoords(currentMapPlaces[i - 1]);
        if (prevCoords) {
          const km = calcDistanceKm(prevCoords[0], prevCoords[1], coords[0], coords[1]);
          const est = formatWalkEstimate(km);
          if (est) distHtml = `<div class="map-dist-chip">🧭 이전 지점(${escapeHtml(currentMapPlaces[i - 1].name)})에서 ${est}</div>`;
        }
      } else if (!sequential) {
        const kmFromJer = calcDistanceKm(31.78, 35.23, coords[0], coords[1]);
        if (kmFromJer >= 12) {
          const est = formatWalkEstimate(kmFromJer);
          if (est) distHtml = `<div class="map-dist-chip">🧭 예루살렘 기준 ${est}</div>`;
        }
      }
    }

    const personsHtml = Array.isArray(p.persons) && p.persons.length
      ? `<div style="font-size:0.76rem;color:#cbd5e1;margin-top:5px;"><strong>관련 인물:</strong> ${escapeHtml(p.persons.join(", "))}</div>`
      : "";
    const accHtml = p.accuracy
      ? `<span style="font-size:0.68rem;color:#94a3b8;background:rgba(148,163,184,0.12);padding:2px 7px;border-radius:99px;">${escapeHtml(p.accuracy)}</span>`
      : "";
    const versesHtml = Array.isArray(p.verses) && p.verses.length
      ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;">${p.verses.map((vs) =>
          `<button type="button" class="badge map-jump-verse" data-jb="${vs.b}" data-jc="${vs.c}" data-jv="${vs.v || 1}" style="cursor:pointer;margin:0;">📖 ${escapeHtml(vs.label)} 바로가기</button>`
        ).join("")}</div>`
      : "";
    const stepBadge = sequential
      ? `<span class="map-step-num-pill" style="background:${badgeColor};">${i + 1}</span>`
      : "📍 ";

    return `
      <div class="place-card" data-pidx="${i}">
        <div class="place-head">
          <span class="place-name">${stepBadge}${escapeHtml(p.name)}</span>
          <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
            ${accHtml}
            ${p.modernLocation ? `<span class="place-modern">${escapeHtml(p.modernLocation)}</span>` : ""}
          </div>
        </div>
        <div class="place-event">${escapeHtml(p.event || "")}</div>
        <div class="place-hist">${escapeHtml(p.historicalBackground || "")}</div>
        ${distHtml}
        ${personsHtml}
        ${versesHtml}
      </div>
    `;
  }).join("");
}

// -----------------------------------------------------------------------------
// 6. 모달 상단 시대 선택 바 · 레이어 필터 · 바울 차수 필터 UI
// -----------------------------------------------------------------------------
function ensureMapToolbars() {
  injectMapUpgradeStyles();
  const tabsContainer = document.querySelector("#mapModal .map-tabs");
  if (!tabsContainer) return;

  // 1) 8대 시대 가로 슬라이딩 바
  let themeBar = $("mapThemeBar");
  if (!themeBar) {
    themeBar = document.createElement("div");
    themeBar.id = "mapThemeBar";
    themeBar.className = "map-theme-bar";
    tabsContainer.insertAdjacentElement("afterend", themeBar);
  }
  const matched = resolvePeriodByChapter(state.bookId, state.chapter);
  themeBar.innerHTML = HISTORICAL_ATLAS.periods.map((p) => {
    const active = mapViewMode === `theme:${p.id}`;
    const isCur = matched && matched.id === p.id;
    return `<button type="button" class="map-era-btn${active ? " active" : ""}" data-theme-id="${escapeHtml(p.id)}" style="${active ? `border-color:${p.color};` : ""}">${isCur ? "★ " : ""}${escapeHtml(p.shortTitle)}</button>`;
  }).join("");

  // 2) 레이어 토글 + 고대/현대/위성 스위치
  let ctrlBar = $("mapControlsBar");
  if (!ctrlBar) {
    ctrlBar = document.createElement("div");
    ctrlBar.id = "mapControlsBar";
    ctrlBar.className = "map-controls-bar";
    themeBar.insertAdjacentElement("afterend", ctrlBar);
  }
  ctrlBar.innerHTML = `
    <div class="map-chip-group">
      <button type="button" class="map-layer-chip${mapLayers.territories ? " active" : ""}" data-map-layer="territories">영역</button>
      <button type="button" class="map-layer-chip${mapLayers.routes ? " active" : ""}" data-map-layer="routes">경로</button>
      <button type="button" class="map-layer-chip${mapLayers.tribes ? " active" : ""}" data-map-layer="tribes">12지파</button>
    </div>
    <div class="map-base-seg" role="group" aria-label="지도 배경 전환">
      <button type="button" class="map-base-btn${mapBaseMode === "ancient" ? " active" : ""}" data-map-base="ancient">고대 지형</button>
      <button type="button" class="map-base-btn${mapBaseMode === "modern" ? " active" : ""}" data-map-base="modern">현대 지도</button>
      <button type="button" class="map-base-btn${mapBaseMode === "satellite" ? " active" : ""}" data-map-base="satellite">위성</button>
    </div>
  `;

  // 3) 바울 전도여행 차수 분리 바 ('초대교회·바울 선교' 시대 및 '신약·바울 전도여행' 탭 공통 표시)
  let subBar = $("mapSubRouteBar");
  if (!subBar) {
    subBar = document.createElement("div");
    subBar.id = "mapSubRouteBar";
    subBar.className = "map-subroute-bar";
    ctrlBar.insertAdjacentElement("afterend", subBar);
  }
  const paulPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "acts_paul");
  const showPaulSub = (mapViewMode === "theme:acts_paul" || mapViewMode === "nt_atlas") && paulPeriod;
  subBar.classList.toggle("show", Boolean(showPaulSub));
  if (showPaulSub) {
    const chips = paulPeriod.routes.map((r) =>
      `<button type="button" class="map-sub-chip${activePaulFilter === r.id ? " active" : ""}" data-paul-route="${escapeHtml(r.id)}"><i class="map-sub-dot" style="background:${r.color};"></i>${escapeHtml(r.label)}</button>`
    );
    if (mapViewMode === "nt_atlas") {
      chips.push(
        `<button type="button" class="map-sub-chip${activePaulFilter === "gospels" ? " active" : ""}" data-paul-route="gospels"><i class="map-sub-dot" style="background:#60a5fa;"></i>예수님 사역</button>`
      );
    }
    chips.push(
      `<button type="button" class="map-sub-chip${activePaulFilter === "all" ? " active" : ""}" data-paul-route="all">전체 비교</button>`
    );
    subBar.innerHTML = chips.join("");
  } else {
    subBar.innerHTML = "";
  }
}

// -----------------------------------------------------------------------------
// 7. 메인 모달 렌더링 & 이벤트 (preserveView 옵션으로 현재 지도 크기·위치 유지)
// -----------------------------------------------------------------------------
function renderPaulOrNtView(preserveView) {
  const paulPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "acts_paul");
  const gospelPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "gospels");
  const filter = activePaulFilter || "paul1";

  // 예수님 사역 필터 (신약 탭)
  if (filter === "gospels" && gospelPeriod) {
    $("mapModalTitle").textContent = "신약 · 예수님 공생애 사역 지도";
    $("mapOverviewBox").innerHTML = `
      <div class="map-overview">
        <h4>${escapeHtml(gospelPeriod.title)}</h4>
        ${escapeHtml(gospelPeriod.summary)}
      </div>`;
    renderOverlaysForPeriod(gospelPeriod, null, null);
    renderPlaceCards(gospelPeriod.places, { sequential: true, color: gospelPeriod.color });
    plotPlacesOnMap(gospelPeriod.places, gospelPeriod.color, true, preserveView);
    return;
  }

  // 바울 1차 / 2차 / 3차 / 로마 압송 개별 보기
  if (filter !== "all" && PAUL_ROUTE_PLACES[filter]) {
    const routeObj = paulPeriod.routes.find((r) => r.id === filter);
    const places = PAUL_ROUTE_PLACES[filter];
    const color = routeObj?.color || "#38bdf8";
    $("mapModalTitle").textContent = `사도 바울 ${routeObj?.label || ""} 지도`;
    $("mapOverviewBox").innerHTML = `
      <div class="map-overview">
        <h4>${escapeHtml(routeObj?.name || paulPeriod.title)}</h4>
        ${escapeHtml(routeObj?.summary || paulPeriod.summary)}
      </div>`;
    renderOverlaysForPeriod(paulPeriod, null, filter);
    renderPlaceCards(places, { sequential: true, color });
    plotPlacesOnMap(places, color, true, preserveView);
    return;
  }

  // 전체 비교 보기
  $("mapModalTitle").textContent = "신약 · 바울 전도여행 전체 비교";
  $("mapOverviewBox").innerHTML = `
    <div class="map-overview">
      <h4>사도 바울 1~3차 전도여행 · 로마 압송 전체 비교</h4>
      위 차수 버튼(<strong>1차 · 2차 · 3차 · 로마 압송</strong>)을 누르면 해당 여정만 순서 번호와 화살표로 깔끔하게 분리해 보실 수 있습니다.
    </div>`;
  const allPlaces = mapViewMode === "nt_atlas" && typeof NT_ATLAS !== "undefined" && NT_ATLAS.length
    ? NT_ATLAS
    : getAllPaulPlacesMerged();
  renderOverlaysForPeriod(paulPeriod, null, "all");
  renderPlaceCards(allPlaces, { sequential: false, color: "#60a5fa" });
  plotPlacesOnMap(allPlaces, "#60a5fa", false, preserveView);
}

function renderMapModal(opts = {}) {
  const preserveView = Boolean(opts && opts.preserveView);
  const v = getVerse();
  const b = getBook();
  ensureMapToolbars();

  $("btnMapPassage").classList.toggle("active", mapViewMode === "passage");
  $("btnMapAtlas").classList.toggle("active", mapViewMode === "atlas");
  $("btnMapNtAtlas")?.classList.toggle("active", mapViewMode === "nt_atlas");
  $("btnReMap").style.visibility = mapViewMode === "passage" ? "visible" : "hidden";

  // A) 신약·바울 전도여행 탭 또는 '초대교회·바울 선교' 시대
  if (mapViewMode === "nt_atlas" || mapViewMode === "theme:acts_paul") {
    if (mapViewMode === "theme:acts_paul" && activePaulFilter === "gospels") {
      activePaulFilter = "paul1";
      ensureMapToolbars();
    }
    renderPaulOrNtView(preserveView);
    return;
  }

  // B) 그 외 7대 시대 역사 아틀라스 모드
  if (mapViewMode.startsWith("theme:")) {
    const pid = mapViewMode.slice(6);
    const period = HISTORICAL_ATLAS.periods.find((p) => p.id === pid);
    if (period) {
      $("mapModalTitle").textContent = `${period.shortTitle} · 성경 역사 지도`;
      const places = period.places || [];
      const markerColor = period.color || "#f59e0b";
      $("mapOverviewBox").innerHTML = `
        <div class="map-overview">
          <h4>${escapeHtml(period.title)}</h4>
          ${escapeHtml(period.summary)}
        </div>`;
      renderOverlaysForPeriod(period, null, null);
      renderPlaceCards(places, { sequential: Boolean(period.sequential), color: markerColor });
      plotPlacesOnMap(places, markerColor, Boolean(period.sequential), preserveView);
      return;
    }
  }

  // C) 구약 주요 성지 탭
  if (mapViewMode === "atlas") {
    $("mapModalTitle").textContent = "구약 주요 성지 지도 · 역사";
    $("mapOverviewBox").innerHTML = `
      <div class="map-overview">
        <h4>구약 성경 주요 성지 안내</h4>
        아래 지역 카드를 누르시면 지도가 해당 위치로 이동합니다. 상단 시대 바를 옆으로 밀어 <strong>출애굽·정복·통일·분열왕국</strong> 지도를 바로 살펴보세요.
      </div>`;
    const otPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "united");
    renderOverlaysForPeriod(otPeriod, null, null);
    const otList = typeof OT_ATLAS !== "undefined" ? OT_ATLAS : [];
    renderPlaceCards(otList, { sequential: false });
    plotPlacesOnMap(otList, "#e2b07a", false, preserveView);
    return;
  }

  // D) 현재 본문 지역·사건
  const curPeriod = resolvePeriodByChapter(state.bookId, state.chapter);
  $("mapModalTitle").textContent = `${b.name} ${state.chapter}:${v ? v.verse : 1} 성경 지도 · 역사`;
  if (!v) return;
  const k = `${state.bookId}-${state.chapter}-${v.verse}`;
  const loading = inFlight.map.has(k);
  $("btnReMap").disabled = loading;
  $("btnReMap").textContent = loading ? "분석 중..." : "다시 분석";

  const data = getSaved("map", v);
  if (data) {
    const overviewTxt = typeof fixVerseParticles === "function" ? fixVerseParticles(data.overview) : data.overview;
    $("mapOverviewBox").innerHTML = data.overview ? `
      <div class="map-overview">
        <h4>${escapeHtml(b.name)} ${state.chapter}장 ${v.verse}절 지리·역사 요약${curPeriod ? ` · ${escapeHtml(curPeriod.shortTitle)}` : ""}</h4>
        ${escapeHtml(overviewTxt)}
      </div>` : "";
    const places = Array.isArray(data.places) ? data.places : [];
    const seq = places.length >= 2;
    renderOverlaysForPeriod(curPeriod, places, null);
    renderPlaceCards(places, { sequential: seq, color: "#2dd4bf" });
    plotPlacesOnMap(places, "#f59e0b", seq, preserveView);
  } else if (loading) {
    $("mapOverviewBox").innerHTML = `<div class="empty-box"><span class="spin"></span>현재 본문에 등장하는 지역과 사건, 역사적 배경을 정리하고 있습니다...</div>`;
    $("mapPlaceList").innerHTML = "";
    renderOverlaysForPeriod(curPeriod, null, null);
  } else {
    $("mapOverviewBox").innerHTML = isAdmin
      ? `<div class="empty-box">상단의 <strong>다시 분석</strong> 버튼을 눌러 현재 본문의 지리·역사 배경을 확인해 보세요.</div>`
      : `<div class="empty-box">현재 본문의 지리·역사 배경을 아직 불러오지 않았습니다.<br/><button class="btn-primary btn-blue" id="btnLoadMapOnce" style="margin-top:10px;">지리·역사 불러오기</button></div>`;
    $("mapPlaceList").innerHTML = "";
    $("btnLoadMapOnce")?.addEventListener("click", async () => {
      const curV = getVerse();
      if (!curV || getSaved("map", curV)) return;
      try {
        const p = requestAi("map", state.bookId, state.chapter, curV);
        renderMapModal();
        await p;
      } catch (err) { alert(err.message); }
    });
    renderOverlaysForPeriod(curPeriod, null, null);
  }
}

async function openMapModal() {
  $("mapModal").classList.add("open");
  const matchedPeriod = resolvePeriodByChapter(state.bookId, state.chapter);
  if (matchedPeriod) {
    mapViewMode = `theme:${matchedPeriod.id}`;
    mapLayers.tribes = Boolean(matchedPeriod.autoTribes);
    activePaulFilter = matchedPeriod.id === "acts_paul"
      ? resolvePaulFilterByChapter(state.bookId, state.chapter)
      : "paul1";
  } else {
    mapViewMode = "passage";
  }
  renderMapModal({ preserveView: false });

  setTimeout(() => {
    const activeEra = document.querySelector("#mapThemeBar .map-era-btn.active");
    activeEra?.scrollIntoView?.({ behavior: "smooth", inline: "center", block: "nearest" });
  }, 80);

  if (mapViewMode === "passage") {
    const v = getVerse();
    if (v && !getSaved("map", v) && navigator.onLine) {
      try {
        const p = requestAi("map", state.bookId, state.chapter, v);
        renderMapModal();
        await p;
      } catch {}
    }
  }
}

function closeMapModal() {
  $("mapModal").classList.remove("open");
}

function initMapEvents() {
  $("btnOpenMap").addEventListener("click", openMapModal);
  $("btnCloseMap").addEventListener("click", closeMapModal);
  $("mapModal").addEventListener("click", (e) => { if (e.target === $("mapModal")) closeMapModal(); });
  $("btnMapPassage").addEventListener("click", () => { mapViewMode = "passage"; renderMapModal(); });
  $("btnMapAtlas").addEventListener("click", () => { mapViewMode = "atlas"; renderMapModal(); });
  $("btnMapNtAtlas")?.addEventListener("click", () => {
    mapViewMode = "nt_atlas";
    if (!activePaulFilter || activePaulFilter === "all") activePaulFilter = "paul1";
    renderMapModal();
  });

  $("mapModal").addEventListener("click", (e) => {
    // 줌 버튼 (+ / -)
    const zoomBtn = e.target.closest("[data-map-zoom]");
    if (zoomBtn && bibleMap) {
      e.stopPropagation();
      if (zoomBtn.dataset.mapZoom === "in") bibleMap.zoomIn();
      else bibleMap.zoomOut();
      return;
    }

    // 회전 버튼 (↺ / N / ↻)
    const rotBtn = e.target.closest("[data-map-rot]");
    if (rotBtn) {
      e.stopPropagation();
      const act = rotBtn.dataset.mapRot;
      if (act === "reset") setMapBearing(0);
      else setMapBearing(mapBearing + Number(act));
      return;
    }

    // 8대 시대 버튼
    const themeBtn = e.target.closest("[data-theme-id]");
    if (themeBtn) {
      const pid = themeBtn.dataset.themeId;
      const period = HISTORICAL_ATLAS.periods.find((p) => p.id === pid);
      mapViewMode = `theme:${pid}`;
      if (period && period.autoTribes) mapLayers.tribes = true;
      else if (pid !== "conquest") mapLayers.tribes = false;
      if (pid === "acts_paul") {
        activePaulFilter = resolvePaulFilterByChapter(state.bookId, state.chapter);
      }
      renderMapModal({ preserveView: false });
      return;
    }

    // 레이어 토글 (현재 지도 크기·위치·회전 그대로 유지!)
    const layerBtn = e.target.closest("[data-map-layer]");
    if (layerBtn) {
      const key = layerBtn.dataset.mapLayer;
      if (key in mapLayers) {
        mapLayers[key] = !mapLayers[key];
        renderMapModal({ preserveView: true });
      }
      return;
    }

    // 지도 배경 전환 (현재 지도 크기·위치·회전 그대로 유지!)
    const baseBtn = e.target.closest("[data-map-base]");
    if (baseBtn) {
      applyBasemap(baseBtn.dataset.mapBase);
      renderMapModal({ preserveView: true });
      return;
    }

    // 바울 전도여행 차수 필터 (1차 · 2차 · 3차 · 로마 압송 · 예수님 사역 · 전체 비교)
    const paulBtn = e.target.closest("[data-paul-route]");
    if (paulBtn) {
      activePaulFilter = paulBtn.dataset.paulRoute || "paul1";
      renderMapModal({ preserveView: false });
      return;
    }

    // 구절 바로가기
    const jumpBtn = e.target.closest(".map-jump-verse");
    if (jumpBtn) {
      e.stopPropagation();
      const jb = Number(jumpBtn.dataset.jb);
      const jc = Number(jumpBtn.dataset.jc);
      const jv = Number(jumpBtn.dataset.jv) || 1;
      closeMapModal();
      loadChapter(jb, jc, jv, true, false);
    }
  });

  $("btnReMap").addEventListener("click", async () => {
    const v = getVerse();
    if (!v) return;
    if (!isAdmin && getSaved("map", v)) {
      alert("다시 분석 기능은 관리자만 사용할 수 있습니다.");
      return;
    }
    try {
      const p = requestAi("map", state.bookId, state.chapter, v, { force: isAdmin });
      renderMapModal();
      await p;
    } catch (err) {
      alert(err.message);
    }
  });

  $("mapPlaceList").addEventListener("click", (e) => {
    if (e.target.closest(".map-jump-verse")) return;
    const card = e.target.closest(".place-card");
    if (!card) return;
    const idx = Number(card.dataset.pidx);
    const p = currentMapPlaces[idx];
    if (!p) return;
    highlightPlaceCard(idx);
    const lat = Number(p._lat ?? p.lat), lng = Number(p._lng ?? p.lng);
    const modalBody = document.querySelector("#mapModal .modal-body");
    if (modalBody) modalBody.scrollTo({ top: 0, behavior: "smooth" });
    if (bibleMap && !isNaN(lat) && !isNaN(lng)) {
      bibleMap.invalidateSize(true);
      bibleMap.flyTo([lat, lng], Math.max(bibleMap.getZoom(), 8), { duration: 0.6 });
      if (p._marker) p._marker.openPopup();
    }
  });
}