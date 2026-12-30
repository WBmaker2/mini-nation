import { describe, expect, it } from "vitest";
import { createCitizenStates, createCitizens } from "../../src/domain/citizens";
import { CITIZEN_IDS, NEED_KEYS } from "../../src/domain/types";

describe("createCitizens", () => {
  it("같은 시드면 순서·이름·초기 필요·민감도가 모두 같다", () => {
    const a = createCitizens(4821);
    const b = createCitizens(4821);
    expect(a).toEqual(b);
    expect(a).toHaveLength(6);
  });

  it("다른 시드면 초기 필요나 민감도, 또는 배치가 달라진다", () => {
    const a = createCitizens(4821);
    const b = createCitizens(4822);
    expect(a).not.toEqual(b);
  });

  it("시민 6명의 ID·이름이 모두 다르고 활성 필요가 3개다", () => {
    for (const seed of [0, 1, 4821, 999999]) {
      const citizens = createCitizens(seed);
      expect(citizens.map((citizen) => citizen.id).sort()).toEqual([...CITIZEN_IDS].sort());
      expect(new Set(citizens.map((citizen) => citizen.name)).size).toBe(6);
      for (const citizen of citizens) {
        expect(citizen.needs).toHaveLength(3);
        expect(new Set(citizen.needs).size).toBe(3);
        for (const need of citizen.needs) {
          expect(NEED_KEYS).toContain(need);
          expect(citizen.initial[need]).toBeGreaterThanOrEqual(40);
          expect(citizen.initial[need]).toBeLessThanOrEqual(65);
          const sens = citizen.sensitivities[need] ?? 0;
          expect(sens).toBeGreaterThanOrEqual(0.8);
          expect(sens).toBeLessThanOrEqual(1.3);
        }
        expect(citizen.story.length).toBeGreaterThan(0);
        expect(citizen.worry.length).toBeGreaterThan(0);
      }
    }
  });

  it("초기 시민 상태는 활성 필요 값을 복사해 만든다", () => {
    const citizens = createCitizens(123);
    const states = createCitizenStates(citizens);
    expect(states).toHaveLength(6);
    states[0].needs[citizens[0].needs[0]] = 99;
    expect(citizens[0].initial[citizens[0].needs[0]]).not.toBe(99);
  });
});
