import { describe, expect, it } from "vitest";
import { BALANCE } from "../../src/data/balance";
import { createCitizens } from "../../src/domain/citizens";
import { EVENTS_BY_SCENARIO } from "../../src/data/events";
import {
  advanceEpisode,
  applyEpisodeResult,
  computeIndicators,
  createNation,
  pickEvent,
  runFullNation,
  simulateEpisode,
} from "../../src/domain/simulator";
import type { Constitution, EpisodeIndex, NationState, ScenarioId } from "../../src/domain/types";
import { METRIC_KEYS, NEED_KEYS, SCENARIO_IDS } from "../../src/domain/types";

const constitution: Constitution = {
  seed: 4821,
  rights: ["expression", "education"],
  decision: "majority",
  budget: { living: 4, educationCulture: 6, safetyEnvironment: 2 },
  duty: "neighbor",
};

function runAll(state: NationState): NationState {
  let current = state;
  for (let episode = 1; episode <= 6; episode += 1) {
    const event = pickEvent(current.seed, episode as EpisodeIndex);
    const result = simulateEpisode(current, event);
    current = applyEpisodeResult(current, result);
    if (episode < 6) current = advanceEpisode(current);
  }
  return current;
}

function allNumbersInRange(state: NationState): boolean {
  const values: number[] = [...METRIC_KEYS.map((key) => state.indicators[key])];
  for (const citizen of state.citizens) {
    for (const need of NEED_KEYS) values.push(citizen.needs[need]);
  }
  return values.every((value) => Number.isFinite(value) && value >= 0 && value <= 100 && Number.isInteger(value));
}

describe("createNation / pickEvent", () => {
  it("시드와 헌법으로 6명의 시민과 초기 지표를 만든다", () => {
    const nation = createNation(4821, constitution, { nationName: "미리내 나라" });
    expect(nation.citizens).toHaveLength(6);
    expect(nation.nationName).toBe("미리내 나라");
    expect(nation.episodeIndex).toBe(1);
    expect(nation.results).toEqual([]);
    expect(allNumbersInRange(nation)).toBe(true);
    expect(nation.indicators).toEqual(computeIndicators(nation));
  });

  it("사건은 시드와 에피소드로만 정해지고 헌법이 달라도 같은 시드면 같다", () => {
    for (let episode = 1; episode <= 6; episode += 1) {
      const a = pickEvent(4821, episode as EpisodeIndex);
      const b = pickEvent(4821, episode as EpisodeIndex);
      expect(a.id).toBe(b.id);
      expect(a.episode).toBe(episode);
      expect(pickEvent(4821, episode as EpisodeIndex)).toEqual(pickEvent(4821, episode as EpisodeIndex));
    }
    const events = new Set(
      ([1, 2, 3, 4, 5, 6] as EpisodeIndex[]).map((episode) => pickEvent(4821, episode).id),
    );
    expect(events.size).toBe(6);
  });
});

describe("simulateEpisode", () => {
  it("6개 에피소드를 순차 진행하고 모든 값이 0~100 정수이며 NaN이 없다", () => {
    let state = createNation(4821, constitution);
    for (let episode = 1; episode <= 6; episode += 1) {
      const event = pickEvent(state.seed, episode as EpisodeIndex);
      const before = structuredClone(state);
      const result = simulateEpisode(state, event);
      // 순수 함수: 원본 상태를 바꾸지 않는다.
      expect(state).toEqual(before);
      expect(result.episode).toBe(episode);
      expect(result.explanations.length).toBeGreaterThanOrEqual(2);
      expect(result.explanations.length).toBeLessThanOrEqual(3);
      expect(result.reactions.length).toBeGreaterThanOrEqual(2);
      expect(result.reactions.length).toBeLessThanOrEqual(3);
      expect(new Set(result.reactions.map((reaction) => reaction.citizenId)).size).toBe(result.reactions.length);
      expect(result.sceneLine.length).toBeGreaterThan(5);
      expect(result.processScore).toBeGreaterThanOrEqual(0);
      expect(result.processScore).toBeLessThanOrEqual(100);
      expect(result.budgetFit).toBeGreaterThanOrEqual(0);
      expect(result.budgetFit).toBeLessThanOrEqual(1);
      for (const metric of METRIC_KEYS) {
        expect(Number.isInteger(result.afterIndicators[metric])).toBe(true);
        expect(result.afterIndicators[metric]).toBeGreaterThanOrEqual(0);
        expect(result.afterIndicators[metric]).toBeLessThanOrEqual(100);
      }
      state = applyEpisodeResult(state, result);
      expect(state.results).toHaveLength(episode);
      expect(allNumbersInRange(state)).toBe(true);
      if (episode < 6) state = advanceEpisode(state);
    }
    expect(state.results).toHaveLength(6);
    expect(advanceEpisode(state).completed).toBe(true);
  });

  it("같은 시드·헌법이면 여러 번 실행해도 완전히 같은 결과가 나온다", () => {
    const a = runAll(createNation(777, constitution));
    const b = runAll(createNation(777, constitution));
    expect(a.results).toEqual(b.results);
    expect(a.indicators).toEqual(b.indicators);
    expect(a.citizens).toEqual(b.citizens);
    expect(runFullNation(777, constitution).results).toEqual(a.results);
  });

  it("과정 만족과 결과가 의사결정 방식에 따라 달라진다", () => {
    const urgentSeed = Array.from({ length: 200 }, (_, index) => index).find(
      (seed) => pickEvent(seed, 2).context === "urgent",
    ) as number;
    const base = createNation(urgentSeed, constitution);
    const event = pickEvent(urgentSeed, 2);

    const majority = simulateEpisode(
      { ...base, episodeIndex: 2 },
      event,
    );
    const deliberation = simulateEpisode(
      { ...base, episodeIndex: 2, constitution: { ...constitution, decision: "deliberation" } },
      event,
    );
    const lottery = simulateEpisode(
      { ...base, episodeIndex: 2, constitution: { ...constitution, decision: "lottery" } },
      event,
    );
    expect(event.context).toBe("urgent");
    expect(majority.processScore).not.toBe(deliberation.processScore);
    expect(majority.processScore).toBeGreaterThan(deliberation.processScore);
    expect(majority.explanations[0]).not.toEqual(deliberation.explanations[0]);
    expect(majority.afterIndicators).not.toEqual(lottery.afterIndicators);
    expect(majority.process).toBe("fast");
    expect(deliberation.process).toBe("deliberate");
    expect(lottery.process).toBe("lottery");
  });

  it("예산 비율이 사건의 필요 변화와 지표에 영향을 준다", () => {
    const seed = Array.from({ length: 200 }, (_, index) => index).find(
      (candidate) => pickEvent(candidate, 2).id === "e2-rain",
    ) as number;
    const event = pickEvent(seed, 2);
    expect(event.id).toBe("e2-rain");

    const lowSafety = createNation(seed, {
      ...constitution,
      budget: { living: 6, educationCulture: 6, safetyEnvironment: 0 },
      rights: ["expression", "education"],
    });
    const highSafety = createNation(seed, {
      ...constitution,
      budget: { living: 0, educationCulture: 0, safetyEnvironment: 12 },
      rights: ["expression", "education"],
    });
    const low = simulateEpisode({ ...lowSafety, episodeIndex: 2 }, event);
    const high = simulateEpisode({ ...highSafety, episodeIndex: 2 }, event);
    expect(low.budgetFit).toBeCloseTo(0.5, 5);
    expect(high.budgetFit).toBe(1);
    const lowSafetyNeed = low.citizenNeeds.find((entry) => entry.id === "c1")!;
    const highSafetyNeed = high.citizenNeeds.find((entry) => entry.id === "c1")!;
    expect(highSafetyNeed.after.safety).toBeGreaterThan(lowSafetyNeed.after.safety);
    expect(high.explanations[1]).not.toEqual(low.explanations[1]);
  });

  it("권리 조항이 필요와 지표에 실제로 반영된다", () => {
    const seed = Array.from({ length: 200 }, (_, index) => index).find(
      (candidate) => pickEvent(candidate, 3).id === "e3-work",
    ) as number;
    const event = pickEvent(seed, 3);
    expect(event.themes).toContain("help");
    const base = createNation(seed, {
      ...constitution,
      rights: ["rest", "education"],
      decision: "deliberation",
    });
    const withHelp = createNation(seed, {
      ...constitution,
      rights: ["rest", "help"],
      decision: "deliberation",
    });
    const a = simulateEpisode({ ...base, episodeIndex: 3 }, event);
    const b = simulateEpisode({ ...withHelp, episodeIndex: 3 }, event);
    expect(a.citizenNeeds).not.toEqual(b.citizenNeeds);
    expect(a.explanations.join(" ")).not.toEqual(b.explanations.join(" "));
    expect(b.explanations.join(" ")).toContain("도움을 요청할 권리");
  });

  it("적용된 결과는 같은 에피소드를 중복 저장하지 않는다", () => {
    const nation = createNation(10, constitution);
    const result = simulateEpisode(nation, pickEvent(10, 1));
    const once = applyEpisodeResult(nation, result);
    const twice = applyEpisodeResult(once, result);
    expect(twice.results).toHaveLength(1);
    expect(twice.citizens).toEqual(once.citizens);
  });
});

describe("지표 계산", () => {
  it("지표는 시민 필요 기본값과 공개 계수표 보정으로 계산된다", () => {
    const nation = createNation(123, constitution);
    const expected = computeIndicators(nation);
    expect(nation.indicators).toEqual(expected);
    // 과정 점수가 쌓이면 참여 지표의 과정 보정이 달라진다.
    const withProcess = computeIndicators({
      ...nation,
      results: [
        {
          ...simulateEpisode(nation, pickEvent(123, 1)),
          processScore: 100,
        },
      ],
    });
    expect(withProcess.participation).toBeGreaterThanOrEqual(expected.participation);
  });

  it("모든 필요한 가중치가 계수표에 공개되어 있다", () => {
    const totalConstants = Object.values(BALANCE.constants).every((value) => typeof value === "number");
    expect(totalConstants).toBe(true);
    expect(BALANCE.dutyMetricEffects.free.freedom).toBeGreaterThan(0);
    expect(BALANCE.rightMetricEffects.education.equality).toBeGreaterThan(0);
  });

  it("시민 생성은 지표 계산에 쓰는 활성 필요 3개만 사용한다", () => {
    const nation = createNation(55, constitution);
    const citizens = createCitizens(55);
    expect(citizens.map((citizen) => citizen.id).sort()).toEqual(
      nation.citizens.map((citizen) => citizen.id).sort(),
    );
  });
});

describe("Phase 4: 시나리오 팩·대표자 위임", () => {
  it("시나리오마다 다른 사건 풀을 쓰고, 같은 시드·시나리오면 같은 사건이 나온다", () => {
    const idsByScenario = new Map<ScenarioId, string[]>();
    for (const scenario of SCENARIO_IDS) {
      const ids = ([1, 2, 3, 4, 5, 6] as EpisodeIndex[]).map(
        (episode) => pickEvent(4821, episode, scenario).id,
      );
      expect(new Set(ids).size).toBe(6);
      for (const [index, id] of ids.entries()) {
        const event = pickEvent(4821, (index + 1) as EpisodeIndex, scenario);
        expect(EVENTS_BY_SCENARIO[scenario][(index + 1) as EpisodeIndex].some((entry) => entry.id === id)).toBe(true);
        expect(event.id).toBe(id);
      }
      idsByScenario.set(scenario, ids);
    }
    expect(idsByScenario.get("base")).not.toEqual(idsByScenario.get("rebuild"));
    expect(idsByScenario.get("rebuild")).not.toEqual(idsByScenario.get("newtech"));
    // 기본 시나리오의 사건 선택은 기존 코드와 호환된다.
    expect(idsByScenario.get("base")).toEqual(
      ([1, 2, 3, 4, 5, 6] as EpisodeIndex[]).map((episode) => pickEvent(4821, episode).id),
    );
  });

  it.each(SCENARIO_IDS)("시나리오 %s에서 6개 에피소드를 끝까지 계산한다", (scenario) => {
    const scenarioConstitution: Constitution = {
      ...constitution,
      decision: "delegation",
      rights: ["connection", "future"],
      scenario,
    };
    const state = runFullNation(4821, scenarioConstitution);
    expect(state.scenario).toBe(scenario);
    expect(state.results).toHaveLength(6);
    expect(allNumbersInRange(state)).toBe(true);
    expect(state.results.every((result) => result.eventId.length > 0)).toBe(true);
    const other = runFullNation(4821, { ...scenarioConstitution, scenario });
    expect(other.results).toEqual(state.results);
  });

  it("시민 투표+대표자 위임은 과정 점수와 설명이 다른 방식과 다르며 긴장 상황도 있다", () => {
    const draft = createNation(4821, { ...constitution, decision: "delegation" });
    expect(draft.results).toEqual([]);
    const urgent = simulateEpisode(
      { ...draft, episodeIndex: 2 },
      pickEvent(4821, 2, "base"),
    );
    expect(urgent.process).toBe("delegated");
    expect(urgent.processScore).toBe(BALANCE.decisionProcessFit.urgent.delegation);
    expect(urgent.explanations[0]).toContain("시민 투표+대표자 위임");
    const scores = Object.values(BALANCE.decisionProcessFit).map((row) => row.delegation);
    expect(Math.max(...scores)).toBeGreaterThanOrEqual(75);
    expect(Math.min(...scores)).toBeLessThanOrEqual(60);
  });
});

describe("기여도 분해", () => {
  it("필요 변화를 사건 압력·예산·권리·의무·의사결정 기여도로 나누고 합이 총 변화와 맞는다", () => {
    const seed = Array.from({ length: 200 }, (_, index) => index).find(
      (candidate) => pickEvent(candidate, 2).id === "e2-rain",
    ) as number;
    const event = pickEvent(seed, 2);
    const state = createNation(seed, {
      ...constitution,
      budget: { living: 4, educationCulture: 4, safetyEnvironment: 4 },
    });
    const result = simulateEpisode(state, event);
    expect(result.breakdown).toBeDefined();
    expect(result.breakdown!.length).toBe(18);
    for (const row of result.breakdown!) {
      const sum = row.event + row.budget + row.rights + row.duty + row.decision;
      expect(Math.abs(sum - row.total), `${row.need} 합계`).toBeLessThanOrEqual(1);
    }
    // 부정적인 사건 압력에서 예산 몫은 완화 요인이므로 +(플러스)로 나타난다.
    const safety = result.breakdown!.filter((row) => row.need === "safety");
    expect(safety.length).toBeGreaterThan(0);
    expect(safety.every((row) => row.event < 0 && row.budget > 0)).toBe(true);
    // 다른 기여 요소가 모두 0이면 총 변화는 반올림한 합과 같다.
    const totalSum = safety.reduce((sum, row) => sum + row.event + row.budget + row.rights + row.duty + row.decision, 0);
    const totalActual = safety.reduce((sum, row) => sum + row.total, 0);
    expect(Math.abs(totalSum - totalActual)).toBeLessThanOrEqual(safety.length);
  });
});
