import { BALANCE } from "../data/balance";
import { getDecisionTitle, getDutyTitle, getRightTitle } from "../data/cards";
import { eventsForScenarioEpisode } from "../data/events";
import {
  BUDGET_LABELS,
  CONTEXT_LABELS,
  DECISION_LABELS,
  NEED_LABELS,
} from "../data/labels";
import { createCitizenStates, createCitizens, citizenProfileMap } from "./citizens";
import { rngFor } from "./rng";
import type {
  BudgetKey,
  Citizen,
  CitizenId,
  CitizenState,
  Constitution,
  DecisionId,
  EpisodeIndex,
  EpisodeResult,
  MetricKey,
  MetricMap,
  NationEvent,
  NationState,
  NeedBreakdownRow,
  NeedKey,
  NeedMap,
  ProcessKind,
  RightId,
  ScenarioId,
} from "./types";
import { METRIC_KEYS, NEED_KEYS } from "./types";

export function clampMetric(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function budgetShare(budget: Record<BudgetKey, number>, key: BudgetKey): number {
  return budget[key] / 12;
}

export function budgetShareSum(budget: Record<BudgetKey, number>, keys: BudgetKey[]): number {
  return keys.reduce((total, key) => total + budgetShare(budget, key), 0);
}

/** 이 사건에 쓸 수 있는 예산 비율(0~1). domains에 든 영역의 예산 비율을 모두 더한다. */
export function budgetFitFor(event: NationEvent, budget: Record<BudgetKey, number>): number {
  return Math.min(1, Math.max(0, budgetShareSum(budget, event.domains)));
}

/** 예산 조건에 따라 권리 효과에 곱하는 계수(조건이 없으면 1). */
export function rightBudgetFactor(right: RightId, budget: Record<BudgetKey, number>): number {
  const factor = BALANCE.rightBudgetFactors[right];
  if (!factor) return 1;
  return factor.floor + factor.scale * budgetShareSum(budget, factor.keys);
}

export function processKindFor(decision: DecisionId): ProcessKind {
  if (decision === "majority") return "fast";
  if (decision === "deliberation") return "deliberate";
  if (decision === "delegation") return "delegated";
  return "lottery";
}

/**
 * 시드·에피소드 번호·시나리오만으로 사건을 고른다. 헌법 조항은 사건 선택에 영향을 주지 않는다.
 * 같은 시드·시나리오면 어떤 헌법이든 같은 사건이 일어난다.
 */
export function pickEvent(
  seed: number,
  episode: EpisodeIndex,
  scenario: ScenarioId = "base",
): NationEvent {
  const pool = eventsForScenarioEpisode(scenario, episode);
  // 기본 시나리오는 기존 버전 1 코드와 같은 사건이 나오도록 원래 난수 스트림 이름을 유지한다.
  const stream = scenario === "base" ? `event:${episode}` : `event:${scenario}:${episode}`;
  const rng = rngFor(seed, stream);
  const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[index];
}

function activeNeedSum(need: NeedKey, deltas: { need: NeedKey; delta: number }[]): number {
  const active = deltas.filter((entry) => entry.need === need);
  if (active.length === 0) return 0;
  return active.reduce((total, entry) => total + entry.delta, 0) / active.length;
}

function rightPhrase(right: RightId): string {
  const phrases: Record<RightId, string> = {
    expression: "생각과 불만을 말로 드러낼 수 있게 했어요.",
    education: "배우고 익힐 기회를 받쳐 주었어요.",
    health: "아플 때 돌볼 수 있는 바탕이 되었어요.",
    rest: "잠시 쉬어 갈 여지를 만들었어요.",
    environment: "깨끗한 생활 환경을 바라는 목소리를 담았어요.",
    culture: "문화를 즐길 기회를 넓혔어요.",
    privacy: "혼자만의 시간과 공간을 지켜 주었어요.",
    help: "어려울 때 도움을 요청할 길을 열었어요.",
    connection: "배움과 소식을 주고받을 길을 열었어요.",
    forget: "지난 기록이 함부로 퍼지지 않게 지켜 주었어요.",
    nature: "동물과 자연이 함께 살아갈 자리를 마련했어요.",
    future: "다음 세대의 삶을 미리 살피게 했어요.",
  };
  return phrases[right];
}

function dutyPhrase(duty: Constitution["duty"]): string {
  const phrases: Record<Constitution["duty"], string> = {
    tax: "공공 서비스의 재원을 함께 마련했어요.",
    neighbor: "이웃이 서로를 살피게 했어요.",
    environment: "마을 환경을 함께 돌보게 했어요.",
    rules: "정한 절차와 약속을 지키게 했어요.",
    free: "강제 대신 시민의 자율에 맡겼어요.",
  };
  return phrases[duty];
}

function processNarrative(decision: DecisionId, event: NationEvent, score: number): string {
  if (decision === "majority") {
    if (event.context === "minority" || score < 60) {
      return "다수결로 빠르게 정했지만, 소수 의견을 낸 시민은 충분히 들리지 않았다고 느꼈어요.";
    }
    return "다수결 덕분에 빠르게 방향을 정하고 실행할 수 있었어요.";
  }
  if (decision === "deliberation") {
    if (event.context === "urgent" || score < 60) {
      return "충분히 토론하느라 결정이 늦어져 급한 대응이 조금 힘들었어요.";
    }
    if (event.context === "minority") {
      return "토론으로 서로의 사정을 들으며 소수 의견도 결정에 담았어요.";
    }
    return "함께 의논해 많은 시민이 납득할 결정을 만들었어요.";
  }
  if (decision === "delegation") {
    if (event.context === "minority" || score < 60) {
      return "시민 투표로 맡겼지만 대표에게 넘긴 결정이 시민의 뜻과 조금 멀어졌어요.";
    }
    if (event.context === "urgent") {
      return "시민이 큰 방향을 투표로 정하고 대표가 빠르게 실행했어요.";
    }
    if (event.context === "expert") {
      return "대표에게 맡긴 전문가의 판단으로 꼼꼼하게 처리했어요.";
    }
    return "시민 투표로 방향을 정하고 대표가 세부 내용을 맡아 처리했어요.";
  }
  if (event.context === "expert" || score < 60) {
    return "추첨으로 공정하게 맡겼지만, 경험과 일관성이 조금 부족했어요.";
  }
  return "추첨으로 뽑힌 시민회의가 누구나 참여할 수 있는 기회를 만들었어요.";
}

function makeExplanations(
  event: NationEvent,
  constitution: Constitution,
  budgetFit: number,
  processScore: number,
  matchedRights: RightId[],
): string[] {
  const { rights, decision, duty, budget } = constitution;

  const decisionLine = `제3조 ${getDecisionTitle(decision)}: ${CONTEXT_LABELS[event.context]}이라 과정 만족은 ${processScore}점이에요. ${processNarrative(decision, event, processScore)}`;

  const domainText = event.domains
    .map((key) => `${BUDGET_LABELS[key]} ${budget[key]}칸`)
    .join(" · ");
  const fitPercent = Math.round(budgetFit * 100);
  const fitWord =
    fitPercent >= 60 ? "넉넉하게 쓸 수 있었어요." : fitPercent >= 35 ? "쓸 수 있었어요." : "많이 부족했어요.";
  const budgetLine = `제4조 예산: 이 사건에 쓸 수 있는 예산은 ${domainText}으로 12칸의 ${fitPercent}%예요. ${fitWord}`;

  const mainRight = matchedRights[0] ?? rights[0];
  const rightArticle = rights.indexOf(mainRight) === 1 ? "제2조" : "제1조";
  const clauseLine = `${rightArticle} ${getRightTitle(mainRight)}: ${rightPhrase(mainRight)} 제5조 ${getDutyTitle(duty)}: ${dutyPhrase(duty)}`;

  return [decisionLine, budgetLine, clauseLine];
}

function reactionText(need: NeedKey, direction: "up" | "down" | "same"): string {
  if (direction === "same") {
    return `${NEED_LABELS[need]} 필요는 크게 달라지지 않았어요.`;
  }
  const texts: Record<NeedKey, { up: string; down: string }> = {
    livelihood: {
      up: "생활에 조금 숨통이 트였어요.",
      down: "생활 걱정이 더 커졌어요.",
    },
    safety: {
      up: "마을이 조금 더 안전해졌다고 느꼈어요.",
      down: "안전이 예전 같지 않다고 느꼈어요.",
    },
    respect: {
      up: "내 이야기가 들리고 있다고 느꼈어요.",
      down: "내 의견이 충분히 들리지 않았다고 느꼈어요.",
    },
    health: {
      up: "몸과 마음이 한결 편해졌어요.",
      down: "건강 걱정이 커졌어요.",
    },
    learning: {
      up: "배울 기회가 넓어졌어요.",
      down: "배우고 싶어도 기회가 줄었어요.",
    },
    culture: {
      up: "마을에서 즐길 거리가 생겼어요.",
      down: "문화를 즐길 기회가 줄었어요.",
    },
    expression: {
      up: "하고 싶은 말을 꺼낼 수 있었어요.",
      down: "하고 싶은 말을 참게 되었어요.",
    },
  };
  return texts[need][direction];
}

function makeReactions(
  event: NationEvent,
  citizenNeeds: EpisodeResult["citizenNeeds"],
  profiles: Record<CitizenId, Citizen>,
): EpisodeResult["reactions"] {
  const summaries = citizenNeeds.map((entry) => {
    const profile = profiles[entry.id];
    const changes = profile.needs.map((need) => ({
      need,
      delta: entry.after[need] - entry.before[need],
    }));
    const total = changes.reduce((sum, change) => sum + change.delta, 0);
    const strongest = [...changes].sort(
      (a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.delta - a.delta,
    )[0];
    return { id: entry.id, profile, changes, total, strongest };
  });

  const chosen: typeof summaries = [];
  const add = (entry: (typeof summaries)[number] | undefined) => {
    if (entry && !chosen.some((item) => item.id === entry.id) && chosen.length < 3) {
      chosen.push(entry);
    }
  };
  const sortedByTotal = [...summaries].sort((a, b) => b.total - a.total);
  add(sortedByTotal[0]);
  add(sortedByTotal[sortedByTotal.length - 1]);
  // 새 시민이 등장하는 에피소드에서는 새 시민의 반응을 우선해서 보여 준다.
  if (event.episode === 3 || event.themes.includes("help")) {
    add(summaries.find((entry) => entry.id === "c6"));
  }
  for (const entry of [...summaries].sort(
    (a, b) => Math.abs(b.strongest.delta) - Math.abs(a.strongest.delta),
  )) {
    if (chosen.length >= 3) break;
    add(entry);
  }

  return chosen.slice(0, 3).map((entry) => {
    const delta = entry.strongest.delta;
    const direction = delta > 0 ? "up" : delta < 0 ? "down" : "same";
    return {
      citizenId: entry.id,
      text: reactionText(entry.strongest.need, direction),
    };
  });
}

function makeSceneLine(
  constitution: Constitution,
  processScore: number,
  budgetFit: number,
  citizenNeeds: EpisodeResult["citizenNeeds"],
  profiles: Record<CitizenId, Citizen>,
): string {
  const { decision } = constitution;
  let opening: string;
  if (decision === "majority") {
    opening = processScore < 60 ? "다수결로 결정했지만 소수 의견은 덜 담겼어요." : "다수결로 빠르게 결정했어요.";
  } else if (decision === "deliberation") {
    opening = processScore < 60 ? "숙의하느라 결정이 늦어졌어요." : "숙의 끝에 두루 동의할 결정을 내렸어요.";
  } else if (decision === "delegation") {
    opening =
      processScore < 60
        ? "대표에게 맡긴 결정이 시민의 뜻과 조금 멀어졌어요."
        : "투표와 위임으로 결정을 빠르게 실행했어요.";
  } else {
    opening = processScore < 60 ? "추첨으로 정했지만 경험과 일관성은 아쉬웠어요." : "추첨 시민회의가 공정하게 결정했어요.";
  }

  const allChanges = citizenNeeds.flatMap((entry) =>
    profiles[entry.id].needs.map((need) => ({
      need,
      delta: entry.after[need] - entry.before[need],
    })),
  );
  const averages = NEED_KEYS.map((need) => ({
    need,
    average: activeNeedSum(need, allChanges),
    touched: allChanges.some((entry) => entry.need === need),
  })).filter((entry) => entry.touched);

  const biggestDrop = [...averages].sort((a, b) => a.average - b.average)[0];
  const biggestRise = [...averages].sort((a, b) => b.average - a.average)[0];
  const roundedRise = biggestRise ? Math.round(biggestRise.average) : 0;
  const roundedDrop = biggestDrop ? Math.round(biggestDrop.average) : 0;

  if (biggestDrop && roundedDrop <= -2) {
    const reason = budgetFit < 0.45 ? "예산이 부족해" : "일부 시민의";
    return `${opening} ${reason} ${NEED_LABELS[biggestDrop.need]} 필요가 평균 ${Math.abs(roundedDrop)} 내려갔어요.`;
  }
  if (biggestRise && roundedRise >= 1) {
    return `${opening} ${NEED_LABELS[biggestRise.need]} 필요가 평균 ${roundedRise} 올랐어요.`;
  }
  return `${opening} 시민 필요는 크게 변하지 않았어요.`;
}

/**
 * 현재 상태와 사건으로 에피소드 결과를 계산한다. 상태를 바꾸지 않는 순수 함수.
 * 같은 시드·헌법·에피소드 번호라면 항상 같은 결과가 나온다.
 */
export function simulateEpisode(state: NationState, event: NationEvent): EpisodeResult {
  const { constitution, seed } = state;
  const { rights, decision, duty, budget } = constitution;
  const { constants } = BALANCE;
  const profiles = citizenProfileMap(createCitizens(seed));
  const beforeIndicators: MetricMap = { ...state.indicators };

  const livingShare = budgetShare(budget, "living");
  const educationShare = budgetShare(budget, "educationCulture");
  const safetyShare = budgetShare(budget, "safetyEnvironment");
  const domainShares: Record<BudgetKey, number> = {
    living: livingShare,
    educationCulture: educationShare,
    safetyEnvironment: safetyShare,
  };
  const budgetFit = Math.min(
    1,
    event.domains.reduce((total, key) => total + domainShares[key], 0),
  );
  const processScore = BALANCE.decisionProcessFit[event.context][decision];
  const kind = processKindFor(decision);
  const rightFactors = new Map<RightId, number>(
    rights.map((right) => [right, rightBudgetFactor(right, budget)]),
  );
  // 사건이 직접 건드리는 권리를 우선해 설명한다(권리 선택 순서가 설명을 좌우하지 않게).
  const matchedRights = event.themes.filter((right) => rights.includes(right));

  const breakdown: NeedBreakdownRow[] = [];
  const round1 = (value: number) => Math.round(value * 10) / 10;
  const afterCitizens: CitizenState[] = state.citizens.map((citizenState) => {
    const profile = profiles[citizenState.id];
    const needs: NeedMap = { ...citizenState.needs };

    for (const need of profile.needs) {
      const weight = event.weight[need] ?? 0;
      const sensitivity = profile.sensitivities[need] ?? 1;
      // 사건 압력을 "예산이 전혀 없을 때의 압력"과 "예산이 완화/증폭한 몫"으로 나눈다.
      const eventPressure = weight >= 0 ? weight * constants.positiveFloor : weight * constants.negativeFloor;
      const budgetPressure =
        weight >= 0
          ? weight * constants.positiveWeight * budgetFit
          : weight * -constants.negativeWeight * budgetFit;
      const eventPart = eventPressure * sensitivity;
      const budgetPart = budgetPressure * sensitivity;

      let rightsPart = 0;
      for (const right of rights) {
        let effect = BALANCE.rightNeedEffects[right][need] ?? 0;
        if (effect !== 0) {
          if (effect > 0 && event.themes.includes(right)) {
            effect *= constants.themeRightMultiplier;
          }
          effect *= rightFactors.get(right) ?? 1;
          rightsPart += effect;
        }
        // 환경을 지킬 권리의 생계 부담은 생활 예산이 클수록 줄어든다.
        if (right === "environment" && need === "livelihood") {
          rightsPart -=
            BALANCE.rightTensions.environmentRightLivingCost *
            (1 - livingShare * BALANCE.rightTensions.environmentRightRelief);
        }
        // 표현의 자유는 소수 의견이 갈리는 분쟁에서 안전 긴장을 낳을 수 있다.
        if (
          right === "expression" &&
          event.context === "minority" &&
          need === "safety"
        ) {
          rightsPart -= BALANCE.rightTensions.expressionMinoritySafetyCost;
        }
      }

      let dutyPart = BALANCE.dutyNeedEffects[duty][need] ?? 0;
      if (dutyPart < 0 && duty === "tax") {
        dutyPart *= 1 - BALANCE.dutyTaxRelief.factor * budgetShareSum(budget, BALANCE.dutyTaxRelief.keys);
      }
      const decisionPart = BALANCE.decisionNeedBias[event.context][decision][need] ?? 0;

      const delta = eventPart + budgetPart + rightsPart + dutyPart + decisionPart;
      const rounded = Math.max(
        -constants.needDeltaLimit,
        Math.min(constants.needDeltaLimit, Math.round(delta)),
      );
      needs[need] = Math.min(100, Math.max(0, Math.round(citizenState.needs[need] + rounded)));
      breakdown.push({
        need,
        event: round1(eventPart),
        budget: round1(budgetPart),
        rights: round1(rightsPart),
        duty: round1(dutyPart),
        decision: round1(decisionPart),
        total: rounded,
      });
    }

    return { id: citizenState.id, needs };
  });

  const citizenNeeds: EpisodeResult["citizenNeeds"] = state.citizens.map((before, index) => ({
    id: before.id,
    before: { ...before.needs },
    after: { ...afterCitizens[index].needs },
  }));

  const explanations = makeExplanations(event, constitution, budgetFit, processScore, matchedRights);
  const reactions = makeReactions(event, citizenNeeds, profiles);
  const sceneLine = makeSceneLine(
    constitution,
    processScore,
    budgetFit,
    citizenNeeds,
    profiles,
  );

  const provisional: EpisodeResult = {
    episode: event.episode,
    eventId: event.id,
    eventTitle: event.title,
    beforeIndicators,
    afterIndicators: beforeIndicators,
    citizenNeeds,
    process: kind,
    processScore,
    budgetFit,
    context: event.context,
    matchedRights,
    breakdown,
    explanations,
    reactions,
    sceneLine,
  };

  const afterIndicators = computeIndicators({
    ...state,
    citizens: afterCitizens,
    results: [...state.results, provisional],
  });

  return { ...provisional, afterIndicators };
}

/**
 * 에피소드 결과를 상태에 반영한다. 같은 에피소드 결과가 이미 있으면 교체하고,
 * 시민 필요·지표·결과 목록을 결과와 정확히 맞춘다.
 */
export function applyEpisodeResult(state: NationState, result: EpisodeResult): NationState {
  const citizens: CitizenState[] = result.citizenNeeds.map((entry) => ({
    id: entry.id,
    needs: { ...entry.after },
  }));
  const results = state.results
    .filter((existing) => existing.episode !== result.episode)
    .concat(result)
    .sort((a, b) => a.episode - b.episode);
  return {
    ...state,
    citizens,
    indicators: { ...result.afterIndicators },
    results,
  };
}

/** 시민 필요에서 지표 기본값을 만들고 조항·예산·과정 보정을 더한다. 모든 계수는 balance.ts에 있다. */
export function computeIndicators(state: NationState): MetricMap {
  const profiles = citizenProfileMap(createCitizens(state.seed));
  const { constitution, results } = state;
  const { constants } = BALANCE;
  const result: MetricMap = { freedom: 50, equality: 50, security: 50, participation: 50 };

  const factorCache = new Map<RightId, number>();
  for (const right of constitution.rights) {
    factorCache.set(right, rightBudgetFactor(right, constitution.budget));
  }

  let processAdjustment = 0;
  if (results.length > 0) {
    const average =
      results.reduce((total, entry) => total + entry.processScore, 0) / results.length;
    processAdjustment = (average - constants.processBaseline) * constants.processWeight;
  }

  for (const metric of METRIC_KEYS) {
    const weights = BALANCE.metricNeedWeights[metric];
    let weightedSum = 0;
    let totalWeight = 0;
    for (const citizenState of state.citizens) {
      const profile = profiles[citizenState.id];
      for (const need of profile.needs) {
        const weight = weights[need] ?? 0;
        if (weight > 0) {
          weightedSum += citizenState.needs[need] * weight;
          totalWeight += weight;
        }
      }
    }
    const base = totalWeight > 0 ? weightedSum / totalWeight : 50;

    let correction = 0;
    for (const right of constitution.rights) {
      correction +=
        (BALANCE.rightMetricEffects[right][metric] ?? 0) * (factorCache.get(right) ?? 1);
    }
    correction += BALANCE.decisionMetricEffects[constitution.decision][metric] ?? 0;
    correction += BALANCE.dutyMetricEffects[constitution.duty][metric] ?? 0;
    for (const key of Object.keys(constitution.budget) as BudgetKey[]) {
      correction +=
        (BALANCE.budgetMetricEffects[key][metric] ?? 0) * budgetShare(constitution.budget, key);
    }
    if (metric === "participation") {
      correction += processAdjustment;
    }
    result[metric] = clampMetric(base + correction);
  }
  return result;
}

export function createNation(
  seed: number,
  constitution: Constitution,
  local: { nationName?: string; preamble?: string } = {},
): NationState {
  const scenario: ScenarioId = constitution.scenario ?? "base";
  const normalizedConstitution: Constitution = {
    seed,
    rights: [constitution.rights[0], constitution.rights[1]],
    decision: constitution.decision,
    budget: { ...constitution.budget },
    duty: constitution.duty,
  };
  if (scenario !== "base") normalizedConstitution.scenario = scenario;
  const citizens = createCitizens(seed);
  const citizenStates = createCitizenStates(citizens);
  const state: NationState = {
    seed,
    scenario,
    nationName: (local.nationName ?? constitution.nationName ?? "작은 나라").trim() || "작은 나라",
    preamble: (local.preamble ?? constitution.preamble ?? "").trim(),
    constitution: normalizedConstitution,
    citizens: citizenStates,
    indicators: { freedom: 50, equality: 50, security: 50, participation: 50 },
    episodeIndex: 1,
    results: [],
    finalReflection: [],
    episodeNotes: [],
    completed: false,
    version: 1,
  };
  state.indicators = computeIndicators(state);
  return state;
}

export function advanceEpisode(state: NationState): NationState {
  if (state.episodeIndex < 6) {
    return { ...state, episodeIndex: (state.episodeIndex + 1) as EpisodeIndex };
  }
  return { ...state, completed: true };
}

/** 코드만으로 6개 에피소드를 모두 계산한 완료 상태를 만든다(비교 화면·저장 기록 재현용). */
export function runFullNation(
  seed: number,
  constitution: Constitution,
  local: { nationName?: string; preamble?: string } = {},
): NationState {
  let state = createNation(seed, constitution, local);
  for (let episode = 1; episode <= 6; episode += 1) {
    const event = pickEvent(seed, episode as EpisodeIndex, state.scenario);
    const result = simulateEpisode(state, event);
    state = applyEpisodeResult(state, result);
    if (episode < 6) {
      state = { ...state, episodeIndex: (episode + 1) as EpisodeIndex };
    }
  }
  return { ...state, episodeIndex: 6, completed: true };
}

export function averageNeed(needs: NeedMap, keys: NeedKey[]): number {
  if (keys.length === 0) return 50;
  return keys.reduce((total, key) => total + needs[key], 0) / keys.length;
}

export function topProcessKindLabel(kind: ProcessKind, decision: DecisionId): string {
  return `${DECISION_LABELS[decision]} · ${kind === "fast" ? "빠른 결정" : kind === "deliberate" ? "숙의" : "추첨"}`;
}

export type IndicatorDelta = { before: MetricMap; after: MetricMap };
export function indicatorDelta(result: EpisodeResult): IndicatorDelta {
  return { before: result.beforeIndicators, after: result.afterIndicators };
}

export const METRIC_ORDER: MetricKey[] = [...METRIC_KEYS];
