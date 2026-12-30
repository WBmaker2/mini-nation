// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from "vitest";
import { L, applyLanguage, loadEnglishDictionary, translateString } from "../../src/i18n";

beforeAll(async () => {
  await loadEnglishDictionary();
  applyLanguage("en");
});

describe("영어 UI 번역", () => {
  it("핵심 UI 문구를 자연스러운 영어로 바꾼다", () => {
    expect(translateString("정답 헌법은 없어요.")).toBe("There is no one right constitution.");
    expect(translateString("같은 시민, 다른 헌법.")).toBe("Same citizens, different constitutions.");
    expect(translateString("새 나라 만들기")).toBe("Create a new nation");
    expect(translateString("표현의 자유")).toBe("Freedom of expression");
    expect(translateString("우리 헌법 5조")).toBe("Our 5-article Constitution");
    expect(translateString("한국어")).toBe("한국어");
  });

  it("시뮬레이션 설명 문장의 숫자·조항·의사결정을 구조화해 번역한다", () => {
    const clause = translateString(
      "제1조 표현의 자유: 생각과 불만을 말로 드러낼 수 있게 했어요. 제5조 이웃 돕기: 이웃이 서로를 살피게 했어요.",
    );
    expect(clause).toContain("Article 1 · Freedom of expression");
    expect(clause).toContain("Article 5 · Helping neighbors");
    expect(clause).not.toMatch(/[가-힣]/);

    const decision = translateString(
      "제3조 다수결: 일상적인 결정이라 과정 만족은 74점이에요. 다수결 덕분에 빠르게 방향을 정하고 실행할 수 있었어요.",
    );
    expect(decision).toContain("Article 3 · Majority vote");
    expect(decision).toContain("Process satisfaction: 74/100");
    expect(decision).toContain("Majority vote allowed a quick decision");
    expect(decision).not.toMatch(/[가-힣]/);

    const budget = translateString(
      "제4조 예산: 이 사건에 쓸 수 있는 예산은 생활 기반 4칸 · 안전·환경 8칸으로 12칸의 100%예요. 넉넉하게 쓸 수 있었어요.",
    );
    expect(budget).toContain("Living basics 4 blocks + Safety & environment 8 blocks");
    expect(budget).toContain("100% of the 12 blocks");
    expect(budget).toContain("Plenty of budget was available.");
    expect(budget).not.toMatch(/[가-힣]/);
  });

  it("동적으로 바뀌는 비교·카드·삭제 안내 문장을 번역한다", () => {
    expect(translateString("같은 시드 4821로 비교했어요.")).toContain("4821");
    expect(translateString("세 번째")).toBe("Third");
    expect(translateString("조항 카드 1쪽")).toBe("Clause cards page 1");
    expect(translateString("권리 카드: 표현의 자유")).toBe("Right card: Freedom of expression");
    expect(translateString("같음")).toBe("Same");
    expect(translateString("다름")).toBe("Different");
    const deleteHint = translateString(
      "이 기기에 저장된 진행 중인 나라, 완료한 나라 기록 2개, 헌법 초안, 설정을 모두 지워요. 서버에는 아무것도 저장되지 않으므로 어디에서도 복구할 수 없어요.",
    );
    expect(deleteHint).toContain("2 completed records");
    expect(deleteHint).not.toMatch(/[가-힣]/);
  });

  it("사전에 없는 문장은 원문을 유지하고, L은 현재 언어에 맞는 문구를 고른다", () => {
    expect(translateString("사용자가 직접 쓴 문장 123")).toBe("사용자가 직접 쓴 문장 123");
    expect(translateString("Hello world")).toBe("Hello world");
    expect(L("한국어 문구", "English phrase")).toBe("English phrase");
    applyLanguage("ko");
    expect(L("한국어 문구", "English phrase")).toBe("한국어 문구");
    expect(document.documentElement.lang).toBe("ko");
    applyLanguage("en");
  });
});
