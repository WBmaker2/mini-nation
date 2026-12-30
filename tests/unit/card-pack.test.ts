import { afterEach, describe, expect, it } from "vitest";
import {
  FULL_CARDS,
  applyCardTextOverrides,
  getRightTitle,
  resetCardTextOverrides,
} from "../../src/data/cards";
import {
  exportCardPack,
  exportCardPackJson,
  validateCardPack,
} from "../../src/domain/card-pack";
import { runFullNation } from "../../src/domain/simulator";
import type { CardPackFile, Constitution } from "../../src/domain/types";

const constitution: Constitution = {
  seed: 4821,
  rights: ["expression", "education"],
  decision: "majority",
  budget: { living: 4, educationCulture: 6, safetyEnvironment: 2 },
  duty: "neighbor",
};

afterEach(() => {
  resetCardTextOverrides();
});

describe("교사용 조항 편집 JSON", () => {
  it("현재 카드 21장을 템플릿으로 내보내고 그대로 검증을 통과한다", () => {
    const pack = exportCardPack();
    expect(pack.format).toBe("mini-nation-cards");
    expect(pack.version).toBe(1);
    expect(pack.cards).toHaveLength(FULL_CARDS.length);
    expect(pack.cards).toHaveLength(21);
    const parsed = JSON.parse(exportCardPackJson()) as unknown;
    const checked = validateCardPack(parsed);
    expect(checked.ok).toBe(true);
  });

  it("문구를 고치면 검증을 통과하고 카드 제목·설명에 반영되며 시뮬레이션 결과는 그대로다", () => {
    const before = runFullNation(4821, constitution);
    const pack = JSON.parse(exportCardPackJson()) as CardPackFile;
    const expression = pack.cards.find((card) => card.kind === "right" && card.id === "expression")!;
    expression.title = "생각을 말할 권리";
    expression.summary = "생각과 불만을 말과 글로 또박또박 드러낼 수 있어요.";
    const checked = validateCardPack(pack);
    expect(checked.ok).toBe(true);
    if (!checked.ok) return;
    applyCardTextOverrides(checked.pack.cards);
    expect(getRightTitle("expression")).toBe("생각을 말할 권리");
    const after = runFullNation(4821, constitution);
    expect(after.indicators).toEqual(before.indicators);
    expect(after.citizens).toEqual(before.citizens);
    expect(after.results.map((result) => result.afterIndicators)).toEqual(
      before.results.map((result) => result.afterIndicators),
    );
    expect(after.results.some((result) => result.explanations.join(" ").includes("생각을 말할 권리"))).toBe(true);
    resetCardTextOverrides();
    expect(getRightTitle("expression")).toBe("표현의 자유");
  });

  it("빠진 카드·중복 카드·알 수 없는 카드·문구 길이·금칙어를 거부한다", () => {
    const base = exportCardPack();
    const clone = (): CardPackFile => JSON.parse(JSON.stringify(base)) as CardPackFile;

    const missing = clone();
    missing.cards = missing.cards.filter((card) => card.id !== "future");
    const missingResult = validateCardPack(missing);
    expect(missingResult.ok).toBe(false);
    if (!missingResult.ok) expect(missingResult.errors.join(" ")).toContain("빠졌어요");

    const duplicate = clone();
    duplicate.cards.push({ ...duplicate.cards[0] });
    const duplicateResult = validateCardPack(duplicate);
    expect(duplicateResult.ok).toBe(false);
    if (!duplicateResult.ok) expect(duplicateResult.errors.join(" ")).toContain("두 번");

    const unknown = clone();
    unknown.cards.push({
      ...unknown.cards[0],
      id: "monarchy" as unknown as CardPackFile["cards"][number]["id"],
    });
    const unknownResult = validateCardPack(unknown);
    expect(unknownResult.ok).toBe(false);
    if (!unknownResult.ok) expect(unknownResult.errors.join(" ")).toContain("알 수 없는 카드");

    const tooLong = clone();
    tooLong.cards[0].summary = "가".repeat(61);
    tooLong.cards[0].title = "나".repeat(25);
    const longResult = validateCardPack(tooLong);
    expect(longResult.ok).toBe(false);
    if (!longResult.ok) {
      expect(longResult.errors.join(" ")).toContain("summary가 60자를 넘어요");
      expect(longResult.errors.join(" ")).toContain("title이 24자를 넘어요");
    }

    const badWord = clone();
    badWord.cards[0].hope = "이 조항으로 전쟁이 사라져요.";
    const badWordResult = validateCardPack(badWord);
    expect(badWordResult.ok).toBe(false);
    if (!badWordResult.ok) expect(badWordResult.errors.join(" ")).toContain("금칙어");

    expect(validateCardPack(null).ok).toBe(false);
    expect(validateCardPack({ format: "other", version: 1, cards: [] }).ok).toBe(false);
    expect(validateCardPack({ format: "mini-nation-cards", version: 2, cards: base.cards }).ok).toBe(false);
    expect(validateCardPack({ format: "mini-nation-cards", version: 1, cards: "nope" }).ok).toBe(false);
  });

  it("kind가 다르면 같은 id라도 다른 카드로 센다(environment 충돌 방지)", () => {
    const pack = exportCardPack();
    const dutyEnvironment = pack.cards.find((card) => card.kind === "duty" && card.id === "environment")!;
    const rightEnvironment = pack.cards.find((card) => card.kind === "right" && card.id === "environment")!;
    expect(dutyEnvironment.title).toBe("환경 지키기");
    expect(rightEnvironment.title).toBe("환경을 지킬 권리");
    dutyEnvironment.title = "마을 환경 돌보기";
    rightEnvironment.title = "깨끗한 환경 권리";
    const checked = validateCardPack(pack);
    expect(checked.ok).toBe(true);
  });
});
