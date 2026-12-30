import {
  isDecisionId,
  isDutyId,
  isRightId,
} from "../data/cards";
import { isScenarioId } from "../data/scenarios";
import type { BudgetKey, Constitution, ScenarioId } from "./types";
import { BUDGET_KEYS } from "./types";

const VERSION = "1";
const SCENARIO_VERSION = "2";
const MAX_CODE_LENGTH = 120;
const MAX_INPUT_LENGTH = 512;
const SEED_MAX = 999_999;

function isPlainInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

/** 잘못된 헌법이면 한국어 안내 문구를, 정상이면 null을 돌려준다. */
export function validateConstitution(c: unknown): string | null {
  if (typeof c !== "object" || c === null) return "헌법 정보가 올바르지 않아요.";
  const candidate = c as Partial<Constitution>;

  if (!isPlainInteger(candidate.seed) || candidate.seed < 0 || candidate.seed > SEED_MAX) {
    return "시드는 0부터 999999 사이의 정수여야 해요.";
  }
  if (
    !Array.isArray(candidate.rights) ||
    candidate.rights.length !== 2 ||
    !isRightId(candidate.rights[0]) ||
    !isRightId(candidate.rights[1])
  ) {
    return "권리 조항 2개를 허용된 카드에서 골라 주세요.";
  }
  if (candidate.rights[0] === candidate.rights[1]) {
    return "같은 권리 조항을 두 번 고를 수 없어요.";
  }
  if (!isDecisionId(candidate.decision)) {
    return "의사결정 방식이 올바르지 않아요.";
  }
  if (!isDutyId(candidate.duty)) {
    return "책임·의무 조항이 올바르지 않아요.";
  }
  if (candidate.scenario !== undefined && !isScenarioId(candidate.scenario)) {
    return "시나리오 팩이 올바르지 않아요.";
  }
  if (typeof candidate.budget !== "object" || candidate.budget === null) {
    return "예산 배분이 올바르지 않아요.";
  }
  const budget = candidate.budget as Partial<Record<BudgetKey, number>>;
  let total = 0;
  for (const key of BUDGET_KEYS) {
    const value = budget[key];
    if (!isPlainInteger(value) || value < 0 || value > 12) {
      return "예산은 영역마다 0부터 12칸 사이의 정수여야 해요.";
    }
    total += value;
  }
  if (total !== 12) {
    return "예산 12칸을 모두 나눠야 해요. 지금 합계는 " + total + "칸이에요.";
  }
  return null;
}

function assertValid(c: Constitution): void {
  const error = validateConstitution(c);
  if (error) throw new Error(error);
}

/**
 * 기본 시나리오는 "1.<seed>.<rightA>.<rightB>.<decision>.<living>-<edu>-<safe>.<duty>" (이름·서문 미포함).
 * 시나리오 팩을 쓰면 버전 2 코드 끝에 시나리오 ID를 붙인다: "2.<...>.<duty>.<scenario>".
 */
export function encodeConstitution(c: Constitution): string {
  assertValid(c);
  const scenario = c.scenario ?? "base";
  const parts = [
    scenario === "base" ? VERSION : SCENARIO_VERSION,
    String(c.seed),
    c.rights[0],
    c.rights[1],
    c.decision,
    `${c.budget.living}-${c.budget.educationCulture}-${c.budget.safetyEnvironment}`,
    c.duty,
  ];
  if (scenario !== "base") parts.push(scenario);
  const code = parts.join(".");
  if (code.length > MAX_CODE_LENGTH) {
    throw new Error("헌법 코드가 너무 길어요.");
  }
  return code;
}

/** URL 해시에 넣을 수 있는 "#n=..." 형태. 120자 이내를 보장한다. */
export function constitutionHash(c: Constitution): string {
  return `#n=${encodeConstitution(c)}`;
}

/** "#n=...", "n=...", 맨 코드, 전체 URL을 모두 받아 헌법으로 되돌린다. 실패하면 null. */
export function decodeConstitution(input: string): Constitution | null {
  if (typeof input !== "string") return null;
  let raw = input.trim();
  if (!raw || raw.length > MAX_INPUT_LENGTH) return null;

  const hashAt = raw.indexOf("#n=");
  if (hashAt >= 0) {
    raw = raw.slice(hashAt + 3);
  } else if (raw.startsWith("n=")) {
    raw = raw.slice(2);
  }
  raw = raw.trim();
  if (!raw || raw.length > MAX_CODE_LENGTH || /\s/.test(raw)) return null;

  const parts = raw.split(".");
  if (parts.length !== 7 && parts.length !== 8) return null;
  const [version, seedRaw, rightA, rightB, decision, budgetRaw, duty] = parts;
  let scenario: ScenarioId = "base";
  if (version === VERSION) {
    if (parts.length !== 7) return null;
  } else if (version === SCENARIO_VERSION) {
    if (parts.length !== 8 || !isScenarioId(parts[7]) || parts[7] === "base") return null;
    scenario = parts[7];
  } else {
    return null;
  }

  if (!/^(0|[1-9]\d{0,5})$/.test(seedRaw)) return null;
  const seed = Number(seedRaw);
  if (!Number.isInteger(seed) || seed < 0 || seed > SEED_MAX) return null;

  const budgetParts = budgetRaw.split("-");
  if (budgetParts.length !== 3 || budgetParts.some((part) => !/^(0|[1-9]\d?)$/.test(part))) {
    return null;
  }
  const [living, educationCulture, safetyEnvironment] = budgetParts.map(Number);
  if ([living, educationCulture, safetyEnvironment].some((value) => value < 0 || value > 12)) {
    return null;
  }

  const candidate: Constitution = {
    seed,
    rights: [rightA, rightB] as Constitution["rights"],
    decision: decision as Constitution["decision"],
    budget: { living, educationCulture, safetyEnvironment },
    duty: duty as Constitution["duty"],
  };
  if (scenario !== "base") candidate.scenario = scenario;
  if (validateConstitution(candidate)) return null;
  return candidate;
}

/** 로컬 전용 필드(이름·서문)를 뺀 순수 헌법만 돌려준다. */
export function stripLocalConstitution(c: Constitution): Constitution {
  const stripped: Constitution = {
    seed: c.seed,
    rights: [c.rights[0], c.rights[1]],
    decision: c.decision,
    budget: { ...c.budget },
    duty: c.duty,
  };
  if (c.scenario && c.scenario !== "base") stripped.scenario = c.scenario;
  return stripped;
}

export function isShareCodeValid(input: string): boolean {
  return decodeConstitution(input) !== null;
}
