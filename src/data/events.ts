import type { EpisodeIndex, NationEvent, ScenarioId } from "../domain/types";
import { SCENARIO_IDS } from "../domain/types";
import { SCENARIO_PACK_EVENTS } from "./scenario-events";

/**
 * 에피소드별 사건 풀 3개(총 18개). 어떤 사건이 일어나는지는 시드와 에피소드 번호로만 정해지고,
 * 헌법이 사건 자체를 바꾸지는 않는다. 모든 사건은 일상적인 공공 문제 수준으로 유지한다.
 */
export const EVENTS: NationEvent[] = [
  // ── 에피소드 1 · 기초 다지기 (1~5일) ─────────────────────────────
  {
    id: "e1-plaza",
    episode: 1,
    title: "첫 시민회의 — 광장을 어떻게 쓸까요?",
    situation:
      "마을 한가운데 빈 광장이 있어요. 어떤 사람은 쉼터를 원하고, 어떤 사람은 작은 무대를 원해요. 첫 시민회의에서 광장의 쓰임을 정하려 해요.",
    domains: ["living", "educationCulture"],
    weight: { respect: 1.5, culture: 1, safety: 1, learning: 0.5 },
    context: "routine",
    themes: ["expression", "culture", "rest"],
  },
  {
    id: "e1-meeting",
    episode: 1,
    title: "첫 시민회의 — 회의는 어떻게 진행할까요?",
    situation:
      "오늘은 첫 시민회의가 열리는 날이에요. 회의를 어떻게 진행할지, 누구의 이야기를 어떤 순서로 들을지 아직 정하지 않았어요. 시민들이 광장에 모이기 시작했어요.",
    domains: ["educationCulture"],
    weight: { respect: 1.5, learning: 1, expression: 0.5, culture: 0.5 },
    context: "routine",
    themes: ["expression", "education", "privacy"],
  },
  {
    id: "e1-library",
    episode: 1,
    title: "첫 시민회의 — 작은 도서관을 열까요?",
    situation:
      "마을에 작은 도서관을 열자는 제안이 나왔어요. 배우고 싶은 사람도, 조용히 쉬고 싶은 사람도 관심이 있어요. 첫 시민회의에서 함께 정하려 해요.",
    domains: ["educationCulture", "living"],
    weight: { learning: 2, culture: 1.5, respect: 1, safety: 0.5 },
    context: "routine",
    themes: ["education", "culture", "rest"],
  },

  // ── 에피소드 2 · 날씨와 생활 (6~10일) ───────────────────────────
  {
    id: "e2-rain",
    episode: 2,
    title: "큰비로 길이 무너졌어요",
    situation:
      "밤새 큰비가 쏟아져 마을 길이 곳곳에서 무너졌어요. 장터로 가는 길과 학교 옆 다리가 막혀 시민들이 불편을 겪고 있어요. 빨리 고칠 곳과 도움을 줄 사람을 정해야 해요.",
    domains: ["living", "safetyEnvironment"],
    weight: { safety: -4, livelihood: -2.5, health: -2, respect: 0.5 },
    context: "urgent",
    themes: ["help", "environment", "health"],
  },
  {
    id: "e2-drought",
    episode: 2,
    title: "오랜 가뭄으로 물이 부족해요",
    situation:
      "한 달째 비가 오지 않아 밭과 마을 우물이 말라 가요. 농사는 물론 집에서 쓰는 물도 아껴야 해요. 물을 어떻게 나누고 어디에 먼저 쓸지 정해야 해요.",
    domains: ["living", "safetyEnvironment"],
    weight: { livelihood: -4, health: -2.5, safety: -1.5, respect: 0.5 },
    context: "urgent",
    themes: ["environment", "health", "help"],
  },
  {
    id: "e2-cold",
    episode: 2,
    title: "갑자기 한파가 찾아왔어요",
    situation:
      "갑자기 매서운 한파가 찾아왔어요. 난방이 약한 집과 야외에서 일하는 사람들이 특히 힘들어해요. 따뜻한 곳을 마련하고 도움을 나눌 방법을 빨리 정해야 해요.",
    domains: ["living", "safetyEnvironment"],
    weight: { health: -3.5, safety: -3, livelihood: -1.5, respect: 0.5 },
    context: "urgent",
    themes: ["help", "rest", "health"],
  },

  // ── 에피소드 3 · 새 시민 맞이 (11~15일) ─────────────────────────
  {
    id: "e3-welcome",
    episode: 3,
    title: "새 시민 여울이 이사 왔어요",
    situation:
      "여울이가 이번 주에 마을로 이사 왔어요. 아는 사람도 적고 마을 규칙도 잘 몰라요. 시민들은 새 이웃을 어떻게 맞이할지 이야기를 나눠요.",
    domains: ["living", "educationCulture"],
    weight: { respect: 2, safety: 1.5, livelihood: 1, learning: 0.5 },
    context: "routine",
    themes: ["help", "expression", "culture"],
  },
  {
    id: "e3-work",
    episode: 3,
    title: "여울이 마을에서 일자리를 찾아요",
    situation:
      "새로 온 여울이가 마을에서 일할 곳을 찾고 있어요. 가게 일도 배우고 싶지만 아직 마을 사람들을 잘 몰라요. 시민들은 여울이에게 어떤 기회를 줄 수 있을지 생각해요.",
    domains: ["living", "educationCulture"],
    weight: { livelihood: 2.5, respect: 1.5, learning: 1, safety: 0.5 },
    context: "routine",
    themes: ["help", "education", "expression"],
  },
  {
    id: "e3-voice",
    episode: 3,
    title: "여울이의 첫 시민회의",
    situation:
      "여울이가 처음으로 시민회의에 나왔어요. 다른 시민과 생각이 조금 달라 눈치를 보고 있어요. 마을은 새 시민의 목소리를 어떻게 들을지 고민해요.",
    domains: ["educationCulture", "living"],
    weight: { respect: 2, expression: 1, safety: 1, livelihood: 0.5 },
    context: "minority",
    themes: ["expression", "help", "privacy"],
  },

  // ── 에피소드 4 · 축제와 문화 (16~20일) ──────────────────────────
  {
    id: "e4-autumn",
    episode: 4,
    title: "가을 축제 예산을 정해요",
    situation:
      "다음 달에 마을 가을 축제를 열기로 했어요. 축제에 쓸 예산과 프로그램을 정해야 해요. 노래와 전시를 원하는 사람, 조용한 쉼터를 원하는 사람이 모두 있어요.",
    domains: ["educationCulture", "safetyEnvironment"],
    weight: { culture: 3, expression: 1.5, safety: 0.5, livelihood: 1 },
    context: "routine",
    themes: ["culture", "expression", "rest"],
  },
  {
    id: "e4-books",
    episode: 4,
    title: "동네 책 축제를 열어요",
    situation:
      "올해는 책을 주제로 작은 축제를 열자는 제안이 나왔어요. 도서관과 가게가 함께 참여하고 싶어 해요. 어떤 프로그램에 예산을 쓸지 시민들이 의논해요.",
    domains: ["educationCulture", "living"],
    weight: { learning: 2.5, culture: 2, respect: 1, livelihood: 1 },
    context: "routine",
    themes: ["education", "culture", "expression"],
  },
  {
    id: "e4-market",
    episode: 4,
    title: "주말 장터 공연과 전시",
    situation:
      "주말마다 마을 장터에서 작은 공연과 전시를 열려고 해요. 가게를 하는 시민과 그림을 그리는 시민 모두 기대하고 있어요. 축제 준비를 어떻게 나눌지 정해야 해요.",
    domains: ["living", "educationCulture", "safetyEnvironment"],
    weight: { livelihood: 2, culture: 2, expression: 1.5, respect: 1, safety: 0.5 },
    context: "routine",
    themes: ["culture", "expression", "environment"],
  },

  // ── 에피소드 5 · 분쟁과 규칙 (21~25일) ──────────────────────────
  {
    id: "e5-noise",
    episode: 5,
    title: "이웃 간 소음 분쟁",
    situation:
      "이웃집에서 밤늦게까지 음악이 들려요. 음악을 좋아하는 사람도 있지만 잠을 설치기 시작한 시민도 있어요. 시민들은 이 소음 문제를 어떻게 풀지 고민해요.",
    domains: ["living", "safetyEnvironment"],
    weight: { respect: -2.5, safety: -2, health: -1.5, culture: 1.5, expression: 0.5 },
    context: "minority",
    themes: ["privacy", "expression", "rest"],
  },
  {
    id: "e5-road",
    episode: 5,
    title: "골목길, 어디부터 고칠까요?",
    situation:
      "골목길 곳곳이 고장 나 수리를 기다리고 있어요. 장터 앞 길은 급하지만 주택가 길도 그냥 둘 수 없어요. 어떤 길을 먼저 고칠지, 기준을 어떻게 세울지 의논해요.",
    domains: ["living", "safetyEnvironment"],
    weight: { safety: 1.5, livelihood: 1, health: 0.5, respect: -1.5 },
    context: "expert",
    themes: ["help", "health", "rest"],
  },
  {
    id: "e5-yard",
    episode: 5,
    title: "공용 마당을 두고 의견이 갈려요",
    situation:
      "여러 집이 함께 쓰는 마당을 두고 의견이 갈려요. 누군가는 텃밭으로, 누군가는 아이들 놀이터로 쓰자고 해요. 공용 공간의 규칙을 정하려면 오랜 이야기가 필요해요.",
    domains: ["living", "educationCulture"],
    weight: { respect: -2, culture: 1.5, expression: 1, safety: -0.5, health: 0.5 },
    context: "minority",
    themes: ["privacy", "expression", "culture"],
  },

  // ── 에피소드 6 · 한 달 돌아보기 (26~30일) ──────────────────────
  {
    id: "e6-review",
    episode: 6,
    title: "한 달 평가와 다음 계획",
    situation:
      "30일이 지나고 한 달을 돌아볼 시간이에요. 시민들은 지난 결정이 생활에 어떤 변화를 만들었는지 이야기해요. 다음 달에 이어 갈 계획도 함께 세워요.",
    domains: ["living", "educationCulture", "safetyEnvironment"],
    weight: { respect: 1.5, safety: 1, livelihood: 1, health: 1, learning: 1, culture: 1, expression: 0.5 },
    context: "routine",
    themes: ["help", "education", "expression"],
  },
  {
    id: "e6-budget",
    episode: 6,
    title: "다음 달 예산 회의",
    situation:
      "다음 달 예산을 다시 짜는 시민회의가 열렸어요. 지난달에 부족했던 곳과 잘된 곳을 함께 살펴봐요. 어느 영역에 마음을 더 쓸지 시민들이 의논해요.",
    domains: ["living", "educationCulture"],
    weight: { respect: 1.5, learning: 1, culture: 1, livelihood: 0.5, safety: 0.5 },
    context: "minority",
    themes: ["expression", "education", "help"],
  },
  {
    id: "e6-plan",
    episode: 6,
    title: "내년 큰 계획을 세워요",
    situation:
      "마을이 한 달 동안 겪은 일을 바탕으로 내년 큰 계획을 세우려 해요. 모두가 오래 쓸 수 있는 계획이 되려면 꼼꼼한 검토가 필요해요. 시민들은 어떤 점을 먼저 살필지 이야기해요.",
    domains: ["living", "educationCulture", "safetyEnvironment"],
    weight: { safety: 1, health: 1, learning: 1, culture: 1, livelihood: 0.5, respect: 0.5 },
    context: "expert",
    themes: ["health", "education", "environment"],
  },
];

export const EVENTS_BY_EPISODE: Record<EpisodeIndex, NationEvent[]> = {
  1: EVENTS.filter((event) => event.episode === 1),
  2: EVENTS.filter((event) => event.episode === 2),
  3: EVENTS.filter((event) => event.episode === 3),
  4: EVENTS.filter((event) => event.episode === 4),
  5: EVENTS.filter((event) => event.episode === 5),
  6: EVENTS.filter((event) => event.episode === 6),
};

/** 기본 사건 18개 + 시나리오 팩 사건 54개 = 모두 72개. */
export const ALL_EVENTS: NationEvent[] = [...EVENTS, ...SCENARIO_PACK_EVENTS];

const EPISODES: EpisodeIndex[] = [1, 2, 3, 4, 5, 6];

/** 시나리오별 에피소드 사건 풀. 기본은 기존 18개, 나머지는 시나리오 팩에서 고른다. */
export function eventsForScenarioEpisode(
  scenario: ScenarioId,
  episode: EpisodeIndex,
): NationEvent[] {
  if (scenario === "base") return EVENTS_BY_EPISODE[episode];
  return SCENARIO_PACK_EVENTS.filter((event) => event.episode === episode && scenarioEventBelongsTo(event.id, scenario));
}

// 사건 ID 앞글자로 시나리오를 구분한다(rb=재건, nt=새 기술, gr=인구 증가).
function scenarioEventBelongsTo(id: string, scenario: ScenarioId): boolean {
  if (scenario === "rebuild") return id.startsWith("rb");
  if (scenario === "newtech") return id.startsWith("nt");
  if (scenario === "growth") return id.startsWith("gr");
  if (scenario === "digitalcivic") return id.startsWith("dc");
  if (scenario === "water") return id.startsWith("wt");
  if (scenario === "care") return id.startsWith("cr");
  if (scenario === "redev") return id.startsWith("rd");
  return false;
}

export const EVENTS_BY_SCENARIO: Record<ScenarioId, Record<EpisodeIndex, NationEvent[]>> =
  Object.fromEntries(
    SCENARIO_IDS.map((scenario) => [
      scenario,
      Object.fromEntries(
        EPISODES.map((episode) => [episode, eventsForScenarioEpisode(scenario, episode)]),
      ),
    ]),
  ) as Record<ScenarioId, Record<EpisodeIndex, NationEvent[]>>;

export const EVENT_BY_ID: Record<string, NationEvent> = Object.fromEntries(
  ALL_EVENTS.map((event) => [event.id, event]),
);
