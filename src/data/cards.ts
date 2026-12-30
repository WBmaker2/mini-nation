import type {
  ConstitutionCard,
  DecisionId,
  DutyId,
  RightId,
} from "../domain/types";

export const RIGHT_CARDS: ConstitutionCard[] = [
  {
    id: "expression",
    kind: "right",
    title: "표현의 자유",
    summary: "생각과 불만을 말과 글로 드러낼 수 있어요.",
    hope: "자유와 참여가 올라가요.",
    tension: "분쟁 사건에서 소음·갈등이 커질 수 있어요.",
  },
  {
    id: "education",
    kind: "right",
    title: "교육받을 권리",
    summary: "배우고 싶은 사람은 배울 수 있어요.",
    hope: "학습 필요와 평등이 올라가요.",
    tension: "교육·문화 예산이 적으면 효과가 줄어요.",
  },
  {
    id: "health",
    kind: "right",
    title: "건강할 권리",
    summary: "아플 때 돌봄을 받고 건강을 지킬 수 있어요.",
    hope: "건강 필요와 안정이 올라가요.",
    tension: "안전·환경 예산이 적으면 효과가 줄어요.",
  },
  {
    id: "rest",
    kind: "right",
    title: "편히 쉴 권리",
    summary: "일과 공부 사이에 충분히 쉴 수 있어요.",
    hope: "안전과 생활 만족이 조금 올라가요.",
    tension: "생계가 빠듯한 시민에게는 효과가 작아요.",
  },
  {
    id: "environment",
    kind: "right",
    title: "환경을 지킬 권리",
    summary: "깨끗한 공기와 물을 누릴 수 있어요.",
    hope: "안정과 건강이 올라가요.",
    tension: "생활 예산이 적으면 농사·공장 시민의 부담이 커져요.",
  },
  {
    id: "culture",
    kind: "right",
    title: "문화를 즐길 권리",
    summary: "노래하고 보고 즐길 기회가 마을에 있어요.",
    hope: "문화 필요와 참여가 올라가요.",
    tension: "교육·문화 예산이 적으면 효과가 줄어요.",
  },
  {
    id: "privacy",
    kind: "right",
    title: "사생활을 지킬 권리",
    summary: "혼자만의 시간과 공간을 지킬 수 있어요.",
    hope: "존중과 안정이 올라가요.",
    tension: "분쟁 해결이 느려져 참여가 조금 줄 수 있어요.",
  },
  {
    id: "help",
    kind: "right",
    title: "도움을 요청할 권리",
    summary: "어려울 때 망설이지 않고 도움을 청할 수 있어요.",
    hope: "존중과 안전이 올라가고 새 시민·위기 상황에 강해요.",
    tension: "생활·안전 예산이 적으면 도움의 손길이 약해져요.",
  },
];

export const DECISION_CARDS: ConstitutionCard[] = [
  {
    id: "majority",
    kind: "decision",
    title: "다수결",
    summary: "많은 사람이 찬성한 쪽으로 정해요.",
    hope: "빠르게 결정하고 안정과 참여의 기본을 지켜요.",
    tension: "소수 의견이 밀려 존중·평등이 낮아질 수 있어요.",
  },
  {
    id: "deliberation",
    kind: "decision",
    title: "숙의 합의",
    summary: "충분히 토론한 뒤 3분의 2가 동의해야 정해요.",
    hope: "서로의 사정을 듣고 존중·평등을 높여요.",
    tension: "결정이 늦어 긴급한 사건에서 안정·참여가 낮아질 수 있어요.",
  },
  {
    id: "lottery",
    kind: "decision",
    title: "추첨 시민회의",
    summary: "이번 달 회의는 추첨으로 뽑힌 시민이 맡아요.",
    hope: "누구나 참여할 기회를 얻고 공정함이 올라가요.",
    tension: "경험과 일관성이 약해 전문성이 필요한 사건에서 안정이 낮아질 수 있어요.",
  },
];

export const DUTY_CARDS: ConstitutionCard[] = [
  {
    id: "tax",
    kind: "duty",
    title: "세금 내기",
    summary: "각자 형편에 맞게 세금을 내 공공 서비스를 마련해요.",
    hope: "공공 서비스 재원이 생겨 평등과 안정이 올라가요.",
    tension: "생활 예산이 적으면 생계 부담이 크게 느껴질 수 있어요.",
  },
  {
    id: "neighbor",
    kind: "duty",
    title: "이웃 돕기",
    summary: "어려운 이웃을 살피고 서로 돕는 것을 기본 의무로 해요.",
    hope: "존중과 안전이 올라가고 새 시민에게 특히 힘이 돼요.",
    tension: "돕는 시간이 생겨 생계가 빠듯한 시민의 참여가 조금 줄 수 있어요.",
  },
  {
    id: "environment",
    kind: "duty",
    title: "환경 지키기",
    summary: "쓰레기를 나누고 마을의 공기를 함께 지켜요.",
    hope: "건강과 안전이 올라가고 생활 환경이 나아져요.",
    tension: "분리배출과 절약이 생활의 편의를 조금 불편하게 해요.",
  },
  {
    id: "rules",
    kind: "duty",
    title: "규칙 존중하기",
    summary: "마을이 정한 규칙과 절차를 함께 지켜요.",
    hope: "약속이 지켜져 안정과 질서가 올라가요.",
    tension: "표현과 자유를 중요하게 여기는 시민은 답답할 수 있어요.",
  },
  {
    id: "free",
    kind: "duty",
    title: "자유롭게 맡기기",
    summary: "의무를 따로 정하지 않고 시민 각자의 판단에 맡겨요.",
    hope: "강제가 적어 자유와 자발성이 살아나요.",
    tension: "공공 문제가 방치되면 안정과 평등이 낮아질 수 있어요.",
  },
];

/** Phase 4 확장 조항 팩. 기본 카드 16장과 합쳐 모두 21장이 된다. */
export const EXTRA_RIGHT_CARDS: ConstitutionCard[] = [
  {
    id: "connection",
    kind: "right",
    title: "연결될 권리",
    summary: "배움과 소식을 주고받을 연결망에 누구나 닿을 수 있어요.",
    hope: "학습·존중과 자유·평등이 함께 올라가요.",
    tension: "연결이 끊긴 시민은 소식에서 뒤처질 수 있어요.",
  },
  {
    id: "forget",
    kind: "right",
    title: "잊힐 권리",
    summary: "지난 기록이 마음대로 퍼지지 않게 지울 수 있어요.",
    hope: "존중과 안전, 평등이 올라가요.",
    tension: "기록을 지우는 사이 공공 문제의 확인이 늦어질 수 있어요.",
  },
  {
    id: "nature",
    kind: "right",
    title: "동물과 자연을 지킬 권리",
    summary: "동물과 숲, 물이 함께 살아갈 권리를 인정해요.",
    hope: "안전·건강과 평등이 올라가요.",
    tension: "안전·환경 예산이 적으면 효과가 줄어요.",
  },
  {
    id: "future",
    kind: "right",
    title: "미래 세대를 지킬 권리",
    summary: "오늘의 결정이 다음 세대의 삶을 해치지 않게 살펴요.",
    hope: "안정·평등과 참여가 두루 올라가요.",
    tension: "당장 급한 일보다 앞날을 살피느라 결정이 늦어질 수 있어요.",
  },
];

export const EXTRA_DECISION_CARDS: ConstitutionCard[] = [
  {
    id: "delegation",
    kind: "decision",
    title: "시민 투표+대표자 위임",
    summary: "큰일은 시민이 투표하고, 자세한 일은 뽑은 대표에게 맡겨요.",
    hope: "일상에서는 빠르고, 전문성이 필요한 일은 맡아서 처리해요.",
    tension: "대표에게 맡긴 일이 시민의 뜻과 멀어질 수 있어요.",
  },
];

export const EXTRA_DUTY_CARDS: ConstitutionCard[] = [];

export const BASE_RIGHT_CARDS = RIGHT_CARDS;
export const BASE_DECISION_CARDS = DECISION_CARDS;
export const BASE_DUTY_CARDS = DUTY_CARDS;
export const ALL_BASE_CARDS: ConstitutionCard[] = [
  ...RIGHT_CARDS,
  ...DECISION_CARDS,
  ...DUTY_CARDS,
];
export const ALL_CARDS: ConstitutionCard[] = ALL_BASE_CARDS;
export const ALL_RIGHT_CARDS: ConstitutionCard[] = [...RIGHT_CARDS, ...EXTRA_RIGHT_CARDS];
export const ALL_DECISION_CARDS: ConstitutionCard[] = [...DECISION_CARDS, ...EXTRA_DECISION_CARDS];
export const ALL_DUTY_CARDS: ConstitutionCard[] = [...DUTY_CARDS, ...EXTRA_DUTY_CARDS];
export const FULL_CARDS: ConstitutionCard[] = [
  ...ALL_RIGHT_CARDS,
  ...ALL_DECISION_CARDS,
  ...ALL_DUTY_CARDS,
];

type CardKind = "right" | "decision" | "duty";

function baseByKind(): Record<CardKind, ConstitutionCard[]> {
  return {
    right: ALL_RIGHT_CARDS.map((card) => ({ ...card })),
    decision: ALL_DECISION_CARDS.map((card) => ({ ...card })),
    duty: ALL_DUTY_CARDS.map((card) => ({ ...card })),
  };
}

let effectiveCards: Record<CardKind, ConstitutionCard[]> = baseByKind();

/**
 * 교사용 JSON으로 가져온 조항 문구를 메모리에 적용한다.
 * 효과 계수(balance.ts)와 카드 ID는 바꾸지 않고 제목·설명·기대·부담 문구만 바꾼다.
 */
export function applyCardTextOverrides(
  overrides: Pick<ConstitutionCard, "id" | "kind" | "title" | "summary" | "hope" | "tension">[],
): void {
  const next = baseByKind();
  for (const override of overrides) {
    const list = next[override.kind];
    const index = list.findIndex((card) => card.id === override.id);
    if (index >= 0) {
      list[index] = {
        ...list[index],
        title: override.title,
        summary: override.summary,
        hope: override.hope,
        tension: override.tension,
      };
    }
  }
  effectiveCards = next;
}

export function resetCardTextOverrides(): void {
  effectiveCards = baseByKind();
}

/** 현재 적용 중인(교사 편집이 반영된) 카드 목록. */
export function getCards(kind: CardKind): ConstitutionCard[] {
  return effectiveCards[kind];
}

export function getAllCards(): ConstitutionCard[] {
  return [...effectiveCards.right, ...effectiveCards.decision, ...effectiveCards.duty];
}

export function getPackCards(cards: ConstitutionCard[], packs: string[]): ConstitutionCard[] {
  const extraIds: Record<string, string[]> = {
    digital: ["connection", "forget"],
    nature: ["nature"],
    future: ["future"],
    delegation: ["delegation"],
  };
  const enabled = new Set(packs.flatMap((pack) => extraIds[pack] ?? []));
  return cards.filter((card) => {
    const isBase = ALL_CARDS.some((base) => base.kind === card.kind && base.id === card.id);
    return isBase || enabled.has(card.id);
  });
}

// 권리 "environment"와 책임 "environment"는 설계 문서의 ID가 같으므로
// 카드 조회는 종류(kind)를 함께 키로 써서 충돌을 피한다.
export function getRightCard(id: RightId): ConstitutionCard {
  return effectiveCards.right.find((card) => card.id === id) ?? { ...ALL_RIGHT_CARDS[0], id };
}

export function getDecisionCard(id: DecisionId): ConstitutionCard {
  return effectiveCards.decision.find((card) => card.id === id) ?? { ...ALL_DECISION_CARDS[0], id };
}

export function getDutyCard(id: DutyId): ConstitutionCard {
  return effectiveCards.duty.find((card) => card.id === id) ?? { ...ALL_DUTY_CARDS[0], id };
}

export function getCardTitle(id: RightId | DecisionId | DutyId, kind?: CardKind): string {
  if (kind) {
    const list = effectiveCards[kind];
    return list.find((card) => card.id === id)?.title ?? id;
  }
  return (
    effectiveCards.right.find((card) => card.id === id)?.title ??
    effectiveCards.decision.find((card) => card.id === id)?.title ??
    effectiveCards.duty.find((card) => card.id === id)?.title ??
    id
  );
}

export function getRightTitle(id: RightId): string {
  return getRightCard(id).title;
}

export function getDecisionTitle(id: DecisionId): string {
  return getDecisionCard(id).title;
}

export function getDutyTitle(id: DutyId): string {
  return getDutyCard(id).title;
}

export function isRightId(value: unknown): value is RightId {
  return typeof value === "string" && ALL_RIGHT_CARDS.some((card) => card.id === value);
}

export function isDecisionId(value: unknown): value is DecisionId {
  return typeof value === "string" && ALL_DECISION_CARDS.some((card) => card.id === value);
}

export function isDutyId(value: unknown): value is DutyId {
  return typeof value === "string" && ALL_DUTY_CARDS.some((card) => card.id === value);
}

export const BUDGET_PRESETS: {
  id: string;
  label: string;
  hint: string;
  budget: { living: number; educationCulture: number; safetyEnvironment: number };
}[] = [
  {
    id: "balance",
    label: "균형",
    hint: "4 · 4 · 4",
    budget: { living: 4, educationCulture: 4, safetyEnvironment: 4 },
  },
  {
    id: "growth",
    label: "성장",
    hint: "3 · 6 · 3",
    budget: { living: 3, educationCulture: 6, safetyEnvironment: 3 },
  },
  {
    id: "care",
    label: "돌봄",
    hint: "6 · 3 · 3",
    budget: { living: 6, educationCulture: 3, safetyEnvironment: 3 },
  },
];
