import { BALANCE } from "../data/balance";
import {
  ALL_BASE_CARDS,
  ALL_DECISION_CARDS,
  ALL_DUTY_CARDS,
  ALL_RIGHT_CARDS,
  DECISION_CARDS,
  DUTY_CARDS,
  EXTRA_DECISION_CARDS,
  EXTRA_DUTY_CARDS,
  EXTRA_RIGHT_CARDS,
  FULL_CARDS,
  RIGHT_CARDS,
  isDecisionId,
  isDutyId,
  isRightId,
} from "../data/cards";
import { CITIZEN_ARCHETYPES } from "../data/citizens";
import { ALL_EVENTS, EVENTS, EVENTS_BY_SCENARIO } from "../data/events";
import { PACK_META, SCENARIOS, isScenarioId } from "../data/scenarios";
import { SCENARIO_PACK_EVENTS } from "../data/scenario-events";
import { createCitizens } from "./citizens";
import {
  BUDGET_KEYS,
  CITIZEN_IDS,
  DECISION_IDS,
  DUTY_IDS,
  METRIC_KEYS,
  NEED_KEYS,
  PACK_IDS,
  RIGHT_IDS,
  SCENARIO_IDS,
} from "./types";
import type { DecisionContext, EpisodeIndex, MetricKey } from "./types";

/** 수업에서 다루지 않기로 한 소재(현실 정당·이념·종교·집단 비하·자극적 재난 표현). */
export const FORBIDDEN_TERMS = [
  "대통령",
  "국회의원",
  "정당",
  "좌파",
  "우파",
  "공산당",
  "파시스트",
  "독재자",
  "기독교",
  "불교",
  "이슬람",
  "천국",
  "열등",
  "혐오",
  "전쟁",
  "학살",
  "테러",
];

const CONTEXTS: DecisionContext[] = ["routine", "urgent", "minority", "expert"];
const EPISODES: EpisodeIndex[] = [1, 2, 3, 4, 5, 6];

function checkKeys(
  errors: string[],
  where: string,
  value: object,
  allowed: readonly string[],
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`${where}: 알 수 없는 키 "${key}"`);
  }
}

function checkForbidden(errors: string[], where: string, text: string): void {
  for (const term of FORBIDDEN_TERMS) {
    if (text.includes(term)) errors.push(`${where}: 금칙어 "${term}"가 들어 있어요.`);
  }
}

function lengthOf(text: string): number {
  return [...text].length;
}

/** 콘텐츠·계수표 전체를 검사해 오류 문장 목록을 돌려준다. 비어 있으면 통과. */
export function validateContent(): string[] {
  const errors: string[] = [];

  // ── 조항 카드: 기본 16장 + 확장 5장 = 21장 ───────────────────
  if (RIGHT_CARDS.length !== 8) errors.push(`기본 권리 카드는 8장이어야 해요(현재 ${RIGHT_CARDS.length}).`);
  if (DECISION_CARDS.length !== 3) errors.push(`기본 의사결정 카드는 3장이어야 해요(현재 ${DECISION_CARDS.length}).`);
  if (DUTY_CARDS.length !== 5) errors.push(`기본 책임 카드는 5장이어야 해요(현재 ${DUTY_CARDS.length}).`);
  if (ALL_BASE_CARDS.length !== 16) errors.push(`기본 조항 카드는 16장이어야 해요(현재 ${ALL_BASE_CARDS.length}).`);
  if (EXTRA_RIGHT_CARDS.length !== 4) errors.push(`확장 권리 카드는 4장이어야 해요(현재 ${EXTRA_RIGHT_CARDS.length}).`);
  if (EXTRA_DECISION_CARDS.length !== 1) errors.push(`확장 의사결정 카드는 1장이어야 해요(현재 ${EXTRA_DECISION_CARDS.length}).`);
  if (EXTRA_DUTY_CARDS.length !== 0) errors.push(`확장 책임 카드는 0장이어야 해요(현재 ${EXTRA_DUTY_CARDS.length}).`);
  if (FULL_CARDS.length !== 21) errors.push(`전체 조항 카드는 21장이어야 해요(현재 ${FULL_CARDS.length}).`);
  if (PACK_IDS.some((pack) => !PACK_META[pack])) errors.push("조항 팩 메타데이터가 빠졌어요.");
  const cardIds = new Set<string>();
  for (const card of FULL_CARDS) {
    // 권리 "environment"와 책임 "environment"는 설계상 같은 ID를 쓰므로 종류를 붙여 중복을 검사한다.
    const key = `${card.kind}:${card.id}`;
    if (cardIds.has(key)) errors.push(`카드 ID 중복: ${card.kind}:${card.id}`);
    cardIds.add(key);
    if (!card.title.trim() || lengthOf(card.title) > 24) errors.push(`카드 ${card.id}: 제목 길이 확인`);
    if (lengthOf(card.summary) > 60) errors.push(`카드 ${card.id}: summary가 60자를 넘어요(${lengthOf(card.summary)}).`);
    if (lengthOf(card.hope) > 60) errors.push(`카드 ${card.id}: hope가 60자를 넘어요(${lengthOf(card.hope)}).`);
    if (lengthOf(card.tension) > 60) errors.push(`카드 ${card.id}: tension이 60자를 넘어요(${lengthOf(card.tension)}).`);
    for (const [field, text] of Object.entries({ summary: card.summary, hope: card.hope, tension: card.tension })) {
      checkForbidden(errors, `카드 ${card.id}.${field}`, text);
    }
  }
  for (const id of RIGHT_IDS) {
    if (!ALL_RIGHT_CARDS.some((card) => card.id === id)) errors.push(`권리 카드 누락: ${id}`);
  }
  for (const id of DECISION_IDS) {
    if (!ALL_DECISION_CARDS.some((card) => card.id === id)) errors.push(`의사결정 카드 누락: ${id}`);
  }
  for (const id of DUTY_IDS) {
    if (!ALL_DUTY_CARDS.some((card) => card.id === id)) errors.push(`책임 카드 누락: ${id}`);
  }

  // ── 이벤트: 기본 18개 + 시나리오 팩 54개 = 72개 ──────────────
  if (EVENTS.length !== 18) errors.push(`기본 이벤트는 18개여야 해요(현재 ${EVENTS.length}).`);
  if (SCENARIO_PACK_EVENTS.length !== 126) {
    errors.push(`시나리오 팩 이벤트는 126개여야 해요(현재 ${SCENARIO_PACK_EVENTS.length}).`);
  }
  if (ALL_EVENTS.length !== 144) errors.push(`전체 이벤트는 144개여야 해요(현재 ${ALL_EVENTS.length}).`);
  if (SCENARIOS.length !== SCENARIO_IDS.length) errors.push("시나리오 메타데이터 수가 맞지 않아요.");
  for (const scenario of SCENARIO_IDS) {
    if (!SCENARIOS.some((entry) => entry.id === scenario)) errors.push(`시나리오 메타데이터 누락: ${scenario}`);
    if (!isScenarioId(scenario)) errors.push(`시나리오 ID 검증 오류: ${scenario}`);
    for (const episode of EPISODES) {
      const pool = EVENTS_BY_SCENARIO[scenario]?.[episode] ?? [];
      if (scenario === "base") {
        if (pool.length < 2 || pool.length > 3) {
          errors.push(`기본 에피소드 ${episode}: 이벤트가 2~3개여야 해요(현재 ${pool.length}).`);
        }
      } else if (pool.length !== 3) {
        errors.push(`시나리오 ${scenario} 에피소드 ${episode}: 이벤트가 3개여야 해요(현재 ${pool.length}).`);
      }
      for (const event of pool) {
        if (event.episode !== episode) errors.push(`이벤트 ${event.id}: 에피소드 번호가 풀과 달라요.`);
      }
    }
  }
  const eventIds = new Set<string>();
  for (const event of ALL_EVENTS) {
    if (eventIds.has(event.id)) errors.push(`이벤트 ID 중복: ${event.id}`);
    eventIds.add(event.id);
    const where = `이벤트 ${event.id}`;
    if (!EPISODES.includes(event.episode)) errors.push(`${where}: 에피소드 번호 오류`);
    if (lengthOf(event.situation) > 180) {
      errors.push(`${where}: situation이 180자를 넘어요(${lengthOf(event.situation)}).`);
    }
    if (lengthOf(event.situation) < 20) errors.push(`${where}: situation이 너무 짧아요.`);
    if (event.domains.length === 0) errors.push(`${where}: domains가 비어 있어요.`);
    for (const domain of event.domains) {
      if (!BUDGET_KEYS.includes(domain)) errors.push(`${where}: 알 수 없는 예산 영역 ${domain}`);
    }
    if (!CONTEXTS.includes(event.context)) errors.push(`${where}: 알 수 없는 상황 ${event.context}`);
    if (!Array.isArray(event.themes)) errors.push(`${where}: themes가 배열이 아니에요.`);
    for (const theme of event.themes) {
      if (!isRightId(theme)) errors.push(`${where}: 알 수 없는 권리 테마 ${theme}`);
    }
    checkKeys(errors, `${where}.weight`, event.weight, NEED_KEYS);
    for (const [need, value] of Object.entries(event.weight)) {
      if (typeof value !== "number" || !Number.isFinite(value) || value === 0 || Math.abs(value) > 6) {
        errors.push(`${where}.weight.${need}: -6~6의 0이 아닌 숫자여야 해요.`);
      }
    }
    checkForbidden(errors, where, `${event.title} ${event.situation}`);
  }

  // ── 시민 6 archetype ──────────────────────────────────────────
  if (CITIZEN_ARCHETYPES.length !== 6) errors.push("시민 archetype은 6명이어야 해요.");
  const names = new Set<string>();
  const citizens = createCitizens(4821);
  for (const citizen of CITIZEN_ARCHETYPES) {
    const where = `시민 ${citizen.id}`;
    if (!CITIZEN_IDS.includes(citizen.id)) errors.push(`${where}: 알 수 없는 ID`);
    if (names.has(citizen.name)) errors.push(`${where}: 이름 중복 ${citizen.name}`);
    names.add(citizen.name);
    if (lengthOf(citizen.story) > 80) errors.push(`${where}: story가 80자를 넘어요(${lengthOf(citizen.story)}).`);
    if (lengthOf(citizen.worry) > 50) errors.push(`${where}: worry가 50자를 넘어요(${lengthOf(citizen.worry)}).`);
    if (new Set(citizen.needs).size !== 3) errors.push(`${where}: 필요 3개가 서로 달라야 해요.`);
    for (const need of citizen.needs) {
      if (!NEED_KEYS.includes(need)) errors.push(`${where}: 알 수 없는 필요 ${need}`);
    }
    checkForbidden(errors, where, `${citizen.role} ${citizen.story} ${citizen.worry}`);
  }
  if (citizens.length !== 6) errors.push("createCitizens 결과가 6명이 아니에요.");
  for (const citizen of citizens) {
    for (const need of citizen.needs) {
      const initial = citizen.initial[need];
      if (!Number.isInteger(initial) || initial < 40 || initial > 65) {
        errors.push(`시드 시민 ${citizen.id}: 초기 필요 ${need}가 40~65 범위를 벗어나요.`);
      }
      const sensitivity = citizen.sensitivities[need] ?? 0;
      if (sensitivity < 0.8 || sensitivity > 1.3) {
        errors.push(`시드 시민 ${citizen.id}: 민감도 ${need}가 0.8~1.3 범위를 벗어나요.`);
      }
    }
  }

  // ── 계수표 ────────────────────────────────────────────────────
  for (const right of RIGHT_IDS) {
    if (!BALANCE.rightNeedEffects[right]) errors.push(`계수표: rightNeedEffects.${right} 누락`);
    if (!BALANCE.rightMetricEffects[right]) errors.push(`계수표: rightMetricEffects.${right} 누락`);
    checkKeys(errors, `rightNeedEffects.${right}`, BALANCE.rightNeedEffects[right], NEED_KEYS);
    checkKeys(errors, `rightMetricEffects.${right}`, BALANCE.rightMetricEffects[right], METRIC_KEYS);
  }
  for (const decision of DECISION_IDS) {
    for (const context of CONTEXTS) {
      const score = BALANCE.decisionProcessFit[context]?.[decision];
      if (typeof score !== "number" || score < 0 || score > 100) {
        errors.push(`계수표: decisionProcessFit.${context}.${decision} 오류`);
      }
      const bias = BALANCE.decisionNeedBias[context]?.[decision];
      if (!bias) errors.push(`계수표: decisionNeedBias.${context}.${decision} 누락`);
      else checkKeys(errors, `decisionNeedBias.${context}.${decision}`, bias, NEED_KEYS);
    }
    if (!BALANCE.decisionMetricEffects[decision]) errors.push(`계수표: decisionMetricEffects.${decision} 누락`);
  }
  for (const duty of DUTY_IDS) {
    if (!BALANCE.dutyNeedEffects[duty]) errors.push(`계수표: dutyNeedEffects.${duty} 누락`);
    if (!BALANCE.dutyMetricEffects[duty]) errors.push(`계수표: dutyMetricEffects.${duty} 누락`);
    checkKeys(errors, `dutyNeedEffects.${duty}`, BALANCE.dutyNeedEffects[duty], NEED_KEYS);
    checkKeys(errors, `dutyMetricEffects.${duty}`, BALANCE.dutyMetricEffects[duty], METRIC_KEYS);
  }
  for (const key of BUDGET_KEYS) {
    if (!BALANCE.budgetMetricEffects[key]) errors.push(`계수표: budgetMetricEffects.${key} 누락`);
    else checkKeys(errors, `budgetMetricEffects.${key}`, BALANCE.budgetMetricEffects[key], METRIC_KEYS);
  }
  for (const metric of METRIC_KEYS) {
    const weights = BALANCE.metricNeedWeights[metric];
    checkKeys(errors, `metricNeedWeights.${metric}`, weights, NEED_KEYS);
    const sum = Object.values(weights).reduce((total, value) => total + (value ?? 0), 0);
    if (Math.abs(sum - 1) > 0.001) errors.push(`계수표: metricNeedWeights.${metric} 합이 1이 아니에요(${sum}).`);
  }
  for (const id of Object.keys(BALANCE.rightBudgetFactors)) {
    if (!isRightId(id)) errors.push(`계수표: rightBudgetFactors의 알 수 없는 권리 ${id}`);
  }
  const ensureMetricKeys = (where: string, obj: Partial<Record<MetricKey, number>>) =>
    checkKeys(errors, where, obj, METRIC_KEYS);
  ensureMetricKeys("budgetMetricEffects.living", BALANCE.budgetMetricEffects.living);

  // ── ID 목록 일관성 ────────────────────────────────────────────
  if (!isDecisionId("majority") || isDecisionId("monarchy")) errors.push("isDecisionId 검증 오류");
  if (!isDutyId("tax") || isDutyId("none")) errors.push("isDutyId 검증 오류");
  if (!isRightId("help") || isRightId("immigration")) errors.push("isRightId 검증 오류");

  return errors;
}
