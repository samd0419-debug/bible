// =============================================================================
// map.js — 다바르 · 로고스 성경 역사 아틀라스 v6
// (1,189장 R2 장 단위 자동 매칭 · 8대 시대 영토 · 12지파 · 예수님 4단계 동선 우선 배치 · 바울 분리 · 전체화면 지원)
// =============================================================================

let bibleMap = null;
let mapMarkersLayer = null;
let mapTerrLayer = null;
let mapTribesLayer = null;
let mapRouteLayer = null;
let mapBaseTileLayer = null;
let mapAncientRefLayer = null;
let mapLegendCtrl = null;

let mapViewMode = "passage"; // "passage" | "theme:<id>" | "atlas" | "nt_atlas"
let currentMapPlaces = [];
let mapBaseMode = "ancient"; // "ancient" | "modern" | "satellite"
let mapLayers = {
  territories: true,
  routes: true,
  tribes: false
};
let activePaulFilter = "gospels"; // "gospels" | "paul1" | "paul2" | "paul3" | "paul4" | "all"
let activeJesusFilter = "jesus1"; // "jesus1" | "jesus2" | "jesus3" | "jesus4" | "all"
let mapStyleInjected = false;
let mapFullscreen = false;
let mapFsCtrlBtn = null;
let mapFitTimer = null;
let mapTempFocusMarker = null;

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

const JESUS_ROUTE_PLACES = {
  jesus1: [
    {
      name: "베들레헴", lat: 31.70, lng: 35.20, modernLocation: "예루살렘 남쪽 베들레헴",
      accuracy: "고고학 확인",
      event: "다윗의 동네 구유에서 탄생하시고 목자와 동방 박사들의 경배를 받으심",
      historicalBackground: "미가 5장 2절의 예언대로 메시아 탄생의 무대가 된 유다 성읍입니다.",
      persons: ["예수님", "마리아", "요셉"],
      verses: [{ label: "마 2:1", b: 40, c: 2, v: 1 }, { label: "눅 2:11", b: 42, c: 2, v: 11 }]
    },
    {
      name: "애굽 피난", lat: 30.13, lng: 31.31, modernLocation: "이집트 나일 삼각주(헬리오폴리스 일대)",
      accuracy: "전통 추정",
      event: "헤롯의 살해 위협을 피해 애굽으로 피신하셨다가 돌아오심",
      historicalBackground: "호세아 11장 1절(“애굽에서 내 아들을 불렀다”)의 말씀을 이루신 여정입니다.",
      persons: ["예수님", "요셉", "마리아"],
      verses: [{ label: "마 2:14", b: 40, c: 2, v: 14 }]
    },
    {
      name: "나사렛", lat: 32.70, lng: 35.30, modernLocation: "이스라엘 북부 나사렛",
      accuracy: "고고학 확인",
      event: "유년기와 청년기를 보내시며 지혜와 키가 자라신 고향",
      historicalBackground: "갈릴리 남부 산지의 소박한 마을로, 훗날 회당에서 이사야 두루마리를 읽으셨습니다.",
      persons: ["예수님", "마리아", "요셉"],
      verses: [{ label: "눅 2:51", b: 42, c: 2, v: 51 }, { label: "눅 4:16", b: 42, c: 4, v: 16 }]
    },
    {
      name: "요단강 세례터", lat: 31.84, lng: 35.55, modernLocation: "요단강 하류 카스르 엘 야후드(요단 건너편 베다니)",
      accuracy: "유력 추정",
      event: "세례 요한에게 세례를 받으시고 성령이 비둘기같이 임하심",
      historicalBackground: "공생애의 공식적인 출발점이자, 이어서 유대 광야에서 40일간 시험을 이기셨습니다.",
      persons: ["예수님", "세례 요한"],
      verses: [{ label: "마 3:16", b: 40, c: 3, v: 16 }, { label: "요 1:28", b: 43, c: 1, v: 28 }]
    },
    {
      name: "갈릴리 가나", lat: 32.75, lng: 35.34, modernLocation: "나사렛 북동쪽 카프르 칸나",
      accuracy: "전통 추정",
      event: "혼인 잔치에서 물로 포도주를 만드신 첫 번째 표적",
      historicalBackground: "예수님의 영광을 처음 드러내시어 제자들이 그분을 믿게 된 갈릴리 마을입니다.",
      persons: ["예수님", "마리아", "제자들"],
      verses: [{ label: "요 2:1", b: 43, c: 2, v: 1 }, { label: "요 2:11", b: 43, c: 2, v: 11 }]
    }
  ],
  jesus2: [
    {
      name: "나사렛", lat: 32.70, lng: 35.30, modernLocation: "이스라엘 북부 나사렛",
      accuracy: "고고학 확인",
      event: "회당에서 은혜의 해를 선포하신 뒤 갈릴리 사역을 본격적으로 시작하심",
      historicalBackground: "고향에서 배척받으신 뒤 갈릴리 호수 북안 가버나움으로 사역 본부를 옮기셨습니다.",
      persons: ["예수님"],
      verses: [{ label: "눅 4:18", b: 42, c: 4, v: 18 }]
    },
    {
      name: "가버나움", lat: 32.88, lng: 35.57, modernLocation: "갈릴리 호수 북서안 크파르 나훔",
      accuracy: "고고학 확인",
      event: "갈릴리 공생애의 중심 본부 · 베드로·안드레·마태를 부르시고 수많은 병자를 고치심",
      historicalBackground: "회당 유적과 베드로 장모의 집 터가 남아 있는 갈릴리 호변의 교통 요충지입니다.",
      persons: ["예수님", "베드로", "마태", "백부장"],
      verses: [{ label: "마 4:13", b: 40, c: 4, v: 13 }, { label: "막 2:1", b: 41, c: 2, v: 1 }]
    },
    {
      name: "갈릴리 호수 (팔복산·타브가)", lat: 32.87, lng: 35.55, modernLocation: "갈릴리 호수 북서쪽 언덕과 해변",
      accuracy: "고고학 확인",
      event: "산상수훈을 가르치시고 풍랑을 잠잠케 하시며 물 위를 걸으심",
      historicalBackground: "호수 주변 언덕과 배 위에서 하나님 나라의 비유를 들려주셨습니다.",
      persons: ["예수님", "열두 제자"],
      verses: [{ label: "마 5:1", b: 40, c: 5, v: 1 }, { label: "막 4:39", b: 41, c: 4, v: 39 }]
    },
    {
      name: "벳새다", lat: 32.91, lng: 35.63, modernLocation: "갈릴리 호수 북동쪽 벳새다 들판",
      accuracy: "고고학 유력",
      event: "보리떡 다섯 개와 물고기 두 마리로 오천 명을 먹이심(오병이어)",
      historicalBackground: "베드로·안드레·빌립의 원래 고향이자 광야의 기적이 일어난 들판입니다.",
      persons: ["예수님", "빌립", "안드레"],
      verses: [{ label: "눅 9:10", b: 42, c: 9, v: 10 }, { label: "요 6:11", b: 43, c: 6, v: 11 }]
    },
    {
      name: "가이사랴 빌립보", lat: 33.25, lng: 35.69, modernLocation: "골란 고원 북단 바니아스",
      accuracy: "고고학 확인",
      event: "베드로의 신앙고백(“주는 그리스도시요 살아 계신 하나님의 아들이시니이다”)",
      historicalBackground: "이 고백 이후 예수님께서는 예루살렘에서의 고난과 부활을 처음 예고하셨습니다.",
      persons: ["예수님", "베드로", "제자들"],
      verses: [{ label: "마 16:16", b: 40, c: 16, v: 16 }]
    }
  ],
  jesus3: [
    {
      name: "수가성 (사마리아)", lat: 32.21, lng: 35.28, modernLocation: "세겜 인근 야곱의 우물",
      accuracy: "고고학 확인",
      event: "사마리아 여인에게 영원히 목마르지 않는 생수와 영과 진리의 예배를 가르치심",
      historicalBackground: "유대인들이 기피하던 사마리아를 친히 통과하시며 복음의 경계를 넓히셨습니다.",
      persons: ["예수님", "사마리아 여인"],
      verses: [{ label: "요 4:14", b: 43, c: 4, v: 14 }]
    },
    {
      name: "예루살렘 (성전·베데스다)", lat: 31.78, lng: 35.23, modernLocation: "이스라엘 예루살렘 구시가지",
      accuracy: "고고학 확인",
      event: "절기마다 올라가시어 38년 된 병자와 나면서 맹인 된 자를 고치시고 진리를 선포하심",
      historicalBackground: "초막절과 수전절에 “나는 세상의 빛이라”, “나는 선한 목자라”고 말씀하셨습니다.",
      persons: ["예수님", "바리새인들"],
      verses: [{ label: "요 5:8", b: 43, c: 5, v: 8 }, { label: "요 8:12", b: 43, c: 8, v: 12 }]
    },
    {
      name: "베다니", lat: 31.77, lng: 35.26, modernLocation: "감람산 동쪽 기슭 알 에이자리야",
      accuracy: "고고학 확인",
      event: "죽은 지 나흘 된 나사로를 살리시며 “나는 부활이요 생명이니” 선포하심",
      historicalBackground: "마르다·마리아·나사로의 집이 있던 마을로, 예루살렘 방문 시 머무시던 쉼터입니다.",
      persons: ["예수님", "나사로", "마르다", "마리아"],
      verses: [{ label: "요 11:25", b: 43, c: 11, v: 25 }, { label: "요 11:43", b: 43, c: 11, v: 43 }]
    },
    {
      name: "여리고", lat: 31.87, lng: 35.44, modernLocation: "요단 계곡 서편 여리고",
      accuracy: "고고학 확인",
      event: "예루살렘으로 올라가는 마지막 길목에서 바디매오를 고치시고 삭개오의 집에 유하심",
      historicalBackground: "요단 계곡에서 예루살렘 산지로 올라가기 직전의 마지막 오아시스 성읍입니다.",
      persons: ["예수님", "삭개오", "바디매오"],
      verses: [{ label: "눅 19:5", b: 42, c: 19, v: 5 }, { label: "막 10:46", b: 41, c: 10, v: 46 }]
    }
  ],
  jesus4: [
    {
      name: "베다니 · 벳바게", lat: 31.77, lng: 35.26, modernLocation: "감람산 동편",
      accuracy: "고고학 확인",
      event: "마리아의 향유 옥합 헌신을 받으시고 나귀 새끼를 타고 예루살렘 입성을 시작하심",
      historicalBackground: "고난 주간의 시작점이자 십자가 장사를 미리 준비하신 곳입니다.",
      persons: ["예수님", "마리아", "제자들"],
      verses: [{ label: "마 21:1", b: 40, c: 21, v: 1 }, { label: "요 12:3", b: 43, c: 12, v: 3 }]
    },
    {
      name: "예루살렘 (다락방·겟세마네·골고다)", lat: 31.78, lng: 35.23, modernLocation: "이스라엘 예루살렘 구시가지",
      accuracy: "고고학 확인",
      event: "최후의 만찬, 겟세마네 기도, 골고다 십자가 대속과 사흘 만의 부활",
      historicalBackground: "유월절 어린양으로 죽으시고 부활하시어 구속 사역을 완성하신 중심 도성입니다.",
      persons: ["예수님", "열두 제자", "빌라도"],
      verses: [{ label: "요 19:30", b: 43, c: 19, v: 30 }, { label: "눅 24:6", b: 42, c: 24, v: 6 }]
    },
    {
      name: "엠마오", lat: 31.84, lng: 35.00, modernLocation: "예루살렘 서북쪽 약 11km 추정지",
      accuracy: "전통 추정",
      event: "부활하신 당일 낙심한 두 제자와 동행하시며 성경을 풀어 주시고 떡을 떼심",
      historicalBackground: "제자들의 눈이 열려 부활하신 주님을 알아보고 다시 예루살렘으로 달려간 곳입니다.",
      persons: ["예수님", "글로바"],
      verses: [{ label: "눅 24:13", b: 42, c: 24, v: 13 }, { label: "눅 24:31", b: 42, c: 24, v: 31 }]
    },
    {
      name: "갈릴리 호수 (디베랴)", lat: 32.87, lng: 35.55, modernLocation: "갈릴리 호수 북서안",
      accuracy: "고고학 확인",
      event: "부활 후 제자들에게 나타나 숯불에 생선을 구워 주시며 베드로의 사명을 회복시키심",
      historicalBackground: "“네가 나를 사랑하느냐 · 내 양을 먹이라”고 부탁하신 회복의 해변입니다.",
      persons: ["예수님", "베드로", "요한"],
      verses: [{ label: "요 21:15", b: 43, c: 21, v: 15 }]
    },
    {
      name: "감람산 (승천)", lat: 31.78, lng: 35.25, modernLocation: "예루살렘 동편 감람산 정상",
      accuracy: "고고학 확인",
      event: "성령의 권능과 땅 끝까지 증인이 될 사명을 주시고 하늘로 승천하심",
      historicalBackground: "제자들이 축복을 받고 큰 기쁨으로 예루살렘에 돌아가 초대교회를 준비했습니다.",
      persons: ["예수님", "열한 제자"],
      verses: [{ label: "행 1:8", b: 44, c: 1, v: 8 }, { label: "눅 24:50", b: 42, c: 24, v: 50 }]
    }
  ]
};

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
      event: "밤중까지 강론하다 창에서 떨어진 청년 유두고를 살린 곳",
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
      shortTitle: "예수님 동선",
      title: "복음서 시대 · 예수님 생애와 공생애 동선",
      color: "#60a5fa",
      sequential: true,
      hasJesusFilters: true,
      summary: "예수님의 탄생·세례부터 갈릴리 사역, 유대·사마리아, 고난·부활·승천까지 아래 단계 버튼으로 겹치지 않게 따라가 보실 수 있습니다. (마태~요한복음)",
      territories: [
        { name: "갈릴리", fill: "#2dd4bf", stroke: "#5eead4", coords: [[33.14, 35.08], [33.12, 35.62], [32.56, 35.56], [32.60, 35.06]] },
        { name: "사마리아", fill: "#fbbf24", stroke: "#fde047", coords: [[32.55, 34.92], [32.48, 35.54], [32.02, 35.50], [32.05, 34.86]] },
        { name: "유대", fill: "#60a5fa", stroke: "#93c5fd", coords: [[32.03, 34.72], [32.00, 35.52], [31.18, 35.40], [31.22, 34.58]] },
        { name: "데가볼리", fill: "#c084fc", stroke: "#d8b4fe", coords: [[32.92, 35.62], [32.90, 36.22], [32.22, 36.12], [32.25, 35.58]] },
        { name: "베뢰아", fill: "#fb923c", stroke: "#fdba74", coords: [[32.24, 35.56], [32.22, 35.98], [31.52, 35.90], [31.54, 35.54]] }
      ],
      routes: [
        {
          id: "jesus1", label: "① 탄생·세례", color: "#f59e0b", dash: "7, 5",
          name: "예수님 동선 ① 탄생 · 애굽 피난 · 세례 · 첫 표적",
          summary: "베들레헴 탄생 후 애굽 피난과 나사렛 성장을 거쳐, 요단강에서 세례를 받으시고 갈릴리 가나에서 첫 표적을 행하신 여정입니다.",
          coords: [[31.70, 35.20], [30.13, 31.31], [32.70, 35.30], [31.84, 35.55], [32.75, 35.34]]
        },
        {
          id: "jesus2", label: "② 갈릴리 사역", color: "#2dd4bf", dash: "7, 5",
          name: "예수님 동선 ② 갈릴리 공생애 · 가이사랴 빌립보",
          summary: "가버나움을 본부로 갈릴리 호수 전역에서 산상수훈·오병이어를 행하시고, 최북단 가이사랴 빌립보에서 베드로의 신앙고백을 받으신 여정입니다.",
          coords: [[32.70, 35.30], [32.88, 35.57], [32.87, 35.55], [32.91, 35.63], [33.25, 35.69]]
        },
        {
          id: "jesus3", label: "③ 유대·사마리아", color: "#a78bfa", dash: "6, 5",
          name: "예수님 동선 ③ 사마리아 · 예루살렘 · 베다니 · 여리고",
          summary: "사마리아 수가성을 지나 예루살렘과 베다니(나사로 부활), 여리고(삭개오)를 거쳐 십자가의 길로 올라가신 여정입니다.",
          coords: [[32.21, 35.28], [31.78, 35.23], [31.77, 35.26], [31.87, 35.44]]
        },
        {
          id: "jesus4", label: "④ 고난·부활·승천", color: "#fb7185", dash: "4, 5",
          name: "예수님 동선 ④ 예루살렘 입성 · 십자가 · 부활 · 승천",
          summary: "베다니에서 예루살렘에 입성해 십자가와 부활을 이루시고, 엠마오와 갈릴리 호수에서 제자들을 회복시키신 뒤 감람산에서 승천하신 여정입니다.",
          coords: [[31.77, 35.26], [31.78, 35.23], [31.84, 35.00], [32.87, 35.55], [31.78, 35.25]]
        }
      ],
      places: []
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
      places: []
    }
  ]
};

// -----------------------------------------------------------------------------
// 2. 장 단위 R2 지도 조회 · 캐시 · 관리자 재분석 연동 (ai-cache/map/{권}-{장}-0.json)
// -----------------------------------------------------------------------------
function hasSavedMapPlaces(data) {
  return Boolean(data && Array.isArray(data.places) && data.places.length > 0);
}

function getSavedChapterMap(b = state.bookId, c = state.chapter) {
  if (typeof getSaved !== "function") return null;
  return getSaved("map", { verse: 0 }, b, c);
}

function makeChapterMapFallbackPrompt(b, c) {
  const bObj = getBook(b);
  const isNt = Number(b) >= 40;
  const testLabel = isNt ? "신약" : "구약";
  const ref = `${bObj.name} ${c}장`;
  const list = chapterCache[`${b}-${c}`] || (state.bookId === Number(b) && state.chapter === Number(c) ? state.verses : []);
  let chText = list.map((x) => `${x.verse}절: ${x.korean}`).join("\n");
  if (chText.length > 11000) chText = chText.slice(0, 11000) + "\n...(이하 생략)";
  const geoHint = isNt
    ? "갈릴리·사마리아·유대·수리아·소아시아·마게도냐·아가야·로마 지역을 정확히 구분하세요."
    : "요단강 동편(길르앗·암몬·모압·바산)과 서편(에브라임·유다·갈릴리)을 정확히 구분하세요.";

  return `당신은 일반 성도가 ${testLabel} 성경의 지명·동선·역사적 배경을 지도와 함께 쉽게 이해하도록 돕는 성경 지리 교사입니다.

대상 본문: ${ref}
[현재 장 전체 본문 (개역한글 · 유일한 사실 기준)]
${chText}

[필수 원칙]
1. 존댓말(하십시오체: ~합니다, ~입니다)로 통일하고, 주체 높임('께서', '-시-', '-셨-')은 오직 하나님·예수님·성령님께만 사용하세요.
2. 인물·지명은 개역한글(KRV) 표준 명칭만 쓰고, [현재 장 전체 본문]의 사실에만 근거해 작성하세요.

[출력 필드 규칙]
- overview: 이 장의 지리적 무대와 사건 흐름을 존댓말 2~3문장으로 요약하세요.
- hasDirectPlaces: 본문에 구체적인 지명·지역이 직접 등장하면 true, 시가·지혜서·서신서 등 직접 지명이 없으면 false로 적으세요.
- places: 이 장과 직접 관련된 핵심 성경 지명 1~5곳을 사건·이동 순서대로 선별하세요. 직접 지명이 없는 장은 기록지·수신지 또는 역사적 무대 1~2곳을 안내하고 본문에 직접 지명이 없음을 밝혀 주세요.
- lat, lng: 성경 지리학의 정확한 위도·경도 숫자 (${geoHint})

순수 JSON으로만 응답하세요:
{
  "overview": "<이 장의 지리적 무대와 배경 요약 2~3문장>",
  "hasDirectPlaces": true,
  "places": [
    {
      "name": "<개역한글 지명>",
      "modernLocation": "<오늘날 위치>",
      "lat": 31.7767,
      "lng": 35.2345,
      "event": "<이곳에서 일어난 핵심 사건 1문장>",
      "historicalBackground": "<당시의 역사적·지리적 배경 2~3문장>"
    }
  ]
}`;
}

function requestChapterMap(b, c, force = false) {
  const bn = Number(b), cn = Number(c);
  const k = `${bn}-${cn}-0`;
  const allowForce = Boolean(force && isAdmin);

  if (!allowForce && inFlight.map.has(k)) return inFlight.map.get(k);

  const p = (async () => {
    // 1) 일반 조회: R2 장 단위 공유 캐시(ai-cache/map/{권}-{장}-0.json) 0.1초 즉시 조회
    if (!allowForce && navigator.onLine && typeof fetchSharedAi === "function") {
      const shared = await fetchSharedAi("map", bn, cn, 0);
      if (shared && !(typeof isCorruptedAiResponse === "function" && isCorruptedAiResponse("map", shared))) {
        if (typeof saveLocalAi === "function") saveLocalAi("map", bn, cn, 0, shared);
        if (typeof syncedSharedKeys !== "undefined") syncedSharedKeys.add(`map:${k}`);
        return shared;
      }
    }

    // 2) 관리자 강제 재분석 또는 R2 미존재 비상 시에만 AI 생성 후 R2 저장
    if (!navigator.onLine || typeof callAi !== "function") return null;
    const res = await callAi(makeChapterMapFallbackPrompt(bn, cn));
    if (!res || (typeof isCorruptedAiResponse === "function" && isCorruptedAiResponse("map", res))) {
      throw new Error("지도 데이터를 올바르게 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
    let finalData = res;
    if (typeof saveSharedAi === "function") {
      try {
        const savedRes = await saveSharedAi("map", bn, cn, 0, res, allowForce);
        if (savedRes?.data && !(typeof isCorruptedAiResponse === "function" && isCorruptedAiResponse("map", savedRes.data))) {
          finalData = savedRes.data;
        }
      } catch (e) {
        console.warn("R2 chapter map save skipped:", e?.message || e);
      }
    }
    if (typeof saveLocalAi === "function") saveLocalAi("map", bn, cn, 0, finalData);
    if (typeof syncedSharedKeys !== "undefined") syncedSharedKeys.add(`map:${k}`);
    return finalData;
  })().finally(() => {
    if (inFlight.map.get(k) === p) inFlight.map.delete(k);
    if ($("mapModal")?.classList.contains("open") && state.bookId === bn && state.chapter === cn && mapViewMode === "passage") {
      renderMapModal({ preserveView: false });
    }
  });

  inFlight.map.set(k, p);
  return p;
}

function syncSharedChapterMapInBg(b, c) {
  const bn = Number(b), cn = Number(c);
  if (!navigator.onLine || typeof fetchSharedAi !== "function") return;
  const sk = `map:${bn}-${cn}-0`;
  if (typeof syncedSharedKeys !== "undefined" && syncedSharedKeys.has(sk)) return;
  if (typeof syncedSharedKeys !== "undefined") syncedSharedKeys.add(sk);

  fetchSharedAi("map", bn, cn, 0).then((remote) => {
    if (!remote || (typeof isCorruptedAiResponse === "function" && isCorruptedAiResponse("map", remote))) return;
    const local = getSavedChapterMap(bn, cn);
    const changed = !local || (remote._updatedAt && remote._updatedAt !== local._updatedAt);
    if (changed) {
      if (typeof saveLocalAi === "function") saveLocalAi("map", bn, cn, 0, remote);
      if ($("mapModal")?.classList.contains("open") && state.bookId === bn && state.chapter === cn && mapViewMode === "passage") {
        renderMapModal({ preserveView: false });
      }
    }
  }).catch(() => {});
}

// -----------------------------------------------------------------------------
// 3. 유틸 (성경 권·장 → 시대 및 바울 차수 자동 매칭, 거리 계산, 스타일 주입)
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

function resolveJesusFilterByChapter(bookId, chapter) {
  const b = Number(bookId), c = Number(chapter) || 1;
  if (b === 40) return c <= 4 ? "jesus1" : c <= 18 ? "jesus2" : c <= 20 ? "jesus3" : "jesus4";
  if (b === 41) return c <= 1 ? "jesus1" : c <= 9 ? "jesus2" : c <= 10 ? "jesus3" : "jesus4";
  if (b === 42) return c <= 4 ? "jesus1" : c <= 9 ? "jesus2" : c <= 19 ? "jesus3" : "jesus4";
  if (b === 43) return c <= 2 ? "jesus1" : c === 6 ? "jesus2" : c <= 11 ? "jesus3" : "jesus4";
  return "jesus1";
}

function getAllJesusPlacesMerged() {
  const seen = new Set();
  const merged = [];
  ["jesus1", "jesus2", "jesus3", "jesus4"].forEach((rk) => {
    (JESUS_ROUTE_PLACES[rk] || []).forEach((pl) => {
      const key = `${pl.lat.toFixed(2)},${pl.lng.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(pl);
      }
    });
  });
  return merged;
}

function resolvePaulFilterByChapter(bookId, chapter) {
  const b = Number(bookId), c = Number(chapter) || 1;
  if (b === 44) {
    if (c <= 14) return "paul1";
    if (c <= 18) return "paul2";
    if (c <= 21) return "paul3";
    return "paul4";
  }
  if (b === 48) return "paul1";
  if (b === 52 || b === 53) return "paul2";
  if (b === 45 || b === 46 || b === 47) return "paul3";
  if (b === 49 || b === 50 || b === 51 || b === 57) return "paul4";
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

function injectMapUpgradeStyles() {
  if (mapStyleInjected) return;
  mapStyleInjected = true;
  const st = document.createElement("style");
  st.id = "davarMapUpgradeStyles";
  st.textContent = `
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

    /* 2줄째: 8대 시대 가로 슬라이딩 바 */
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

    #bibleMapCanvas.map-modern-mode .leaflet-tile-pane {
      filter: none !important;
    }

    /* 안내 팝업 잘림 방지 (컴팩트 폭 + 내부 스크롤 + 닫기 버튼 간격 확보) */
    #bibleMapCanvas .leaflet-popup-content-wrapper {
      max-width: 228px;
      border-radius: 12px;
      padding: 0;
    }
    #bibleMapCanvas .leaflet-popup-content {
      margin: 10px 12px;
      max-height: 155px;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      line-height: 1.48;
      word-break: keep-all;
    }
    #bibleMapCanvas .leaflet-popup-close-button {
      top: 5px;
      right: 6px;
      color: #94a3b8;
      font-size: 16px;
      width: 22px;
      height: 22px;
      line-height: 22px;
    }
    .map-popup-box {
      font-family: 'Noto Sans KR', sans-serif;
      min-width: 145px;
      max-width: 204px;
    }
    .map-popup-title {
      font-weight: 700;
      color: #e2b07a;
      font-size: 0.86rem;
      line-height: 1.3;
      padding-right: 18px;
      margin-bottom: 3px;
    }
    .map-popup-acc {
      font-size: 0.66rem;
      color: #94a3b8;
      margin-bottom: 2px;
    }
    .map-popup-mod {
      font-size: 0.72rem;
      color: #2dd4bf;
      margin-bottom: 4px;
    }
    .map-popup-ev {
      font-size: 0.75rem;
      color: #e2e8f0;
      line-height: 1.46;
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
      font-size: 0.7rem;
      font-weight: 700;
      cursor: pointer;
    }
    .map-popup-jump:hover { background: rgba(96, 165, 250, 0.35); color: #fff; }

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
    .map-era-hint-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-top: 8px;
      padding-top: 7px;
      border-top: 1px dashed rgba(255, 255, 255, 0.12);
      font-size: 0.73rem;
      color: var(--sub);
    }

    /* 지도 전체화면 버튼 (지도 우측 상단) & 전체화면 레이아웃 (iOS/안드로이드/PC 완벽 호환) */
    .map-fs-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: rgba(18, 24, 33, 0.88);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #f8fafc;
      border: 1px solid rgba(226, 176, 122, 0.48);
      border-radius: 9px;
      padding: 6px 10px;
      font-family: 'Noto Sans KR', sans-serif;
      font-size: 0.74rem;
      font-weight: 700;
      line-height: 1.1;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      user-select: none;
      -webkit-user-select: none;
    }
    .map-fs-btn:hover {
      background: rgba(30, 41, 59, 0.96);
      border-color: #2dd4bf;
      color: #2dd4bf;
    }
    .map-fs-btn.is-fs {
      background: rgba(239, 68, 68, 0.9);
      border-color: rgba(254, 202, 202, 0.75);
      color: #fff;
      padding: 7px 12px;
      font-size: 0.78rem;
    }
    .map-fs-btn.is-fs:hover {
      background: rgba(220, 38, 38, 0.96);
      color: #fff;
    }
    #mapModal.map-fullscreen {
      padding: 0 !important;
      z-index: 360;
    }
    #mapModal.map-fullscreen .map-modal-card {
      width: 100vw;
      max-width: 100vw;
      height: 100vh;
      height: 100dvh;
      max-height: 100vh;
      max-height: 100dvh;
      border-radius: 0;
      border: none;
    }
    #mapModal.map-fullscreen .modal-head {
      display: none !important;
    }
    #mapModal.map-fullscreen .modal-body {
      padding: 0 !important;
      gap: 0 !important;
      height: 100%;
      overflow: hidden !important;
    }
    #mapModal.map-fullscreen .modal-body > :not(#bibleMapCanvas) {
      display: none !important;
    }
    #mapModal.map-fullscreen #bibleMapCanvas {
      flex: 1 1 auto;
      width: 100% !important;
      height: 100% !important;
      min-height: 0 !important;
      border-radius: 0 !important;
      border: none !important;
    }
    #mapModal.map-fullscreen .leaflet-top {
      top: env(safe-area-inset-top, 0px);
    }
    #mapModal.map-fullscreen .leaflet-bottom {
      bottom: env(safe-area-inset-bottom, 0px);
    }
    #mapModal.map-fullscreen .leaflet-popup-content-wrapper {
      max-width: 280px;
    }
    #mapModal.map-fullscreen .leaflet-popup-content {
      max-height: 220px;
    }
  `;
  document.head.appendChild(st);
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
  if (!mapLegendCtrl || !mapLegendCtrl._container) return;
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
  mapLegendCtrl._container.innerHTML = parts.join("");
}

function setMapFullscreen(on) {
  mapFullscreen = Boolean(on);
  const modal = $("mapModal");
  if (modal) modal.classList.toggle("map-fullscreen", mapFullscreen);

  if (mapFsCtrlBtn) {
    mapFsCtrlBtn.classList.toggle("is-fs", mapFullscreen);
    mapFsCtrlBtn.innerHTML = mapFullscreen
      ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg><span>축소</span>`
      : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg><span>전체화면</span>`;
    mapFsCtrlBtn.title = mapFullscreen ? "지도 축소하기 (ESC)" : "지도 전체화면으로 보기";
    mapFsCtrlBtn.setAttribute("aria-label", mapFsCtrlBtn.title);
  }

  if (bibleMap) {
    const refresh = () => { if (bibleMap) bibleMap.invalidateSize(true); };
    refresh();
    setTimeout(refresh, 90);
    setTimeout(refresh, 260);
  }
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
    bibleMap = L.map(canvas, {
      zoomControl: true,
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
        .bindTooltip(escapeHtml(label), { permanent: true, direction: "center", className: "bible-water-label" })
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
      }).bindTooltip(escapeHtml(label), {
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

    mapLegendCtrl = L.control({ position: "bottomright" });
    mapLegendCtrl.onAdd = () => L.DomUtil.create("div", "bible-map-legend");
    mapLegendCtrl.addTo(bibleMap);

    const fsCtrl = L.control({ position: "topright" });
    fsCtrl.onAdd = () => {
      const btn = L.DomUtil.create("button", "map-fs-btn");
      btn.type = "button";
      L.DomEvent.disableClickPropagation(btn);
      L.DomEvent.disableScrollPropagation(btn);
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        setMapFullscreen(!mapFullscreen);
      });
      mapFsCtrlBtn = btn;
      setMapFullscreen(false);
      return btn;
    };
    fsCtrl.addTo(bibleMap);

    applyBasemap(mapBaseMode);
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
  if (tooltipText) poly.bindTooltip(escapeHtml(tooltipText), { sticky: true });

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
      polygon.bindTooltip(escapeHtml(t.name), { sticky: true });

      const center = getPolygonCenter(t.coords);
      L.marker(center, { interactive: false, opacity: 0 })
        .bindTooltip(escapeHtml(t.name), {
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
        .bindTooltip(escapeHtml(tr.name), {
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
      if ((period.hasPaulFilters || period.hasJesusFilters) && paulFilter && paulFilter !== "all") {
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
        html: `<div class="map-step-icon" style="background:${markerColor};">${idx + 1}</div>`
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
      ? `<div class="map-popup-acc">${escapeHtml(p.accuracy)}</div>`
      : "";
    const modTag = p.modernLocation
      ? `<div class="map-popup-mod">${escapeHtml(p.modernLocation)}</div>`
      : "";
    const jumpBtns = Array.isArray(p.verses) && p.verses.length
      ? `<div>${p.verses.map((vs) =>
          `<button type="button" class="map-popup-jump map-jump-verse" data-jb="${vs.b}" data-jc="${vs.c}" data-jv="${vs.v || 1}">📖 ${escapeHtml(vs.label)} 보기</button>`
        ).join("")}</div>`
      : "";

    marker.bindPopup(
      `
      <div class="map-popup-box">
        <div class="map-popup-title">${sequential ? `${idx + 1}. ` : ""}${escapeHtml(p.name)}</div>
        ${accTag}
        ${modTag}
        <div class="map-popup-ev">${escapeHtml(p.event || "")}</div>
        ${jumpBtns}
      </div>
      `,
      {
        maxWidth: 224,
        minWidth: 150,
        autoPan: true,
        autoPanPaddingTopLeft: L.point(48, 14),
        autoPanPaddingBottomRight: L.point(14, 36)
      }
    );
    marker.bindTooltip(escapeHtml(p.name), {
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
    const fit = () => {
      if (!bibleMap) return;
      bibleMap.invalidateSize(true);
      if (bounds.length === 1) {
        bibleMap.setView(bounds[0], 8);
        valid[0]._marker.openPopup();
      } else {
        bibleMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 9 });
      }
    };
    fit();
    clearTimeout(mapFitTimer);
    mapFitTimer = setTimeout(fit, 280);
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

  // 상단 신약 탭 라벨을 예수님 우선으로 표시
  if ($("btnMapNtAtlas")) {
    $("btnMapNtAtlas").textContent = "신약·예수님·바울";
  }

  // 3) 예수님 동선 · 바울 전도여행 차수 분리 바 (예수님이 항상 바울보다 먼저 표시)
  let subBar = $("mapSubRouteBar");
  if (!subBar) {
    subBar = document.createElement("div");
    subBar.id = "mapSubRouteBar";
    subBar.className = "map-subroute-bar";
    ctrlBar.insertAdjacentElement("afterend", subBar);
  }
  let jesusStepBar = $("mapJesusStepBar");
  if (!jesusStepBar) {
    jesusStepBar = document.createElement("div");
    jesusStepBar.id = "mapJesusStepBar";
    jesusStepBar.className = "map-subroute-bar";
    subBar.insertAdjacentElement("afterend", jesusStepBar);
  }

  const paulPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "acts_paul");
  const gospelPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "gospels");
  const showPaulSub = (mapViewMode === "theme:acts_paul" || mapViewMode === "nt_atlas") && paulPeriod;
  const showJesusSub = mapViewMode === "theme:gospels" && gospelPeriod;
  const showJesusStepUnderNt = mapViewMode === "nt_atlas" && activePaulFilter === "gospels" && gospelPeriod;

  subBar.classList.toggle("show", Boolean(showPaulSub || showJesusSub));
  if (showPaulSub) {
    const chips = [];
    if (mapViewMode === "nt_atlas") {
      chips.push(
        `<button type="button" class="map-sub-chip${activePaulFilter === "gospels" ? " active" : ""}" data-paul-route="gospels"><i class="map-sub-dot" style="background:#60a5fa;"></i>예수님 동선</button>`
      );
    }
    paulPeriod.routes.forEach((r) => {
      chips.push(
        `<button type="button" class="map-sub-chip${activePaulFilter === r.id ? " active" : ""}" data-paul-route="${escapeHtml(r.id)}"><i class="map-sub-dot" style="background:${r.color};"></i>${escapeHtml(r.label)}</button>`
      );
    });
    chips.push(
      `<button type="button" class="map-sub-chip${activePaulFilter === "all" ? " active" : ""}" data-paul-route="all">전체 비교</button>`
    );
    subBar.innerHTML = chips.join("");
  } else if (showJesusSub) {
    const chips = gospelPeriod.routes.map((r) =>
      `<button type="button" class="map-sub-chip${activeJesusFilter === r.id ? " active" : ""}" data-jesus-route="${escapeHtml(r.id)}"><i class="map-sub-dot" style="background:${r.color};"></i>${escapeHtml(r.label)}</button>`
    );
    chips.push(
      `<button type="button" class="map-sub-chip${activeJesusFilter === "all" ? " active" : ""}" data-jesus-route="all">전체 동선</button>`
    );
    subBar.innerHTML = chips.join("");
  } else {
    subBar.innerHTML = "";
  }

  jesusStepBar.classList.toggle("show", Boolean(showJesusStepUnderNt));
  if (showJesusStepUnderNt) {
    const jChips = gospelPeriod.routes.map((r) =>
      `<button type="button" class="map-sub-chip${activeJesusFilter === r.id ? " active" : ""}" data-jesus-route="${escapeHtml(r.id)}"><i class="map-sub-dot" style="background:${r.color};"></i>${escapeHtml(r.label)}</button>`
    );
    jChips.push(
      `<button type="button" class="map-sub-chip${activeJesusFilter === "all" ? " active" : ""}" data-jesus-route="all">전체 동선</button>`
    );
    jesusStepBar.innerHTML = jChips.join("");
  } else {
    jesusStepBar.innerHTML = "";
  }
}

// -----------------------------------------------------------------------------
// 7. 메인 모달 렌더링 & 이벤트 (preserveView 옵션으로 현재 지도 크기·위치 유지)
// -----------------------------------------------------------------------------
function renderJesusView(preserveView) {
  const gospelPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "gospels");
  const filter = activeJesusFilter || "jesus1";
  if (filter !== "all" && JESUS_ROUTE_PLACES[filter]) {
    const routeObj = gospelPeriod.routes.find((r) => r.id === filter);
    const places = JESUS_ROUTE_PLACES[filter];
    const color = routeObj?.color || "#60a5fa";
    $("mapModalTitle").textContent = `예수님 동선 · ${routeObj?.label || ""}`;
    $("mapOverviewBox").innerHTML = `
      <div class="map-overview">
        <h4>${escapeHtml(routeObj?.name || gospelPeriod.title)}</h4>
        ${escapeHtml(routeObj?.summary || gospelPeriod.summary)}
      </div>`;
    renderOverlaysForPeriod(gospelPeriod, null, filter);
    renderPlaceCards(places, { sequential: true, color });
    plotPlacesOnMap(places, color, true, preserveView);
    return;
  }

  $("mapModalTitle").textContent = "예수님 생애 · 공생애 전체 동선";
  $("mapOverviewBox").innerHTML = `
    <div class="map-overview">
      <h4>예수님 전체 사역 동선 비교</h4>
      위 단계 버튼(<strong>① 탄생·세례 · ② 갈릴리 사역 · ③ 유대·사마리아 · ④ 고난·부활·승천</strong>)을 누르면 해당 시기 동선만 순서 번호와 화살표로 보실 수 있습니다.
    </div>`;
  const allPlaces = getAllJesusPlacesMerged();
  renderOverlaysForPeriod(gospelPeriod, null, "all");
  renderPlaceCards(allPlaces, { sequential: false, color: "#60a5fa" });
  plotPlacesOnMap(allPlaces, "#60a5fa", false, preserveView);
}

function renderPaulOrNtView(preserveView) {
  const paulPeriod = HISTORICAL_ATLAS.periods.find((p) => p.id === "acts_paul");
  const filter = activePaulFilter || (mapViewMode === "nt_atlas" ? "gospels" : "paul1");

  if (filter === "gospels") {
    renderJesusView(preserveView);
    return;
  }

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

  $("mapModalTitle").textContent = "신약 · 바울 전도여행 전체 비교";
  $("mapOverviewBox").innerHTML = `
    <div class="map-overview">
      <h4>사도 바울 1~3차 전도여행 · 로마 압송 전체 비교</h4>
      위 차수 버튼(<strong>예수님 동선 · 1차 · 2차 · 3차 · 로마 압송</strong>)을 누르면 해당 여정만 순서 번호와 화살표로 깔끔하게 분리해 보실 수 있습니다.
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
  const b = getBook();
  ensureMapToolbars();

  $("btnMapPassage").classList.toggle("active", mapViewMode === "passage");
  $("btnMapAtlas").classList.toggle("active", mapViewMode === "atlas");
  $("btnMapNtAtlas")?.classList.toggle("active", mapViewMode === "nt_atlas");
  $("btnReMap").style.visibility = mapViewMode === "passage" ? "visible" : "hidden";

  if (mapViewMode === "nt_atlas" || mapViewMode === "theme:acts_paul") {
    if (mapViewMode === "theme:acts_paul" && activePaulFilter === "gospels") {
      activePaulFilter = "paul1";
      ensureMapToolbars();
    }
    renderPaulOrNtView(preserveView);
    return;
  }

  if (mapViewMode === "theme:gospels") {
    renderJesusView(preserveView);
    return;
  }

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

  // 장 단위 본문 지도 (ai-cache/map/{권}-{장}-0.json)
  const curPeriod = resolvePeriodByChapter(state.bookId, state.chapter);
  $("mapModalTitle").textContent = `${b.name} ${state.chapter}장 성경 지도 · 역사`;
  const k = `${state.bookId}-${state.chapter}-0`;
  const loading = inFlight.map.has(k);
  $("btnReMap").disabled = loading;
  $("btnReMap").textContent = loading ? "분석 중..." : "다시 분석";

  const data = getSavedChapterMap(state.bookId, state.chapter);
  if (data) {
    const overviewTxt = typeof fixVerseParticles === "function" ? fixVerseParticles(data.overview) : data.overview;
    const indirectNotice = data.hasDirectPlaces === false && curPeriod
      ? `<div class="map-era-hint-row">
           <span>이 장에는 직접 지명이 없어 배경 무대를 안내합니다.</span>
           <button type="button" class="badge" data-theme-id="${escapeHtml(curPeriod.id)}" style="cursor:pointer;margin:0;">★ ${escapeHtml(curPeriod.shortTitle)} 지도 보기</button>
         </div>`
      : "";
    $("mapOverviewBox").innerHTML = data.overview ? `
      <div class="map-overview">
        <h4>${escapeHtml(b.name)} ${state.chapter}장 지리·역사 요약${curPeriod ? ` · ${escapeHtml(curPeriod.shortTitle)}` : ""}</h4>
        ${escapeHtml(overviewTxt)}
        ${indirectNotice}
      </div>` : "";
    const places = Array.isArray(data.places) ? data.places : [];
    const seq = places.length >= 2 && data.hasDirectPlaces !== false;
    renderOverlaysForPeriod(curPeriod, seq ? places : null, null);
    renderPlaceCards(places, { sequential: seq, color: "#2dd4bf" });
    plotPlacesOnMap(places, "#f59e0b", seq, preserveView);
  } else if (loading) {
    $("mapOverviewBox").innerHTML = `<div class="empty-box"><span class="spin"></span>${escapeHtml(b.name)} ${state.chapter}장의 지명과 동선, 역사적 배경을 불러오고 있습니다...</div>`;
    $("mapPlaceList").innerHTML = "";
    renderOverlaysForPeriod(curPeriod, null, null);
  } else {
    $("mapOverviewBox").innerHTML = isAdmin
      ? `<div class="empty-box">상단의 <strong>다시 분석</strong> 버튼을 눌러 현재 장의 지리·역사 배경을 확인해 보세요.</div>`
      : `<div class="empty-box">현재 장의 지리·역사 배경을 아직 불러오지 않았습니다.<br/><button class="btn-primary btn-blue" id="btnLoadMapOnce" style="margin-top:10px;">지리·역사 불러오기</button></div>`;
    $("mapPlaceList").innerHTML = "";
    $("btnLoadMapOnce")?.addEventListener("click", async () => {
      try {
        const p = requestChapterMap(state.bookId, state.chapter, false);
        renderMapModal();
        await p;
      } catch (err) { alert(err.message); }
    });
    renderOverlaysForPeriod(curPeriod, null, null);
  }
}

let leafletLoadPromise = null;
function loadLeafletAssets() {
  if (typeof L !== "undefined") return Promise.resolve();
  if (leafletLoadPromise) return leafletLoadPromise;
  leafletLoadPromise = new Promise((resolve) => {
    if (!document.getElementById("leafletCssLink")) {
      const link = document.createElement("link");
      link.id = "leafletCssLink";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.crossOrigin = "";
      document.head.appendChild(link);
    }
    const sc = document.createElement("script");
    sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    sc.crossOrigin = "";
    sc.onload = () => resolve();
    sc.onerror = () => { leafletLoadPromise = null; resolve(); };
    document.head.appendChild(sc);
  });
  return leafletLoadPromise;
}

async function openMapModal() {
  $("mapModal").classList.add("open");
  await loadLeafletAssets();

  const reqB = state.bookId;
  const reqC = state.chapter;
  const saved = getSavedChapterMap(reqB, reqC);
  const matchedPeriod = resolvePeriodByChapter(reqB, reqC);

  activeJesusFilter = matchedPeriod && matchedPeriod.id === "gospels"
    ? resolveJesusFilterByChapter(reqB, reqC)
    : "jesus1";
  activePaulFilter = matchedPeriod && matchedPeriod.id === "acts_paul"
    ? resolvePaulFilterByChapter(reqB, reqC)
    : "gospels";
  mapLayers.tribes = Boolean(matchedPeriod?.autoTribes);

  const scrollBarsIntoView = () => {
    setTimeout(() => {
      const activeEra = document.querySelector("#mapThemeBar .map-era-btn.active");
      activeEra?.scrollIntoView?.({ behavior: "smooth", inline: "center", block: "nearest" });
      const activeSub = document.querySelector("#mapSubRouteBar .map-sub-chip.active");
      activeSub?.scrollIntoView?.({ behavior: "smooth", inline: "center", block: "nearest" });
      const activeJSub = document.querySelector("#mapJesusStepBar .map-sub-chip.active");
      activeJSub?.scrollIntoView?.({ behavior: "smooth", inline: "center", block: "nearest" });
    }, 80);
  };

  // 1) 로컬 캐시에 현재 장 지도가 이미 있는 경우 즉시 표시
  if (saved) {
    syncSharedChapterMapInBg(reqB, reqC);
    if (saved.hasDirectPlaces !== false && hasSavedMapPlaces(saved)) {
      mapViewMode = "passage";
    } else if (matchedPeriod) {
      mapViewMode = `theme:${matchedPeriod.id}`;
    } else {
      mapViewMode = "passage";
    }
    renderMapModal({ preserveView: false });
    scrollBarsIntoView();
    return;
  }

  // 2) 오프라인이면 내장 시대 지도로 즉시 표시
  if (!navigator.onLine) {
    mapViewMode = matchedPeriod ? `theme:${matchedPeriod.id}` : "atlas";
    renderMapModal({ preserveView: false });
    scrollBarsIntoView();
    return;
  }

  // 3) 온라인 최초 조회: R2 장 단위 캐시(ai-cache/map/{권}-{장}-0.json) 0.1초 자동 조회
  mapViewMode = "passage";
  const reqPromise = requestChapterMap(reqB, reqC, false);
  renderMapModal({ preserveView: false });
  scrollBarsIntoView();

  try {
    const remote = await reqPromise;
    const stillSame =
      $("mapModal")?.classList.contains("open") &&
      mapViewMode === "passage" &&
      state.bookId === reqB &&
      state.chapter === reqC;
    if (!stillSame) return;

    // 직접 지명이 없는 장(시편·잠언 등)이거나 데이터 없음 시 해당 시대 지도로 자동 연결
    if ((!remote || remote.hasDirectPlaces === false || !hasSavedMapPlaces(remote)) && matchedPeriod) {
      mapViewMode = `theme:${matchedPeriod.id}`;
      renderMapModal({ preserveView: false });
      scrollBarsIntoView();
    }
  } catch {
    const stillSame =
      $("mapModal")?.classList.contains("open") &&
      mapViewMode === "passage" &&
      state.bookId === reqB &&
      state.chapter === reqC;
    if (stillSame && matchedPeriod) {
      mapViewMode = `theme:${matchedPeriod.id}`;
      renderMapModal({ preserveView: false });
      scrollBarsIntoView();
    }
  }
}

function closeMapModal() {
  if (mapFullscreen) setMapFullscreen(false);
  $("mapModal").classList.remove("open");
}

function initMapEvents() {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mapFullscreen && $("mapModal")?.classList.contains("open")) {
      setMapFullscreen(false);
    }
  });
  $("btnOpenMap").addEventListener("click", openMapModal);
  $("btnCloseMap").addEventListener("click", closeMapModal);
  $("mapModal").addEventListener("click", (e) => { if (e.target === $("mapModal")) closeMapModal(); });

  $("btnMapPassage").addEventListener("click", () => {
    mapViewMode = "passage";
    if (!getSavedChapterMap(state.bookId, state.chapter) && navigator.onLine) {
      requestChapterMap(state.bookId, state.chapter, false).catch(() => {});
    }
    renderMapModal({ preserveView: false });
  });
  $("btnMapAtlas").addEventListener("click", () => { mapViewMode = "atlas"; renderMapModal({ preserveView: false }); });
  $("btnMapNtAtlas")?.addEventListener("click", () => {
    mapViewMode = "nt_atlas";
    if (!activePaulFilter || activePaulFilter === "all") activePaulFilter = "gospels";
    renderMapModal({ preserveView: false });
  });

  $("mapModal").addEventListener("click", (e) => {
    const themeBtn = e.target.closest("[data-theme-id]");
    if (themeBtn) {
      const pid = themeBtn.dataset.themeId;
      const period = HISTORICAL_ATLAS.periods.find((p) => p.id === pid);
      mapViewMode = `theme:${pid}`;
      if (period && period.autoTribes) mapLayers.tribes = true;
      else if (pid !== "conquest") mapLayers.tribes = false;
      if (pid === "gospels") {
        activeJesusFilter = resolveJesusFilterByChapter(state.bookId, state.chapter);
      } else if (pid === "acts_paul") {
        activePaulFilter = resolvePaulFilterByChapter(state.bookId, state.chapter);
      }
      renderMapModal({ preserveView: false });
      return;
    }

    const layerBtn = e.target.closest("[data-map-layer]");
    if (layerBtn) {
      const key = layerBtn.dataset.mapLayer;
      if (key in mapLayers) {
        mapLayers[key] = !mapLayers[key];
        renderMapModal({ preserveView: true });
      }
      return;
    }

    const baseBtn = e.target.closest("[data-map-base]");
    if (baseBtn) {
      applyBasemap(baseBtn.dataset.mapBase);
      renderMapModal({ preserveView: true });
      return;
    }

    const paulBtn = e.target.closest("[data-paul-route]");
    if (paulBtn) {
      activePaulFilter = paulBtn.dataset.paulRoute || "all";
      renderMapModal({ preserveView: false });
      return;
    }

    const jesusBtn = e.target.closest("[data-jesus-route]");
    if (jesusBtn) {
      activeJesusFilter = jesusBtn.dataset.jesusRoute || "all";
      renderMapModal({ preserveView: false });
      return;
    }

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
    if (!isAdmin && getSavedChapterMap(state.bookId, state.chapter)) {
      alert("다시 분석 기능은 관리자만 사용할 수 있습니다.");
      return;
    }
    try {
      const p = requestChapterMap(state.bookId, state.chapter, isAdmin);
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
      bibleMap.setView([lat, lng], Math.max(bibleMap.getZoom(), 8), { animate: false });
      if (p._marker) p._marker.openPopup();
    }
  });
}
// -----------------------------------------------------------------------------
// 8. 주해 지명 링크 전용 포커스 (정확한 이름 매칭 · 팝업 중앙 정렬 · 장 외 지명 자동 표시)
// -----------------------------------------------------------------------------
function centerMapWithPopup(lat, lng, marker, minZoom = 8) {
  if (!bibleMap || isNaN(lat) || isNaN(lng)) return;
  clearTimeout(mapFitTimer);
  bibleMap.invalidateSize(true);
  const z = Math.max(bibleMap.getZoom(), minZoom);
  // 핀을 정중앙보다 살짝 아래(55px)에 두어 위로 뜨는 팝업이 지도 한가운데 오도록 보정
  const pt = bibleMap.project([lat, lng], z);
  const shifted = bibleMap.unproject([pt.x, pt.y - 55], z);
  bibleMap.setView(shifted, z, { animate: false });
  if (marker) {
    setTimeout(() => {
      if (bibleMap && marker) marker.openPopup();
    }, 40);
  }
}

function findPlaceByNameInList(list, placeName) {
  if (!Array.isArray(list) || !placeName) return -1;
  const clean = (s) => String(s || "").replace(/^[\d.\s·📍]+/, "").trim();
  const target = clean(placeName);
  // 1순위: 지명 완전 일치
  let idx = list.findIndex((p) => clean(p?.name) === target);
  if (idx >= 0) return idx;
  // 2순위: 괄호/부연 포함 지명 일치 (예: '갈릴리 가나', '갈릴리 호수')
  idx = list.findIndex((p) => clean(p?.name).includes(target));
  return idx;
}

function findPlaceInAllAtlases(placeName) {
  const pools = [
    ...Object.values(JESUS_ROUTE_PLACES || {}).flat(),
    ...Object.values(PAUL_ROUTE_PLACES || {}).flat(),
    ...(HISTORICAL_ATLAS?.periods || []).flatMap((p) => p.places || []),
    ...(typeof NT_ATLAS !== "undefined" && Array.isArray(NT_ATLAS) ? NT_ATLAS : []),
    ...(typeof OT_ATLAS !== "undefined" && Array.isArray(OT_ATLAS) ? OT_ATLAS : [])
  ];
  const idx = findPlaceByNameInList(pools, placeName);
  if (idx >= 0) return pools[idx];

  // 내장 아틀라스에도 없으면 좌표 사전(BIBLICAL_COORDS)에서 찾기
  const coords = resolvePlaceCoords({ name: placeName });
  if (coords) {
    return {
      name: placeName,
      lat: coords[0],
      lng: coords[1],
      modernLocation: "성경 주요 지명",
      event: `${placeName} 위치입니다. (현재 장 주요 동선 외 언급 지명)`
    };
  }
  return null;
}

window.focusBibleMapPlace = function (placeName) {
  if (!placeName) return false;
  const map = ensureLeafletMap();
  if (!map) return false;

  // 이전 임시 핀 정리
  if (mapTempFocusMarker && mapMarkersLayer) {
    mapMarkersLayer.removeLayer(mapTempFocusMarker);
    mapTempFocusMarker = null;
  }

  // 1) 현재 장 지명 목록에서 '제목(name)'으로만 정확히 찾기 (갈릴리 -> 유대 오매칭 방지)
  const idx = findPlaceByNameInList(currentMapPlaces, placeName);
  if (idx >= 0) {
    const p = currentMapPlaces[idx];
    const lat = Number(p._lat ?? p.lat);
    const lng = Number(p._lng ?? p.lng);
    highlightPlaceCard(idx);
    const modalBody = document.querySelector("#mapModal .modal-body");
    if (modalBody) modalBody.scrollTo({ top: 0, behavior: "smooth" });
    centerMapWithPopup(lat, lng, p._marker, 8);
    return true;
  }

  // 2) 현재 장에 없는 지명(나사렛, 가버나움 등)은 전체 성경 아틀라스/좌표 사전에서 찾아 바로 표시
  const fallback = findPlaceInAllAtlases(placeName);
  if (fallback) {
    const coords = resolvePlaceCoords(fallback);
    if (coords && mapMarkersLayer) {
      const [lat, lng] = coords;
      mapTempFocusMarker = L.circleMarker([lat, lng], {
        radius: 9,
        color: "#ffffff",
        weight: 2.5,
        fillColor: "#2dd4bf",
        fillOpacity: 1
      }).addTo(mapMarkersLayer);

      const modTag = fallback.modernLocation
        ? `<div class="map-popup-mod">${escapeHtml(fallback.modernLocation)}</div>`
        : "";
      mapTempFocusMarker.bindPopup(
        `
        <div class="map-popup-box">
          <div class="map-popup-title">📍 ${escapeHtml(fallback.name)}</div>
          ${modTag}
          <div class="map-popup-ev">${escapeHtml(fallback.event || "")}</div>
        </div>
        `,
        { maxWidth: 224, minWidth: 150, autoPan: true }
      );
      const modalBody = document.querySelector("#mapModal .modal-body");
      if (modalBody) modalBody.scrollTo({ top: 0, behavior: "smooth" });
      centerMapWithPopup(lat, lng, mapTempFocusMarker, 8);
      return true;
    }
  }
  return false;
};