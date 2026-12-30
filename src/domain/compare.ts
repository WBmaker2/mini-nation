import { getDutyTitle, getRightTitle } from "../data/cards";
import {
  BUDGET_LABELS,
  BUDGET_SHORT_LABELS,
  DECISION_LABELS,
  METRIC_LABELS,
  NEED_LABELS,
} from "../data/labels";
import { createCitizens, citizenProfileMap } from "./citizens";
import { encodeConstitution } from "./constitution";
import { clauseSummaryLines } from "./ending";
import type {
  BudgetKey,
  CompareCitizenRow,
  CompareClauseRow,
  CompareIndicatorRow,
  CompareResult,
  CompareSceneRow,
  NationState,
  ThreeWayBoard,
} from "./types";
import { BUDGET_KEYS, METRIC_KEYS, NEED_KEYS } from "./types";

function compareIndicators(a: NationState, b: NationState): CompareIndicatorRow[] {
  return METRIC_KEYS.map((key) => {
    const av = a.indicators[key];
    const bv = b.indicators[key];
    const delta = bv - av;
    const sentence =
      delta === 0
        ? "두 헌법의 지표가 같아요."
        : delta > 0
          ? `친구 헌법이 ${Math.abs(delta)} 높아요.`
          : `내 헌법이 ${Math.abs(delta)} 높아요.`;
    return { key, label: METRIC_LABELS[key], a: av, b: bv, delta, sentence };
  });
}

function compareCitizens(a: NationState, b: NationState): CompareCitizenRow[] {
  const ordered = createCitizens(a.seed);
  const profiles = citizenProfileMap(ordered);
  const aStates = new Map(a.citizens.map((entry) => [entry.id, entry]));
  const bStates = new Map(b.citizens.map((entry) => [entry.id, entry]));

  return ordered.map((profile) => {
    const aState = aStates.get(profile.id);
    const bState = bStates.get(profile.id);
    const needs = profile.needs.map((key) => {
      const av = aState?.needs[key] ?? 50;
      const bv = bState?.needs[key] ?? 50;
      return { key, a: av, b: bv, delta: bv - av };
    });
    const averageA = needs.reduce((sum, entry) => sum + entry.a, 0) / needs.length;
    const averageB = needs.reduce((sum, entry) => sum + entry.b, 0) / needs.length;
    return {
      id: profile.id,
      name: profiles[profile.id].name,
      role: profiles[profile.id].role,
      needs,
      averageA,
      averageB,
    };
  });
}

function compareClauses(a: NationState, b: NationState): CompareClauseRow[] {
  const ca = a.constitution;
  const cb = b.constitution;
  const rows: CompareClauseRow[] = [
    {
      slot: "제1조 · 권리",
      a: getRightTitle(ca.rights[0]),
      b: getRightTitle(cb.rights[0]),
      same: ca.rights[0] === cb.rights[0],
    },
    {
      slot: "제2조 · 권리",
      a: getRightTitle(ca.rights[1]),
      b: getRightTitle(cb.rights[1]),
      same: ca.rights[1] === cb.rights[1],
    },
    {
      slot: "제3조 · 의사결정",
      a: DECISION_LABELS[ca.decision],
      b: DECISION_LABELS[cb.decision],
      same: ca.decision === cb.decision,
    },
    {
      slot: "제4조 · 예산",
      a: `생활 ${ca.budget.living} · 교육·문화 ${ca.budget.educationCulture} · 안전·환경 ${ca.budget.safetyEnvironment}`,
      b: `생활 ${cb.budget.living} · 교육·문화 ${cb.budget.educationCulture} · 안전·환경 ${cb.budget.safetyEnvironment}`,
      same: BUDGET_KEYS.every((key) => ca.budget[key] === cb.budget[key]),
    },
    {
      slot: "제5조 · 책임",
      a: getDutyTitle(ca.duty),
      b: getDutyTitle(cb.duty),
      same: ca.duty === cb.duty,
    },
  ];
  return rows;
}

function compareScenes(a: NationState, b: NationState): CompareSceneRow[] {
  const rows: CompareSceneRow[] = [];
  for (let episode = 1; episode <= 6; episode += 1) {
    const aResult = a.results.find((entry) => entry.episode === episode);
    const bResult = b.results.find((entry) => entry.episode === episode);
    if (!aResult || !bResult) continue;
    rows.push({
      episode: aResult.episode,
      title: aResult.eventTitle,
      a: aResult.sceneLine,
      b: bResult.sceneLine,
    });
  }
  return rows;
}

function budgetBiggestDifference(a: NationState, b: NationState): BudgetKey {
  let best: BudgetKey = "living";
  let bestDiff = -1;
  for (const key of BUDGET_KEYS) {
    const diff = Math.abs(a.constitution.budget[key] - b.constitution.budget[key]);
    if (diff > bestDiff) {
      bestDiff = diff;
      best = key;
    }
  }
  return best;
}

function makeSummary(
  a: NationState,
  b: NationState,
  sameSeed: boolean,
  sameScenario: boolean,
  sameConstitution: boolean,
  indicators: CompareIndicatorRow[],
  citizens: CompareCitizenRow[],
): string[] {
  const comparableEvents = sameSeed && sameScenario;
  if (sameConstitution) {
    return [
      "두 헌법은 조항과 예산이 모두 같아요. 같은 시드·시나리오라면 시민과 결과도 똑같이 나와요.",
      comparableEvents
        ? "다른 헌법과 비교하려면 코드를 바꾸거나 친구 기록을 골라 주세요."
        : "시드나 시나리오가 달라 사건이 조금 달라질 수 있지만, 지표는 거의 비슷하게 나와요.",
    ];
  }

  const summary: string[] = [];
  const sortedDiffs = [...indicators].sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
  const biggest = sortedDiffs[0];
  if (biggest && biggest.delta !== 0) {
    const who = biggest.delta > 0 ? "친구 헌법" : "내 헌법";
    summary.push(
      `가장 큰 지표 차이는 ${biggest.label}이에요. ${who}이 ${Math.abs(biggest.delta)}점 높게 나왔어요.`,
    );
  }

  const clauseBits: string[] = [];
  const ca = a.constitution;
  const cb = b.constitution;
  if (ca.decision !== cb.decision) {
    clauseBits.push(
      `의사결정은 ${DECISION_LABELS[ca.decision]} 대 ${DECISION_LABELS[cb.decision]}로 갈렸어요`,
    );
  }
  if (ca.duty !== cb.duty) {
    clauseBits.push(`책임은 ${getDutyTitle(ca.duty)} 대 ${getDutyTitle(cb.duty)}로 달라요`);
  }
  const rightsA = [...ca.rights].sort().join(",");
  const rightsB = [...cb.rights].sort().join(",");
  if (rightsA !== rightsB) {
    clauseBits.push("권리 2조의 구성도 달라요");
  }
  const budgetKey = budgetBiggestDifference(a, b);
  if (ca.budget[budgetKey] !== cb.budget[budgetKey]) {
    clauseBits.push(
      `예산은 ${BUDGET_SHORT_LABELS[budgetKey]}에서 ${ca.budget[budgetKey]}칸과 ${cb.budget[budgetKey]}칸으로 가장 크게 갈렸어요`,
    );
  }
  if (clauseBits.length > 0) {
    summary.push(`조항을 보면, ${clauseBits.join(". ")}.`);
  }

  if (comparableEvents) {
    const topCitizen = [...citizens].sort(
      (x, y) => Math.abs(y.averageB - y.averageA) - Math.abs(x.averageA - x.averageB),
    )[0];
    if (topCitizen && Math.abs(topCitizen.averageB - topCitizen.averageA) >= 3) {
      summary.push(
        `같은 시드의 같은 시민·사건에서 출발했어요. ${topCitizen.name}의 평균 필요는 내 헌법 ${Math.round(topCitizen.averageA)}점, 친구 헌법 ${Math.round(topCitizen.averageB)}점으로 갈렸어요.`,
      );
    } else {
      summary.push("같은 시드의 같은 시민과 사건에서 출발했으므로 지표 차이는 헌법 선택의 차이에서 나왔어요.");
    }
  } else if (sameSeed && !sameScenario) {
    summary.push(
      "시드는 같지만 시나리오 팩이 달라 사건이 달라요. 지표 차이만 참고하고, 같은 시나리오로 다시 실행해 보세요.",
    );
  } else {
    summary.push(
      `시드가 달라 사건이 조금 달라요(${a.seed} vs ${b.seed}). 지표 차이만 참고하고, 같은 시드로 다시 실행해 보세요.`,
    );
  }
  return summary.slice(0, 3);
}

export function compareNations(a: NationState, b: NationState): CompareResult {
  const sameSeed = a.seed === b.seed;
  const sameScenario = a.scenario === b.scenario;
  const sameConstitution =
    sameSeed &&
    sameScenario &&
    encodeConstitution(a.constitution) === encodeConstitution(b.constitution);
  const indicatorRows = compareIndicators(a, b);
  const citizenRows = compareCitizens(a, b);
  const clauseRows = compareClauses(a, b);
  const sceneRows = sameSeed && sameScenario ? compareScenes(a, b) : [];
  const summary = makeSummary(
    a,
    b,
    sameSeed,
    sameScenario,
    sameConstitution,
    indicatorRows,
    citizenRows,
  );

  return {
    sameSeed,
    sameScenario,
    sameConstitution,
    seedA: a.seed,
    seedB: b.seed,
    indicatorRows,
    citizenRows,
    clauseRows,
    sceneRows,
    summary,
  };
}

/** 세 헌법을 지표·조항 두 표로 나란히 비교하는 3개 비교 보드. */
export function compareThreeNations(a: NationState, b: NationState, c: NationState): ThreeWayBoard {
  const toSlotValues = (states: NationState[], read: (state: NationState) => string): string[] =>
    states.map(read);
  const clauseReaders: { slot: string; read: (state: NationState) => string }[] = [
    { slot: "제1조 · 권리", read: (state) => getRightTitle(state.constitution.rights[0]) },
    { slot: "제2조 · 권리", read: (state) => getRightTitle(state.constitution.rights[1]) },
    { slot: "제3조 · 의사결정", read: (state) => DECISION_LABELS[state.constitution.decision] },
    {
      slot: "제4조 · 예산",
      read: (state) =>
        `생활 ${state.constitution.budget.living} · 교육·문화 ${state.constitution.budget.educationCulture} · 안전·환경 ${state.constitution.budget.safetyEnvironment}`,
    },
    { slot: "제5조 · 책임", read: (state) => getDutyTitle(state.constitution.duty) },
  ];
  const states = [a, b, c];
  const needAverage = (state: NationState, need: (typeof NEED_KEYS)[number]): number => {
    const profiles = citizenProfileMap(createCitizens(state.seed));
    const active = state.citizens.filter((citizen) => profiles[citizen.id]?.needs.includes(need));
    const list = active.length > 0 ? active : state.citizens;
    return Math.round(list.reduce((sum, citizen) => sum + citizen.needs[need], 0) / list.length);
  };
  const commonGaps = NEED_KEYS.map((key) => {
    const values = states.map((state) => needAverage(state, key));
    return {
      key,
      label: NEED_LABELS[key],
      values,
      average: Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10,
    };
  })
    .sort((x, y) => x.average - y.average || x.label.localeCompare(y.label, "ko"))
    .slice(0, 2);
  return {
    scenarioSame: a.scenario === b.scenario && b.scenario === c.scenario,
    seedSame: a.seed === b.seed && b.seed === c.seed,
    indicatorRows: METRIC_KEYS.map((key) => ({
      key,
      label: METRIC_LABELS[key],
      values: states.map((state) => state.indicators[key]),
    })),
    clauseRows: clauseReaders.map(({ slot, read }) => ({
      slot,
      values: toSlotValues(states, read),
    })),
    commonGaps,
  };
}

export function clauseDiffText(row: CompareClauseRow): string {
  return row.same ? "같아요" : `${row.a} → ${row.b}`;
}

export function budgetText(budget: Record<BudgetKey, number>): string {
  return BUDGET_KEYS.map((key) => `${BUDGET_LABELS[key]} ${budget[key]}칸`).join(" · ");
}

export function compareSeedNotice(result: CompareResult): string {
  return result.sameSeed
    ? `같은 시드 ${result.seedA}로 비교했어요.`
    : `시드가 달라 사건이 조금 달라요. 내 시드 ${result.seedA}, 친구 시드 ${result.seedB}.`;
}

export function clauseLinesForPrint(state: NationState): { label: string; text: string }[] {
  return clauseSummaryLines(state);
}
