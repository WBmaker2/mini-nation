import { getDecisionTitle, getDutyTitle, getRightCard, getRightTitle } from "../data/cards";
import {
  BUDGET_LABELS,
  BUDGET_SHORT_LABELS,
  DECISION_LABELS,
  METRIC_LABELS,
  NEED_LABELS,
} from "../data/labels";
import { createCitizens } from "./citizens";
import type {
  BudgetKey,
  DecisionId,
  DutyId,
  EndingCitizen,
  EndingReport,
  EndingScene,
  EpisodeIndex,
  EpisodeResult,
  MetricKey,
  MetricMap,
  NationState,
  NeedKey,
  RightId,
} from "./types";
import { METRIC_KEYS } from "./types";

export const REFLECTION_QUESTIONS = [
  "가장 마음에 드는 조항은 무엇인가요?",
  "바꾸고 싶은 조항은 무엇인가요?",
  "다른 헌법과 비교해 보고 싶은 점은 무엇인가요?",
];

const INTERPRETATIONS: Record<MetricKey, { high: string; mid: string; low: string }> = {
  freedom: {
    high: "스스로 말하고 선택할 수 있는 폭이 넓게 열려 있었어요.",
    mid: "말과 선택의 기본은 지켜졌고, 더 넓힐 여지가 남았어요.",
    low: "표현과 선택의 폭이 좁아 답답함을 느낀 시민이 있었어요.",
  },
  equality: {
    high: "여러 시민의 필요가 비교적 고르게 채워졌어요.",
    mid: "어느 정도 균형을 이뤘지만 시민마다 온도 차이가 있었어요.",
    low: "일부 시민의 필요가 뒤처져 격차가 남았어요.",
  },
  security: {
    high: "예측할 수 있고 안전한 일상을 보내는 데 힘이 실렸어요.",
    mid: "큰 흔들림은 없었지만 작은 불안이 남았어요.",
    low: "안전과 생활의 기반이 흔들려 불안한 시민이 있었어요.",
  },
  participation: {
    high: "시민들이 결정 과정에 목소리를 내고 참여할 기회가 넓었어요.",
    mid: "참여의 길은 열려 있었지만 더 채울 부분이 있었어요.",
    low: "결정 과정에서 내 목소리가 멀다고 느낀 시민이 있었어요.",
  },
};

function interpretationFor(metric: MetricKey, value: number): string {
  const band = value >= 68 ? "high" : value >= 56 ? "mid" : "low";
  return INTERPRETATIONS[metric][band];
}

function needReflection(need: NeedKey, delta: number): string {
  if (delta >= 2) {
    const up: Record<NeedKey, string> = {
      livelihood: "생활이 조금 나아져 마을 일에 마음을 더 쓸 수 있어요.",
      safety: "마을이 안전하다고 느껴 마음이 놓여요.",
      respect: "내 이야기를 들어 주는 마을이라 기분이 좋아요.",
      health: "건강을 돌볼 여유가 생겨 한결 편해요.",
      learning: "배우고 싶은 것이 더 많아졌어요.",
      culture: "마을에서 즐길 거리가 늘어 기뻐요.",
      expression: "하고 싶은 말을 마음껏 꺼낼 수 있어요.",
    };
    return up[need];
  }
  if (delta <= -2) {
    const down: Record<NeedKey, string> = {
      livelihood: "생활 걱정이 커져 마음이 무거워요.",
      safety: "안전이 걱정되어 조심스러워요.",
      respect: "내 목소리가 덜 들린 것 같아 아쉬워요.",
      health: "건강 걱정이 커져 힘들어요.",
      learning: "배울 기회가 줄어 아쉬워요.",
      culture: "즐길 거리가 줄어 아쉬워요.",
      expression: "하고 싶은 말을 참게 되어 답답해요.",
    };
    return down[need];
  }
  return "한 달 동안 큰 변화는 없었지만 마을 일을 꾸준히 지켜봤어요.";
}

function rightsForNeed(need: NeedKey): RightId[] {
  const map: Record<NeedKey, RightId[]> = {
    livelihood: ["help", "environment", "rest"],
    safety: ["help", "health", "environment", "rest", "privacy"],
    respect: ["expression", "help", "privacy", "education", "culture"],
    health: ["health", "environment", "rest"],
    learning: ["education", "culture"],
    culture: ["culture", "expression", "education"],
    expression: ["expression", "culture", "privacy"],
  };
  return map[need];
}

function dutiesForNeed(need: NeedKey): DutyId[] {
  const map: Record<NeedKey, DutyId[]> = {
    livelihood: ["neighbor", "tax", "environment"],
    safety: ["rules", "neighbor", "environment"],
    respect: ["neighbor", "rules"],
    health: ["environment", "neighbor"],
    learning: ["tax", "neighbor"],
    culture: ["neighbor", "rules"],
    expression: ["free", "rules"],
  };
  return map[need];
}

function budgetsForNeed(need: NeedKey): BudgetKey[] {
  const map: Record<NeedKey, BudgetKey[]> = {
    livelihood: ["living"],
    safety: ["safetyEnvironment", "living"],
    respect: ["educationCulture", "living"],
    health: ["safetyEnvironment"],
    learning: ["educationCulture"],
    culture: ["educationCulture"],
    expression: ["educationCulture"],
  };
  return map[need];
}

/** 이 시민이 헌법을 어떻게 바라보는지 실제 선택 조항 이름으로 한 문장 만든다. */
function citizenView(state: NationState, focusNeed: NeedKey): string {
  const { constitution } = state;
  const { rights, decision, budget, duty } = constitution;
  const clauses: string[] = [];

  const right = rightsForNeed(focusNeed).find((id) => rights.includes(id));
  if (right) {
    const article = rights.indexOf(right) === 0 ? "제1조" : "제2조";
    clauses.push(`${article} ${getRightTitle(right)}`);
  }
  clauses.push(`제3조 ${getDecisionTitle(decision)}`);

  const budgetKey = budgetsForNeed(focusNeed).find((key) => budget[key] > 0);
  if (budgetKey) {
    clauses.push(`제4조 예산(${BUDGET_SHORT_LABELS[budgetKey]})`);
  }

  const dutyMatch = dutiesForNeed(focusNeed).find((id) => id === duty);
  if (dutyMatch) {
    clauses.push(`제5조 ${getDutyTitle(dutyMatch)}`);
  }

  const unique = [...new Set(clauses)];
  const chosen = unique.slice(0, 2);
  const joined = chosen.length === 2 ? `${chosen[0]} · ${chosen[1]}` : chosen[0];
  return `${joined} — 이 조항들이 ${NEED_LABELS[focusNeed]}에 힘이 된다고 봐요.`;
}

function makeCitizenEndings(state: NationState): EndingCitizen[] {
  const ordered = createCitizens(state.seed);
  const statesById = new Map(state.citizens.map((entry) => [entry.id, entry]));

  return ordered.map((profile) => {
    const citizenState = statesById.get(profile.id) ?? {
      id: profile.id,
      needs: { ...profile.initial },
    };
    const needs = profile.needs.map((key) => {
      const before = profile.initial[key];
      const after = citizenState.needs[key];
      return { key, before, after, delta: after - before };
    });

    const sorted = [...needs].sort(
      (a, b) => Math.abs(b.delta) - Math.abs(a.delta) || b.after - a.after,
    );
    const focus = sorted[0] ?? needs[0];
    const reflection = needReflection(focus.key, focus.delta);
    const view = citizenView(state, focus.key);

    return {
      id: profile.id,
      name: profile.name,
      role: profile.role,
      story: profile.story,
      worry: profile.worry,
      needs,
      reflection,
      view,
    };
  });
}

function makeScenes(state: NationState, history: EpisodeResult[]): EndingScene[] {
  const scored = history.map((result) => {
    const deltas = result.citizenNeeds.flatMap((entry) =>
      (Object.keys(entry.before) as NeedKey[])
        .filter((key) => entry.before[key] !== entry.after[key])
        .map((key) => Math.abs(entry.after[key] - entry.before[key])),
    );
    const avgMagnitude = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 0;
    const processPull = Math.abs(result.processScore - 65) / 12;
    const budgetPull = Math.abs(result.budgetFit - 0.5) * 2;
    return { result, score: avgMagnitude + processPull + budgetPull };
  });
  const top = [...scored]
    .sort((a, b) => b.score - a.score || a.result.episode - b.result.episode)
    .slice(0, 3)
    .sort((a, b) => a.result.episode - b.result.episode);

  return top.map(({ result }) => {
    let clause: string;
    if (result.processScore < 60 || Math.abs(result.processScore - 65) >= 16) {
      clause = `제3조 ${getDecisionTitle(state.constitution.decision)}`;
    } else if (result.budgetFit < 0.4 || result.budgetFit > 0.82) {
      clause = "제4조 예산";
    } else if (result.matchedRights.length > 0) {
      const right = result.matchedRights[0];
      const article = state.constitution.rights.indexOf(right) === 0 ? "제1조" : "제2조";
      clause = `${article} ${getRightTitle(right)}`;
    } else {
      clause = `제5조 ${getDutyTitle(state.constitution.duty)}`;
    }
    return {
      episode: result.episode,
      title: result.eventTitle,
      clause,
      line: result.sceneLine,
    };
  });
}

function makeStrengths(
  state: NationState,
  history: EpisodeResult[],
  interpretations: Record<MetricKey, string>,
): string[] {
  const sortedMetrics = [...METRIC_KEYS].sort(
    (a, b) => state.indicators[b] - state.indicators[a],
  );
  const topMetric = sortedMetrics[0];
  const strengths: string[] = [
    `${METRIC_LABELS[topMetric]} 지표가 가장 높게 나타났어요(${state.indicators[topMetric]}). ${interpretations[topMetric]}`,
  ];

  const byProcess = [...history].sort((a, b) => b.processScore - a.processScore)[0];
  const byGain = history
    .map((result) => {
      const total = result.citizenNeeds.reduce((sum, entry) => {
        const keys = Object.keys(entry.before) as NeedKey[];
        return (
          sum +
          keys.reduce((inner, key) => inner + Math.max(0, entry.after[key] - entry.before[key]), 0)
        );
      }, 0);
      return { result, total };
    })
    .sort((a, b) => b.total - a.total)[0];

  if (byProcess && byProcess.processScore >= 70) {
    strengths.push(
      `에피소드 ${byProcess.episode} '${byProcess.eventTitle}'에서 과정 만족이 ${byProcess.processScore}점으로 가장 높았어요. 의사결정 방식은 ${getDecisionTitle(state.constitution.decision)}.`,
    );
  } else if (byGain && byGain.total > 0) {
    strengths.push(
      `에피소드 ${byGain.result.episode} '${byGain.result.eventTitle}'에서 시민 필요가 가장 많이 나아졌어요. ${byGain.result.sceneLine}`,
    );
  } else {
    const second = sortedMetrics[1];
    strengths.push(
      `${METRIC_LABELS[second]} 지표가 뒤를 받쳐 주었어요(${state.indicators[second]}). ${interpretations[second]}`,
    );
  }
  return strengths;
}

function makeTensions(
  state: NationState,
  history: EpisodeResult[],
  interpretations: Record<MetricKey, string>,
): string[] {
  const sortedMetrics = [...METRIC_KEYS].sort(
    (a, b) => state.indicators[a] - state.indicators[b],
  );
  const lowMetric = sortedMetrics[0];
  const tensions: string[] = [
    `가장 낮은 지표는 ${METRIC_LABELS[lowMetric]} ${state.indicators[lowMetric]}예요. ${interpretations[lowMetric]}`,
  ];

  const worst = history
    .map((result) => {
      let sum = 0;
      let worstNeed: NeedKey = "respect";
      let worstAverage = 0;
      for (const key of Object.keys(result.citizenNeeds[0]?.before ?? {}) as NeedKey[]) {
        let total = 0;
        let count = 0;
        for (const entry of result.citizenNeeds) {
          const before = entry.before[key];
          const after = entry.after[key];
          if (before !== 50 || after !== 50) {
            total += after - before;
            count += 1;
          }
        }
        if (count > 0) {
          const average = total / count;
          sum += Math.min(0, average);
          if (average < worstAverage) {
            worstAverage = average;
            worstNeed = key;
          }
        }
      }
      return { result, sum, worstNeed, worstAverage };
    })
    .sort((a, b) => a.sum - b.sum || a.result.episode - b.result.episode)[0];

  if (worst && worst.worstAverage <= -1) {
    const { result } = worst;
    let clauseTitle: string;
    if (result.processScore < 60) {
      clauseTitle = `제3조 ${getDecisionTitle(state.constitution.decision)}`;
    } else if (result.budgetFit < 0.4) {
      clauseTitle = "제4조 예산";
    } else if (result.matchedRights.length > 0) {
      clauseTitle = getRightTitle(result.matchedRights[0]);
    } else {
      clauseTitle = `제5조 ${getDutyTitle(state.constitution.duty)}`;
    }
    tensions.push(
      `에피소드 ${result.episode} '${result.eventTitle}'에서 ${NEED_LABELS[worst.worstNeed]} 필요가 평균 ${Math.abs(Math.round(worst.worstAverage))} 내려갔어요. ${clauseTitle}의 긴장이 드러난 장면이에요.`,
    );
  } else {
    const { rights } = state.constitution;
    const right = state.indicators[lowMetric] < 56 ? rights[0] : rights[1] ?? rights[0];
    const card = getRightCard(right);
    tensions.push(`제${rights.indexOf(right) + 1}조 ${card.title}: ${card.tension}`);
  }
  return tensions;
}

export function buildEnding(state: NationState): EndingReport {
  const history = [...state.results].sort((a, b) => a.episode - b.episode);
  const indicators: MetricMap = { ...state.indicators };
  const interpretations = Object.fromEntries(
    METRIC_KEYS.map((metric) => [metric, interpretationFor(metric, indicators[metric])]),
  ) as Record<MetricKey, string>;

  return {
    indicators,
    interpretations,
    history,
    scenes: makeScenes(state, history),
    citizens: makeCitizenEndings(state),
    strengths: makeStrengths(state, history, interpretations),
    tensions: makeTensions(state, history, interpretations),
    questions: REFLECTION_QUESTIONS,
  };
}

/** 에피소드 타임라인에서 쓰는 짧은 라벨. */
export function episodeRangeLabel(episode: EpisodeIndex): string {
  const ranges: Record<EpisodeIndex, string> = {
    1: "1~5일",
    2: "6~10일",
    3: "11~15일",
    4: "16~20일",
    5: "21~25일",
    6: "26~30일",
  };
  return ranges[episode];
}

/** 결과 요약·기록 카드용 대표 문장. */
export function topSceneLine(report: EndingReport): string {
  return report.scenes[0]
    ? `${report.scenes[0].title}: ${report.scenes[0].line}`
    : "아직 완료한 에피소드가 없어요.";
}

export function clauseSummaryLines(state: NationState): { label: string; text: string }[] {
  const { constitution } = state;
  const { rights, decision, budget, duty } = constitution;
  return [
    { label: "제1조", text: `권리 · ${getRightTitle(rights[0])}` },
    { label: "제2조", text: `권리 · ${getRightTitle(rights[1])}` },
    { label: "제3조", text: `의사결정 · ${DECISION_LABELS[decision]}` },
    {
      label: "제4조",
      text: `예산 · ${BUDGET_LABELS.living} ${budget.living} / ${BUDGET_LABELS.educationCulture} ${budget.educationCulture} / ${BUDGET_LABELS.safetyEnvironment} ${budget.safetyEnvironment}`,
    },
    { label: "제5조", text: `책임 · ${getDutyTitle(duty)}` },
  ];
}

export function decisionLabel(id: DecisionId): string {
  return DECISION_LABELS[id];
}
