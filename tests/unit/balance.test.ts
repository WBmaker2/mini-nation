import { describe, expect, it } from "vitest";
import { BALANCE } from "../../src/data/balance";
import { ALL_DECISION_CARDS, ALL_DUTY_CARDS, ALL_RIGHT_CARDS } from "../../src/data/cards";
import { runFullNation } from "../../src/domain/simulator";
import type {
  BudgetKey,
  Constitution,
  DecisionId,
  DutyId,
  MetricKey,
  RightId,
} from "../../src/domain/types";
import { DECISION_IDS, DUTY_IDS, METRIC_KEYS, RIGHT_IDS } from "../../src/domain/types";

function budgetOf(living: number, educationCulture: number, safetyEnvironment: number): Record<BudgetKey, number> {
  return { living, educationCulture, safetyEnvironment };
}

function combos(): Constitution[] {
  const budgets = [
    budgetOf(4, 4, 4),
    budgetOf(3, 6, 3),
    budgetOf(6, 3, 3),
    budgetOf(12, 0, 0),
    budgetOf(0, 12, 0),
    budgetOf(0, 0, 12),
    budgetOf(6, 6, 0),
    budgetOf(0, 6, 6),
    budgetOf(6, 0, 6),
    budgetOf(2, 8, 2),
    budgetOf(2, 2, 8),
    budgetOf(8, 2, 2),
  ];
  const list: Constitution[] = [];

  // 경계 조합: 모든 권리 쌍(12개 중 2개=66) × 의사결정 4종 × 예산 12종 × 의무 5종 = 15,840개를 모두 돌린다.
  // (순수 함수라 빠르며, 숨은 정답 조합이 없는지 전수에 가깝게 확인한다.)
  for (let i = 0; i < RIGHT_IDS.length; i += 1) {
    for (let j = i + 1; j < RIGHT_IDS.length; j += 1) {
      for (const decision of DECISION_IDS) {
        for (const budget of budgets) {
          for (const duty of DUTY_IDS) {
            list.push({
              seed: 4821,
              rights: [RIGHT_IDS[i], RIGHT_IDS[j]],
              decision,
              budget,
              duty,
            });
          }
        }
      }
    }
  }
  return list;
}

describe("균형 검증", () => {
  it("가능한 조합 15,840개에서 지표가 0~100이고 4지표 90 이상 독식이 없다", () => {
    const constitutions = combos();
    const metricMin: Record<MetricKey, number> = { freedom: 100, equality: 100, security: 100, participation: 100 };
    const metricMax: Record<MetricKey, number> = { freedom: 0, equality: 0, security: 0, participation: 0 };
    let bestSum = 0;

    for (const constitution of constitutions) {
      const nation = runFullNation(4821, constitution);
      expect(nation.results).toHaveLength(6);
      expect(Number.isFinite(nation.indicators.freedom)).toBe(true);
      expect(Number.isFinite(nation.indicators.equality)).toBe(true);
      expect(Number.isFinite(nation.indicators.security)).toBe(true);
      expect(Number.isFinite(nation.indicators.participation)).toBe(true);

      for (const metric of METRIC_KEYS) {
        const value = nation.indicators[metric];
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(100);
        metricMin[metric] = Math.min(metricMin[metric], value);
        metricMax[metric] = Math.max(metricMax[metric], value);
      }
      const values = METRIC_KEYS.map((metric) => nation.indicators[metric]);
      expect(values.every((value) => value >= 90)).toBe(false);
      bestSum = Math.max(bestSum, values.reduce((a, b) => a + b, 0));
    }

    // 어느 지표도 항상 높거나 항상 낮게 고정되지 않는다.
    for (const metric of METRIC_KEYS) {
      expect(metricMax[metric] - metricMin[metric], `${metric} 범위`).toBeGreaterThanOrEqual(10);
      expect(metricMax[metric], `${metric} 최댓값`).toBeGreaterThanOrEqual(60);
      expect(metricMin[metric], `${metric} 최솟값`).toBeLessThanOrEqual(58);
    }
    // 단일 점수 합도 90×4에 가까운 조합이 없다.
    expect(bestSum).toBeLessThan(360);
  }, 30_000);

  it("모든 권리·의무는 긍정 효과와 긴장 문구를 함께 가진다", () => {
    for (const right of RIGHT_IDS) {
      const needBest = Math.max(...Object.values(BALANCE.rightNeedEffects[right]));
      const metricBest = Math.max(...Object.values(BALANCE.rightMetricEffects[right]));
      expect(needBest, `권리 ${right} 필요 효과`).toBeGreaterThan(0);
      expect(metricBest, `권리 ${right} 지표 효과`).toBeGreaterThan(0);
      const card = ALL_RIGHT_CARDS.find((entry) => entry.id === right)!;
      expect(card.hope.length).toBeGreaterThan(5);
      expect(card.tension.length).toBeGreaterThan(5);
    }
    for (const duty of DUTY_IDS) {
      const needBest = Math.max(...Object.values(BALANCE.dutyNeedEffects[duty]));
      const metricBest = Math.max(...Object.values(BALANCE.dutyMetricEffects[duty]));
      expect(needBest, `의무 ${duty} 필요 효과`).toBeGreaterThan(0);
      expect(metricBest, `의무 ${duty} 지표 효과`).toBeGreaterThan(0);
      const card = ALL_DUTY_CARDS.find((entry) => entry.id === duty)!;
      expect(card.hope.length).toBeGreaterThan(5);
      expect(card.tension.length).toBeGreaterThan(5);
    }
    for (const decision of DECISION_IDS) {
      const card = ALL_DECISION_CARDS.find((entry) => entry.id === decision)!;
      expect(card.hope.length).toBeGreaterThan(5);
      expect(card.tension.length).toBeGreaterThan(5);
    }
  });

  it("모든 의사결정 방식은 어떤 상황에서 장점이, 어떤 상황에서 긴장이 드러난다", () => {
    const contexts = ["routine", "urgent", "minority", "expert"] as const;
    for (const decision of DECISION_IDS) {
      const scores = contexts.map((context) => BALANCE.decisionProcessFit[context][decision]);
      expect(Math.max(...scores), `${decision} 장점`).toBeGreaterThanOrEqual(75);
      expect(Math.min(...scores), `${decision} 긴장`).toBeLessThanOrEqual(60);
    }
  });

  it("권리·의무·의사결정을 바꾸면 같은 시드에서도 결과가 달라진다", () => {
    const base: Constitution = {
      seed: 4821,
      rights: ["expression", "education"],
      decision: "majority",
      budget: budgetOf(4, 4, 4),
      duty: "tax",
    };
    const baseNation = runFullNation(4821, base);
    const variants: { label: string; constitution: Constitution }[] = [
      {
        label: "권리",
        constitution: { ...base, rights: ["health", "help"] as [RightId, RightId] },
      },
      {
        label: "의사결정",
        constitution: { ...base, decision: "deliberation" as DecisionId },
      },
      {
        label: "예산",
        constitution: { ...base, budget: budgetOf(0, 0, 12) },
      },
      {
        label: "의무",
        constitution: { ...base, duty: "free" as DutyId },
      },
    ];
    for (const variant of variants) {
      const other = runFullNation(4821, variant.constitution);
      const changed =
        JSON.stringify(other.indicators) !== JSON.stringify(baseNation.indicators) ||
        JSON.stringify(other.citizens) !== JSON.stringify(baseNation.citizens);
      expect(changed, `${variant.label} 변경이 결과를 바꿔야 해요`).toBe(true);
    }
  });
});
