import { describe, expect, it } from "vitest";
import { buildEnding, REFLECTION_QUESTIONS, topSceneLine } from "../../src/domain/ending";
import { runFullNation } from "../../src/domain/simulator";
import type { Constitution } from "../../src/domain/types";

const constitution: Constitution = {
  seed: 4821,
  rights: ["expression", "education"],
  decision: "majority",
  budget: { living: 4, educationCulture: 6, safetyEnvironment: 2 },
  duty: "neighbor",
};

describe("buildEnding", () => {
  it("4지표 해석·장면 3개·시민 6명·잘된 점 2·긴장 2·질문 3개를 만든다", () => {
    const state = runFullNation(4821, constitution, { nationName: "미리내 나라" });
    const ending = buildEnding(state);

    expect(Object.keys(ending.interpretations).sort()).toEqual(
      ["equality", "freedom", "participation", "security"].sort(),
    );
    for (const text of Object.values(ending.interpretations)) {
      expect(text.length).toBeGreaterThan(8);
      expect(text).not.toMatch(/점|등급|1등|우수/);
    }
    expect(ending.scenes).toHaveLength(3);
    expect(new Set(ending.scenes.map((scene) => scene.episode)).size).toBe(3);
    for (const scene of ending.scenes) {
      expect(scene.clause).toMatch(/제\d조/);
      expect(scene.line.length).toBeGreaterThan(5);
      expect(scene.title.length).toBeGreaterThan(2);
    }
    expect(ending.citizens).toHaveLength(6);
    for (const citizen of ending.citizens) {
      expect(citizen.needs).toHaveLength(3);
      expect(citizen.reflection.length).toBeGreaterThan(5);
      expect(citizen.view).toContain("제");
      expect(citizen.view).toMatch(/조/);
      for (const need of citizen.needs) {
        expect(need.after).toBeGreaterThanOrEqual(0);
        expect(need.after).toBeLessThanOrEqual(100);
        expect(need.delta).toBe(need.after - need.before);
      }
    }
    expect(ending.strengths).toHaveLength(2);
    expect(ending.tensions).toHaveLength(2);
    for (const line of [...ending.strengths, ...ending.tensions]) {
      expect(line.length).toBeGreaterThan(10);
    }
    expect(ending.questions).toEqual(REFLECTION_QUESTIONS);
    expect(ending.questions).toHaveLength(3);
    expect(ending.history).toHaveLength(6);
    expect(topSceneLine(ending)).toContain(":");
  });

  it("여러 시드·헌법에서도 장면과 강점·긴장이 비지 않는다", () => {
    const variants: Constitution[] = [
      constitution,
      { ...constitution, seed: 1, rights: ["rest", "privacy"], decision: "lottery", duty: "free", budget: { living: 0, educationCulture: 12, safetyEnvironment: 0 } },
      { ...constitution, seed: 999999, rights: ["culture", "environment"], decision: "deliberation", duty: "environment", budget: { living: 0, educationCulture: 0, safetyEnvironment: 12 } },
    ];
    for (const variant of variants) {
      const ending = buildEnding(runFullNation(variant.seed, variant));
      expect(ending.scenes).toHaveLength(3);
      expect(ending.strengths).toHaveLength(2);
      expect(ending.tensions).toHaveLength(2);
      expect(ending.strengths.every((line) => line.trim().length > 0)).toBe(true);
      expect(ending.tensions.every((line) => line.trim().length > 0)).toBe(true);
    }
  });
});
