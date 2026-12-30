import type { NationEvent } from "../domain/types";

type Ev = [
  id: string,
  episode: NationEvent["episode"],
  title: string,
  situation: string,
  domains: NationEvent["domains"],
  weight: NationEvent["weight"],
  context: NationEvent["context"],
  themes: NationEvent["themes"],
];

const event = ([id, episode, title, situation, domains, weight, context, themes]: Ev): NationEvent => ({
  id,
  episode,
  title,
  situation,
  domains,
  weight,
  context,
  themes,
});

const ALL_DOMAINS: NationEvent["domains"] = ["living", "educationCulture", "safetyEnvironment"];

/**
 * Phase 4 시나리오 팩(재난 이후 재건·새 기술이 온 마을·인구가 두 배로)의 사건 54개.
 * 기본 사건과 같은 규칙 엔진·같은 계수표를 쓰며, 사건 풀만 시나리오마다 다르다.
 */
export const SCENARIO_PACK_EVENTS: NationEvent[] = [
  // ── 재난 이후 재건 ─────────────────────────────────────────────
  event(["rb1-shelter", 1, "첫 시민회의 — 임시 거처를 어디에 둘까요?", "큰 바람이 지나간 뒤 많은 집이 수리를 기다려요. 시민들은 임시로 머물 곳을 정해야 해요. 어디에 어떤 순서로 마련할지 첫 시민회의에서 의논해요.", ["living", "safetyEnvironment"], { respect: 1.5, safety: 1, livelihood: 0.5 }, "routine", ["help", "rest", "future"]]),
  event(["rb1-kitchen", 1, "첫 시민회의 — 함께 쓰는 부엌", "전기가 들어오지 않는 집이 있어 마을 회관에 함께 쓰는 부엌을 차리려 해요. 식사와 이야기를 나눌 자리를 어떻게 운영할지 정해요. 시민들의 의견이 조금씩 달라요.", ["living", "educationCulture"], { livelihood: 1.5, culture: 1, respect: 1 }, "routine", ["help", "culture", "expression"]]),
  event(["rb1-store", 1, "첫 시민회의 — 마을 창고 규칙", "도움 물자를 모아 둔 창고를 누구나 쓸 수 있게 하려 해요. 기록을 어떻게 남기고 물건을 어떻게 나눌지 규칙이 필요해요. 시민들이 차분히 기준을 세워요.", ["living", "safetyEnvironment"], { safety: 1.5, respect: 1, learning: 0.5 }, "expert", ["help", "forget", "education"]]),

  event(["rb2-water", 2, "깨끗한 물을 먼저 어디에?", "수도관 몇 곳이 막혀 깨끗한 물이 부족해요. 마실 물과 씻을 물을 어떻게 나눌지 시민들이 고민해요. 빨리 결정하지 않으면 불편이 커질 수 있어요.", ["safetyEnvironment", "living"], { health: -3.5, safety: -2, livelihood: -1.5, respect: 0.5 }, "urgent", ["nature", "health", "help"]]),
  event(["rb2-roof", 2, "비 새는 지붕을 먼저 고쳐요", "비가 예보되어 지붕이 상한 집부터 손봐야 해요. 혼자 사는 집과 아이가 있는 집 모두 도움이 필요해요. 누구 집부터 고칠지 빠르게 정해야 해요.", ["living", "safetyEnvironment"], { safety: -3.5, livelihood: -2, health: -1.5, respect: 0.5 }, "urgent", ["help", "rest", "future"]]),
  event(["rb2-supply", 2, "도움 물자를 나누는 기준", "식료품과 담요가 넉넉하지 않아요. 필요한 사람에게 먼저 가도록 기준을 정해야 하는데, 기준에 따라 희생이 생길 수 있어요. 시민들의 의견이 갈려요.", ["living", "safetyEnvironment"], { livelihood: -2, respect: -1.5, safety: -1.5, health: 0.5 }, "minority", ["help", "forget", "privacy"]]),

  event(["rb3-neighbor", 3, "돌아온 이웃과 새 이웃", "수리 중인 집을 피해 다른 동네로 갔던 이웃들이 하나둘 돌아와요. 그사이 새로 온 사람들도 있어 서로 인사할 기회가 필요해요. 마을은 이웃을 어떻게 맞이할지 이야기해요.", ["living", "educationCulture"], { respect: 2, safety: 1, livelihood: 1 }, "routine", ["help", "expression", "culture"]]),
  event(["rb3-play", 3, "아이들의 놀이터를 다시", "무너진 미끄럼틀 옆 공터를 아이들이 다시 뛰어놀 곳으로 만들려 해요. 어른들도 쉴 수 있는 의자가 있으면 좋겠다는 의견이 나와요. 예산과 손길을 어떻게 모을지 정해요.", ["educationCulture", "living"], { culture: 1.5, learning: 1.5, safety: 1, respect: 1 }, "routine", ["rest", "education", "culture"]]),
  event(["rb3-lost", 3, "잃어버린 물건을 찾아요", "큰 바람 때문에 이웃들의 물건이 섞이고 기록도 흩어졌어요. 잃어버린 물건을 찾고, 남의 기록은 함부로 보지 않도록 도와야 해요. 마을은 어떤 절차를 만들까요?", ["living", "educationCulture"], { respect: 1.5, safety: 1, livelihood: 0.5 }, "expert", ["forget", "privacy", "help"]]),

  event(["rb4-school", 4, "다시 여는 작은 학교", "수리 공사가 끝나 작은 학교 문을 다시 열 준비를 해요. 배움터에 연결망을 놓고 책과 악기도 마련하려 해요. 어떤 준비에 예산을 쓸지 시민들이 의논해요.", ["educationCulture", "living"], { learning: 2.5, culture: 1.5, respect: 1 }, "routine", ["education", "connection", "culture"]]),
  event(["rb4-market", 4, "다시 열리는 장터", "오랜만에 마을 장터를 다시 열어요. 가게를 하는 시민과 농사를 짓는 시민 모두 손님을 기다려요. 장터에 필요한 예산과 준비를 어떻게 나눌지 정해요.", ["living", "educationCulture"], { livelihood: 2, culture: 1.5, respect: 1, safety: 0.5 }, "routine", ["culture", "help", "environment"]]),
  event(["rb4-music", 4, "회복을 위한 작은 음악회", "마을 사람들이 한자리에서 쉬어 갈 작은 음악회를 열려고 해요. 노래를 좋아하는 사람과 조용히 듣고 싶은 사람이 모두 있어요. 프로그램과 예산을 함께 정해요.", ["educationCulture", "safetyEnvironment"], { culture: 2, expression: 1.5, respect: 1, health: 0.5 }, "routine", ["culture", "expression", "rest"]]),

  event(["rb5-order", 5, "누구 집부터 고칠까요?", "재건 공사가 아직 끝나지 않아 기다리는 집이 남았어요. 아이가 있는 집, 어르신이 사는 집, 일터가 있는 집이 서로 먼저 고쳐 달라고 해요. 우선순위를 두고 의견이 갈려요.", ["living", "safetyEnvironment"], { respect: -2, safety: 1, livelihood: 0.5, health: 0.5 }, "minority", ["help", "privacy", "rest"]]),
  event(["rb5-garden", 5, "공터를 텃밭으로 바꿀까요?", "집이 무너진 자리를 그대로 둘지, 모두가 함께 쓰는 텃밭으로 만들지 고민해요. 자연을 되살리자는 사람과 주차 공간이 필요하다는 사람이 맞서요. 오랜 이야기가 필요해요.", ["living", "educationCulture"], { respect: -1.5, culture: 1.5, health: 0.5, safety: -0.5 }, "minority", ["nature", "expression", "culture"]]),
  event(["rb5-rule", 5, "재건 규칙을 다시 정해요", "임시로 정했던 재건 규칙을 오래 쓸 수 있게 다듬으려 해요. 다음 세대도 안전하게 살 집을 지으려면 꼼꼼한 기준이 필요해요. 시민들은 어떤 점을 먼저 살필지 의논해요.", ["living", "safetyEnvironment"], { safety: 1.5, health: 0.5, respect: -1 }, "expert", ["future", "nature", "education"]]),

  event(["rb6-review", 6, "한 달 회복 평가", "한 달 동안 마을이 어디까지 회복됐는지 돌아봐요. 잘된 점과 아직 힘든 점을 시민들이 함께 이야기해요. 다음 달에 이어 갈 계획도 세워요.", ALL_DOMAINS, { respect: 1.5, safety: 1, livelihood: 1, health: 1, learning: 1, culture: 1 }, "routine", ["help", "education", "future"]]),
  event(["rb6-budget", 6, "내년 재건 예산", "남은 재건 예산을 어디에 쓸지 시민회의에서 정해요. 집을 더 고칠지, 마을 길을 넓힐지, 공터를 손볼지 의견이 갈려요. 시민들은 서로의 사정을 들으며 결정해요.", ["living", "safetyEnvironment"], { respect: 1.5, safety: 1, livelihood: 0.5, health: 0.5 }, "minority", ["help", "rest", "nature"]]),
  event(["rb6-plan", 6, "더 안전한 마을 계획", "다음 달부터 이어 갈 안전 계획을 세워요. 다음 세대가 살기 좋은 마을이 되려면 오래 볼 눈이 필요해요. 시민들은 어떤 점을 먼저 살필지 꼼꼼히 따져요.", ALL_DOMAINS, { safety: 1.5, health: 1, learning: 1, respect: 0.5 }, "expert", ["future", "nature", "education"]]),

  // ── 새 기술이 온 마을 ─────────────────────────────────────────
  event(["nt1-network", 1, "연결망을 어디까지 놓을까요?", "마을에 빠른 연결망이 들어올 예정이에요. 학교와 가게, 외딴집까지 모두 연결하려면 예산을 나눠야 해요. 첫 시민회의에서 설치 범위를 정해요.", ["educationCulture", "living"], { learning: 1.5, respect: 1.5, livelihood: 0.5 }, "routine", ["connection", "education", "expression"]]),
  event(["nt1-rules", 1, "기술 사용 규칙 회의", "연결망을 쓰기 전에 어떤 기록을 남기고 누가 볼 수 있는지 정해야 해요. 편리함과 사생활 사이에서 의견이 갈려요. 시민들이 차분히 기준을 세워요.", ["educationCulture"], { respect: 1.5, learning: 1, safety: 0.5 }, "expert", ["forget", "privacy", "education"]]),
  event(["nt1-center", 1, "동네 배움터를 열까요?", "마을 회관 한쪽에 누구나 기계를 배울 수 있는 배움터를 열려고 해요. 배우고 싶은 사람과 조용히 쉬고 싶은 사람이 함께 관심을 보여요. 첫 회의에서 용도를 정해요.", ["educationCulture", "living"], { learning: 2, respect: 1, culture: 1 }, "routine", ["connection", "education", "culture"]]),

  event(["nt2-outage", 2, "연결망이 하루 동안 멈췄어요", "아침부터 연결망이 끊겨 가게 계산과 학교 수업이 멈췄어요. 소식을 기다리던 시민들은 불안해하고, 도움이 필요한 집은 연락이 닿지 않아요. 빨리 대응 방법을 정해야 해요.", ["educationCulture", "living"], { learning: -3.5, livelihood: -2, respect: -1.5, safety: -1 }, "urgent", ["connection", "help", "education"]]),
  event(["nt2-privacy", 2, "지난 기록이 퍼지고 있어요", "누군가의 오래된 실수가 연결망을 타고 퍼지기 시작했어요. 기록을 지워 달라는 사람과 사실을 그대로 두자는 사람이 맞서요. 시민들은 이 문제를 어떻게 풀지 고민해요.", ["educationCulture"], { respect: -2.5, safety: -2, expression: -1 }, "minority", ["forget", "privacy", "expression"]]),
  event(["nt2-rumor", 2, "소문이 빠르게 번져요", "확인되지 않은 소문이 순식간에 퍼져 당사자가 힘들어해요. 빠르게 멈춰야 하지만 어디까지 막을 수 있을지 어려워요. 시민들은 대응을 서둘러야 해요.", ["educationCulture"], { respect: -2.5, safety: -1.5, learning: 0.5 }, "urgent", ["forget", "expression", "privacy"]]),

  event(["nt3-job", 3, "자동 기계가 가게 일을 도와요", "가게에 자동 계산 기계가 들어와 일을 도와줘요. 손님은 빨라져 좋아하지만, 계산을 배우던 시민은 일이 줄까 걱정해요. 마을은 어떻게 함께 적응할지 의논해요.", ["living", "educationCulture"], { livelihood: 2, learning: 1.5, respect: 1 }, "routine", ["connection", "education", "help"]]),
  event(["nt3-learn", 3, "어르신 디지털 교실", "기계 사용이 익숙하지 않은 어르신들이 배움터에서 천천히 배우기로 했어요. 옆에서 알려 줄 시민도 모집해요. 어떤 방식으로 배우면 좋을지 이야기해요.", ["educationCulture"], { learning: 2, respect: 1.5, culture: 1 }, "routine", ["connection", "education", "help"]]),
  event(["nt3-voice", 3, "새 기술을 두고 의견이 갈려요", "마을 축제에 기술 체험을 넣자는 제안이 나왔어요. 기대하는 시민도 있지만, 기계를 어려워하는 시민은 소외될까 걱정해요. 새 목소리도 함께 들어 보려 해요.", ["educationCulture", "safetyEnvironment"], { respect: 1.5, learning: 1, safety: 0.5 }, "minority", ["expression", "privacy", "connection"]]),

  event(["nt4-festival", 4, "연결망 축제를 열어요", "마을 곳곳의 작품과 소식을 연결망으로 이어 보여 주는 축제를 열려고 해요. 그림을 그리는 시민과 가게를 하는 시민 모두 기대해요. 축제 예산과 프로그램을 정해요.", ["educationCulture"], { culture: 2, expression: 1.5, learning: 1 }, "routine", ["connection", "culture", "expression"]]),
  event(["nt4-exhibit", 4, "기록 전시회 — 무엇을 남길까요?", "마을의 오래된 사진과 편지를 모아 전시회를 열려 해요. 누군가는 기억을 나누자고 하고, 누군가는 지워진 기록도 존중하자고 해요. 시민들이 전시 규칙을 의논해요.", ["educationCulture", "living"], { culture: 1.5, respect: 1.5, learning: 1 }, "expert", ["forget", "privacy", "culture"]]),
  event(["nt4-class", 4, "주말 코딩 교실", "주말마다 아이와 어른이 함께 기계에게 일을 시키는 방법을 배우는 교실을 열려고 해요. 배움터와 가게가 힘을 모으기로 했어요. 어떤 준비에 예산을 쓸지 정해요.", ["educationCulture", "living"], { learning: 2.5, respect: 1, culture: 0.5 }, "routine", ["education", "connection", "future"]]),

  event(["nt5-feed", 5, "자동 추천이 불편해요", "연결망이 시민들에게 자주 보여 주는 소식이 한쪽으로 치우쳐 있어요. 편하다는 사람도 있지만, 내 생각이 갇히는 것 같다는 시민도 있어요. 규칙을 어떻게 바꿀지 고민해요.", ["educationCulture"], { respect: -2.5, safety: -1.5, expression: -1 }, "minority", ["forget", "privacy", "expression"]]),
  event(["nt5-machine", 5, "기계 고장 책임은 누구에게?", "가게의 자동 기계가 멈춰 손님과 가게 모두 곤란해졌어요. 기계를 뽑은 대표와 가게 주인, 관리하는 시민이 서로 책임을 이야기해요. 기준을 분명히 세워야 해요.", ["living", "safetyEnvironment"], { safety: 1.5, livelihood: 1, respect: -1.5 }, "expert", ["help", "forget", "education"]]),
  event(["nt5-access", 5, "연결이 안 되는 집", "마을 끝 외딴집 몇 곳은 아직 연결망이 닿지 않아요. 그 집 아이들은 숙제를 내기 어려워하고 어른들은 소식을 늦게 들어요. 예산을 더 쓸지 의견이 갈려요.", ["living", "educationCulture"], { respect: -1.5, learning: 1, livelihood: 0.5 }, "minority", ["connection", "help", "education"]]),

  event(["nt6-review", 6, "기술이 삶을 바꿨나요?", "새 기술이 들어온 지 한 달이 지났어요. 편해진 점과 새로 생긴 걱정을 시민들이 함께 돌아봐요. 다음 달에 이어 갈 배움과 규칙도 정해요.", ALL_DOMAINS, { respect: 1.5, learning: 1, safety: 1, livelihood: 1, culture: 1, health: 1 }, "routine", ["connection", "education", "future"]]),
  event(["nt6-budget", 6, "기술 예산 회의", "다음 달 기술 예산을 어떻게 나눌지 시민회의를 열어요. 배움터를 넓힐지, 연결망을 고칠지, 기록 규칙을 지킬 사람을 둘지 의견이 갈려요. 시민들이 함께 결정해요.", ["educationCulture", "living"], { respect: 1.5, learning: 1, culture: 1, safety: 0.5 }, "minority", ["connection", "expression", "help"]]),
  event(["nt6-plan", 6, "다음 달 기술 계획", "마을이 오래 쓸 기술 계획을 세우려 해요. 기계를 더 들일지, 사람이 배우는 데 더 쓸지 꼼꼼한 검토가 필요해요. 다음 세대의 삶도 함께 살펴요.", ALL_DOMAINS, { safety: 1, learning: 1, health: 1, respect: 0.5 }, "expert", ["future", "forget", "education"]]),

  // ── 인구가 두 배로 ─────────────────────────────────────────────
  event(["gr1-houses", 1, "새 집을 어디에 지을까요?", "한 달 사이 마을 인구가 두 배가 되어 살 집이 부족해요. 빈터에 새 집을 지으려니 공원과 텃밭을 줄여야 할 수도 있어요. 첫 시민회의에서 방향을 정해요.", ["living", "safetyEnvironment"], { safety: 1.5, livelihood: 1, respect: 1 }, "routine", ["future", "nature", "rest"]]),
  event(["gr1-well", 1, "우물을 늘릴까요?", "사람이 갑자기 늘어 마을 우물 하나로는 물이 모자라요. 새 우물을 파거나 물을 아끼는 규칙을 만들 수 있어요. 시민들이 필요한 만큼 이야기를 나눠요.", ["living", "safetyEnvironment"], { health: 1.5, livelihood: 1, safety: 1 }, "routine", ["nature", "help", "health"]]),
  event(["gr1-meeting", 1, "커진 시민회의 자리", "시민이 두 배가 되니 회의에 와도 앉을 자리가 부족해요. 더 큰 곳으로 옮길지, 여러 번 나눠 열지 정해야 해요. 누구의 목소리도 빠지지 않게 하려 해요.", ["educationCulture", "living"], { respect: 2, expression: 1, learning: 1 }, "routine", ["expression", "connection", "help"]]),

  event(["gr2-water", 2, "물이 부족해요", "사람이 늘어 마을 수돗물이 약해졌어요. 높은 집은 물이 잘 안 나와 씻지도 못하고, 가게와 밭도 물을 기다려요. 물을 어떻게 나눌지 빨리 정해야 해요.", ["living", "safetyEnvironment"], { health: -3.5, safety: -2.5, livelihood: -1.5, respect: 0.5 }, "urgent", ["nature", "help", "health"]]),
  event(["gr2-bus", 2, "버스가 너무 붐벼요", "유일한 마을 버스가 사람을 다 태우지 못해 정류장마다 기다리는 줄이 길어요. 일하러 가는 시민과 학교에 가는 학생 모두 늦어요. 버스를 늘릴지 노선을 바꿀지 서둘러 정해요.", ["living", "safetyEnvironment"], { safety: -3, livelihood: -2, health: -1.5, respect: 0.5 }, "urgent", ["help", "rest", "connection"]]),
  event(["gr2-trash", 2, "쓰레기가 넘쳐요", "갑자기 늘어난 사람들 때문에 마을 쓰레기통이 넘쳐요. 냄새가 나고 길가에 쓰레기가 쌓여요. 수거 횟수를 늘릴지, 나누는 규칙을 바꿀지 빨리 정해야 해요.", ["safetyEnvironment", "living"], { health: -2.5, safety: -2.5, livelihood: -1.5, respect: 0.5 }, "urgent", ["nature", "environment", "help"]]),

  event(["gr3-welcome", 3, "새 이웃 6명이 더 왔어요", "이번 주에만 여섯 가족이 마을로 이사 왔어요. 서로 얼굴도 모르고 일자리도 아직 정하지 못한 사람이 많아요. 마을은 새 이웃을 어떻게 맞이할지 의논해요.", ["living", "educationCulture"], { respect: 2, livelihood: 1.5, safety: 1 }, "routine", ["help", "expression", "culture"]]),
  event(["gr3-school", 3, "학교가 모자라요", "학생이 두 배가 되어 교실과 선생님이 부족해요. 임시 교실을 지을지, 수업을 나눠 들을지 고민이 깊어요. 아이들의 배울 권리를 어떻게 지킬지 이야기해요.", ["educationCulture", "living"], { learning: -2, respect: -1.5, culture: 1, safety: 0.5 }, "minority", ["education", "connection", "help"]]),
  event(["gr3-work", 3, "새 일자리를 만들어요", "새로 온 시민들이 일할 곳을 찾고 있어요. 가게와 농장, 배움터에서 함께 일할 사람을 기다려요. 어떤 기회를 어떻게 나눌지 시민들이 생각해요.", ["living", "educationCulture"], { livelihood: 2, respect: 1, learning: 1 }, "routine", ["help", "education", "connection"]]),

  event(["gr4-festival", 4, "커진 마을 축제", "사람이 두 배가 된 만큼 올해 축제도 더 크게 열려고 해요. 오래된 주민과 새 주민 모두 즐길 수 있는 프로그램이 필요해요. 예산과 역할을 함께 정해요.", ["educationCulture", "living"], { culture: 2.5, expression: 1.5, livelihood: 1, respect: 1 }, "routine", ["culture", "expression", "help"]]),
  event(["gr4-sports", 4, "두 학교가 함께하는 운동회", "마을에 새로 생긴 학교와 오래된 학교가 함께 운동회를 열어요. 아이들도 어른들도 어울릴 종목이 필요해요. 안전하게 즐길 준비를 함께 해요.", ["educationCulture", "safetyEnvironment"], { learning: 1.5, culture: 1.5, health: 1, safety: 1 }, "routine", ["education", "culture", "nature"]]),
  event(["gr4-market", 4, "새 장터터 개장", "사람이 늘어 작은 장터가 비좁아졌어요. 새 장터터를 열어 가게와 농장이 함께 쓰려고 해요. 연결망으로 주문도 받을 수 있게 준비해요.", ["living", "educationCulture"], { livelihood: 2, culture: 1, respect: 1 }, "routine", ["culture", "expression", "connection"]]),

  event(["gr5-space", 5, "놀이터와 주차장 사이", "새로 지은 집 옆 공터를 아이들 놀이터로 쓸지, 주차장으로 쓸지 의견이 갈려요. 아이를 키우는 집과 차를 가진 집 모두 필요하다고 해요. 함께 쓰는 기준을 정해야 해요.", ["living", "educationCulture"], { respect: -2, safety: -1.5, culture: 1, health: 0.5 }, "minority", ["future", "nature", "privacy"]]),
  event(["gr5-noise", 5, "더 많아진 이웃, 더 잦은 소음", "사람이 늘면서 밤늦게까지 들리는 소리가 잦아졌어요. 음악을 즐기는 시민도 있지만 잠을 못 자는 시민도 늘었어요. 마을은 이 문제를 어떻게 풀지 고민해요.", ["living", "safetyEnvironment"], { respect: -2, safety: -1.5, health: -1.5, expression: 0.5 }, "minority", ["privacy", "expression", "rest"]]),
  event(["gr5-road", 5, "새 길을 낼까요?", "사람이 늘어 골목길이 자주 막혀요. 새 길을 내려면 오래된 나무와 텃밭 일부를 지나야 해요. 다음 세대까지 생각하며 꼼꼼히 검토해요.", ["living", "safetyEnvironment"], { safety: 1.5, livelihood: 1, health: 0.5, respect: -1.5 }, "expert", ["future", "nature", "help"]]),

  event(["gr6-review", 6, "두 배가 된 마을 돌아보기", "인구가 두 배가 된 지 한 달이 지났어요. 좋아진 점과 놓친 점을 시민들이 함께 돌아봐요. 오래된 주민과 새 주민이 모두 이야기를 나눠요.", ALL_DOMAINS, { respect: 1.5, livelihood: 1, safety: 1, health: 1, learning: 1, culture: 1 }, "routine", ["help", "education", "culture"]]),
  event(["gr6-budget", 6, "늘어난 예산 회의", "사람이 늘어 세금도 조금 늘었어요. 늘어난 예산을 집과 길, 학교, 환경 중 어디에 더 쓸지 의견이 갈려요. 시민들이 서로의 사정을 들으며 정해요.", ["living", "educationCulture"], { respect: 1.5, learning: 1, culture: 1, safety: 0.5 }, "minority", ["expression", "education", "help"]]),
  event(["gr6-plan", 6, "다음 달 마을 계획", "커진 마을이 오래 살기 좋으려면 무엇을 먼저 갖춰야 할까요? 물과 길, 학교와 숲을 두고 의견이 많아요. 시민들은 꼼꼼히 따져 다음 달 계획을 세워요.", ALL_DOMAINS, { safety: 1, health: 1, learning: 1, livelihood: 0.5, respect: 0.5 }, "expert", ["future", "nature", "connection"]]),
];
