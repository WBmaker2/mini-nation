import { describe, expect, it } from "vitest";
import {
  constitutionHash,
  decodeConstitution,
  encodeConstitution,
  stripLocalConstitution,
  validateConstitution,
} from "../../src/domain/constitution";
import type { Constitution } from "../../src/domain/types";

const base: Constitution = {
  seed: 4821,
  rights: ["expression", "education"],
  decision: "majority",
  budget: { living: 4, educationCulture: 6, safetyEnvironment: 2 },
  duty: "neighbor",
};

describe("validateConstitution", () => {
  it("정상 헌법은 null을 돌려준다", () => {
    expect(validateConstitution(base)).toBeNull();
  });

  it("권리가 2개가 아니거나 중복·허용 밖이면 거부한다", () => {
    expect(validateConstitution({ ...base, rights: ["expression"] })).not.toBeNull();
    expect(validateConstitution({ ...base, rights: ["expression", "expression"] })).not.toBeNull();
    expect(validateConstitution({ ...base, rights: ["expression", "monarchy"] })).not.toBeNull();
  });

  it("예산 합이 12가 아니거나 음수·소수이면 거부한다", () => {
    expect(validateConstitution({ ...base, budget: { living: 4, educationCulture: 4, safetyEnvironment: 4 } })).toBeNull();
    expect(validateConstitution({ ...base, budget: { living: 4, educationCulture: 4, safetyEnvironment: 3 } })).not.toBeNull();
    expect(validateConstitution({ ...base, budget: { living: 13, educationCulture: -1, safetyEnvironment: 0 } })).not.toBeNull();
    expect(validateConstitution({ ...base, budget: { living: 4.5, educationCulture: 4, safetyEnvironment: 3.5 } })).not.toBeNull();
    expect(validateConstitution({ ...base, budget: { living: Number.NaN, educationCulture: 6, safetyEnvironment: 6 } })).not.toBeNull();
  });

  it("시드·의사결정·의무 허용 범위를 검증한다", () => {
    expect(validateConstitution({ ...base, seed: -1 })).not.toBeNull();
    expect(validateConstitution({ ...base, seed: 1_000_000 })).not.toBeNull();
    expect(validateConstitution({ ...base, seed: 12.5 })).not.toBeNull();
    expect(validateConstitution({ ...base, decision: "king" })).not.toBeNull();
    expect(validateConstitution({ ...base, duty: "none" })).not.toBeNull();
    expect(validateConstitution(null)).not.toBeNull();
  });
});

describe("encodeConstitution / decodeConstitution", () => {
  it("설계 문서의 형식으로 인코딩하고 왕복한다", () => {
    const code = encodeConstitution(base);
    expect(code).toBe("1.4821.expression.education.majority.4-6-2.neighbor");
    expect(decodeConstitution(code)).toEqual(stripLocalConstitution(base));
    expect(decodeConstitution(constitutionHash(base))).toEqual(stripLocalConstitution(base));
    expect(decodeConstitution(`https://example.test/mini-nation/${constitutionHash(base)}`)).toEqual(
      stripLocalConstitution(base),
    );
    expect(decodeConstitution(`#n=${code}`)).toEqual(stripLocalConstitution(base));
    expect(decodeConstitution(`n=${code}`)).toEqual(stripLocalConstitution(base));
  });

  it("코드는 120자 이내이고 이름·서문을 담지 않는다", () => {
    const withLocal: Constitution = {
      ...base,
      nationName: "미리내 나라",
      preamble: "모두가 함께하는 나라",
    };
    const code = encodeConstitution(withLocal);
    expect(code.length).toBeLessThanOrEqual(120);
    expect(constitutionHash(withLocal).length).toBeLessThanOrEqual(120);
    expect(code).not.toContain("미리내");
    expect(decodeConstitution(code)).not.toHaveProperty("nationName");
    expect(decodeConstitution(code)).not.toHaveProperty("preamble");
  });

  it("잘못된 코드는 null을 돌려주고 상태를 만들지 않는다", () => {
    const invalid = [
      "",
      "1.4821.expression.education.majority.4-6-2",
      "2.4821.expression.education.majority.4-6-2.neighbor",
      "1.1000000.expression.education.majority.4-6-2.neighbor",
      "1.4821.expression.expression.majority.4-6-2.neighbor",
      "1.4821.expression.education.king.4-6-2.neighbor",
      "1.4821.expression.education.majority.4-6-1.neighbor",
      "1.4821.expression.education.majority.4-6-2.unknown",
      "1.4821.expression.education.majority.04-6-2.neighbor",
      `1.4821.expression.education.majority.4-6-2.neighbor ${"x".repeat(120)}`,
      "1.4821.expression.education.majority.4-6-2.neighbor.extra",
      "1.4821.expression.education.majority.4-6-2.neighbor<script>",
    ];
    for (const code of invalid) {
      expect(decodeConstitution(code), code).toBeNull();
    }
  });

  it("인코딩은 잘못된 헌법을 거부한다", () => {
    expect(() => encodeConstitution({ ...base, seed: -5 })).toThrow();
  });
});

describe("시나리오 팩(v2 코드)과 확장 조항", () => {
  const rebuild: Constitution = {
    seed: 4821,
    rights: ["connection", "nature"],
    decision: "delegation",
    budget: { living: 4, educationCulture: 6, safetyEnvironment: 2 },
    duty: "neighbor",
    scenario: "rebuild",
  };

  it("시나리오 팩이 있으면 버전 2 코드로 인코딩하고 왕복한다", () => {
    const code = encodeConstitution(rebuild);
    expect(code).toBe("2.4821.connection.nature.delegation.4-6-2.neighbor.rebuild");
    expect(decodeConstitution(code)).toEqual(rebuild);
    expect(decodeConstitution(constitutionHash(rebuild))).toEqual(rebuild);
    expect(code.length).toBeLessThanOrEqual(120);
  });

  it("확장 조항은 기본 시나리오의 버전 1 코드에도 담을 수 있다", () => {
    const baseWithExtra: Constitution = {
      ...rebuild,
      rights: ["forget", "future"],
      decision: "lottery",
      scenario: "base",
    };
    expect(encodeConstitution(baseWithExtra)).toBe("1.4821.forget.future.lottery.4-6-2.neighbor");
    expect(decodeConstitution(encodeConstitution(baseWithExtra))).toEqual(stripLocalConstitution(baseWithExtra));
  });

  it("잘못된 시나리오와 확장 조항 코드를 거부한다", () => {
    expect(validateConstitution({ ...rebuild, scenario: "moon" })).not.toBeNull();
    expect(decodeConstitution("2.4821.connection.nature.delegation.4-6-2.neighbor.unknown")).toBeNull();
    expect(decodeConstitution("2.4821.connection.nature.delegation.4-6-2.neighbor.base")).toBeNull();
    expect(decodeConstitution("2.4821.connection.nature.delegation.4-6-2.neighbor")).toBeNull();
    expect(decodeConstitution("1.4821.connection.nature.delegation.4-6-2.neighbor.rebuild")).toBeNull();
    expect(decodeConstitution("2.4821.connection.connection.delegation.4-6-2.neighbor.rebuild")).toBeNull();
  });
});
