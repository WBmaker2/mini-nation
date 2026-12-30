import { describe, expect, it } from "vitest";
import { compareNations, compareThreeNations } from "../../src/domain/compare";
import { runFullNation } from "../../src/domain/simulator";
import type { Constitution } from "../../src/domain/types";

const mine: Constitution = {
  seed: 4821,
  rights: ["expression", "education"],
  decision: "majority",
  budget: { living: 4, educationCulture: 6, safetyEnvironment: 2 },
  duty: "neighbor",
};

const friend: Constitution = {
  ...mine,
  rights: ["health", "help"],
  decision: "deliberation",
  budget: { living: 6, educationCulture: 3, safetyEnvironment: 3 },
  duty: "tax",
};

describe("compareNations", () => {
  it("같은 시드의 두 헌법을 지표·시민·장면·조항으로 비교한다", () => {
    const a = runFullNation(4821, mine);
    const b = runFullNation(4821, friend);
    const result = compareNations(a, b);

    expect(result.sameSeed).toBe(true);
    expect(result.sameConstitution).toBe(false);
    expect(result.indicatorRows).toHaveLength(4);
    expect(result.clauseRows).toHaveLength(5);
    expect(result.citizenRows).toHaveLength(6);
    expect(result.sceneRows).toHaveLength(6);
    expect(result.summary.length).toBeGreaterThanOrEqual(2);
    expect(result.summary.join(" ")).toContain("시드");

    for (const row of result.indicatorRows) {
      expect(row.a).toBe(a.indicators[row.key]);
      expect(row.b).toBe(b.indicators[row.key]);
      expect(row.delta).toBe(row.b - row.a);
      if (row.delta !== 0) {
        expect(row.sentence).toContain(String(Math.abs(row.delta)));
      } else {
        expect(row.sentence).toBe("두 헌법의 지표가 같아요.");
      }
    }
    for (const citizen of result.citizenRows) {
      expect(citizen.needs).toHaveLength(3);
      for (const need of citizen.needs) {
        expect(need.delta).toBe(need.b - need.a);
      }
    }
    const decisionRow = result.clauseRows.find((row) => row.slot.includes("의사결정"))!;
    expect(decisionRow.a).toBe("다수결");
    expect(decisionRow.b).toBe("숙의 합의");
    expect(decisionRow.same).toBe(false);
    const budgetRow = result.clauseRows.find((row) => row.slot.includes("예산"))!;
    expect(budgetRow.same).toBe(false);
  });

  it("다른 시드면 sameSeed가 false이고 장면 비교를 제공하지 않는다", () => {
    const a = runFullNation(4821, mine);
    const b = runFullNation(777, friend);
    const result = compareNations(a, b);
    expect(result.sameSeed).toBe(false);
    expect(result.seedA).toBe(4821);
    expect(result.seedB).toBe(777);
    expect(result.sceneRows).toEqual([]);
    expect(result.indicatorRows).toHaveLength(4);
    expect(result.summary.join(" ")).toContain("시드가 달라");
  });

  it("같은 헌법끼리는 모든 지표 차이가 0이고 sameConstitution이 true다", () => {
    const a = runFullNation(4821, mine);
    const b = runFullNation(4821, { ...mine, nationName: "다른 이름" });
    const result = compareNations(a, b);
    expect(result.sameSeed).toBe(true);
    expect(result.sameConstitution).toBe(true);
    expect(result.indicatorRows.every((row) => row.delta === 0)).toBe(true);
    expect(result.summary.join(" ")).toContain("모두 같아요");
  });

  it("조항이 하나만 달라도 차이를 설명한다", () => {
    const a = runFullNation(4821, mine);
    const b = runFullNation(4821, { ...mine, duty: "rules" });
    const result = compareNations(a, b);
    expect(result.summary.join(" ")).toContain("책임");
    expect(result.clauseRows.find((row) => row.slot.includes("책임"))!.same).toBe(false);
  });
});

describe("3개 헌법 비교 보드와 시나리오", () => {
  it("세 헌법의 지표 4개와 조항 5개를 표로 정리한다", () => {
    const a = runFullNation(4821, mine);
    const b = runFullNation(4821, friend);
    const c = runFullNation(4821, {
      ...mine,
      rights: ["connection", "future"],
      decision: "delegation",
      duty: "tax",
    });
    const thirdConstitution: Constitution = {
      ...c.constitution,
      rights: ["connection", "future"],
      decision: "delegation",
      duty: "tax",
    };
    const d = runFullNation(4821, thirdConstitution);
    const board = compareThreeNations(a, b, d);
    expect(board.seedSame).toBe(true);
    expect(board.scenarioSame).toBe(true);
    expect(board.indicatorRows).toHaveLength(4);
    expect(board.clauseRows).toHaveLength(5);
    for (const row of board.indicatorRows) {
      expect(row.values).toEqual([a.indicators[row.key], b.indicators[row.key], d.indicators[row.key]]);
    }
    expect(board.clauseRows[2].values).toEqual(["다수결", "숙의 합의", "시민 투표+대표자 위임"]);
    expect(board.clauseRows[4].values).toEqual(["이웃 돕기", "세금 내기", "세금 내기"]);
    expect(board.commonGaps).toHaveLength(2);
    for (const gap of board.commonGaps) {
      expect(gap.values).toHaveLength(3);
      expect(gap.average).toBe(Math.round((gap.values.reduce((a, b) => a + b, 0) / 3) * 10) / 10);
    }
    expect(board.commonGaps[0].average).toBeLessThanOrEqual(board.commonGaps[1].average);
    void c;
  });

  it("시나리오가 다르면 같은 시드라도 사건 비교를 숨기고 안내한다", () => {
    const a = runFullNation(4821, mine);
    const b = runFullNation(4821, { ...friend, scenario: "rebuild" });
    const result = compareNations(a, b);
    expect(result.sameSeed).toBe(true);
    expect(result.sameScenario).toBe(false);
    expect(result.sceneRows).toEqual([]);
    expect(result.summary.join(" ")).toContain("시나리오");
    const c = runFullNation(777, { ...friend, scenario: "rebuild" });
    expect(compareNations(a, c).sameScenario).toBe(false);
  });
});
