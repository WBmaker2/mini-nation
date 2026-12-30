import {
  FULL_CARDS,
  getAllCards,
} from "../data/cards";
import type { CardPackFile, CardTextOverride } from "./types";
import { FORBIDDEN_TERMS } from "./content-check";

export const CARD_PACK_FORMAT = "mini-nation-cards";

function cardKey(kind: string, id: string): string {
  return `${kind}:${id}`;
}

function textLength(value: string): number {
  return [...value].length;
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

/** 현재 적용 중인 카드 문구를 교사용 JSON 템플릿으로 내보낸다. */
export function exportCardPack(): CardPackFile {
  return {
    format: CARD_PACK_FORMAT,
    version: 1,
    cards: getAllCards().map((card) => ({
      id: card.id,
      kind: card.kind,
      title: card.title,
      summary: card.summary,
      hope: card.hope,
      tension: card.tension,
    })),
  };
}

export function exportCardPackJson(): string {
  return JSON.stringify(exportCardPack(), null, 2);
}

export type CardPackValidation =
  | { ok: true; pack: CardPackFile }
  | { ok: false; errors: string[] };

/**
 * 교사용 JSON 검증. 기본 카드 21장의 ID·종류를 모두 한 번씩 포함해야 하고,
 * 문구 길이(제목 24자, 설명·기대·부담 60자)와 금칙어 규칙은 콘텐츠 검증과 같다.
 */
export function validateCardPack(input: unknown): CardPackValidation {
  const errors: string[] = [];
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, errors: ["JSON의 가장 바깥이 객체여야 해요."] };
  }
  const raw = input as Record<string, unknown>;
  if (raw.format !== CARD_PACK_FORMAT) {
    errors.push(`format은 "${CARD_PACK_FORMAT}"이어야 해요.`);
  }
  if (raw.version !== 1) {
    errors.push("version은 1이어야 해요.");
  }
  if (!Array.isArray(raw.cards)) {
    return { ok: false, errors: [...errors, "cards는 배열이어야 해요."] };
  }

  const expected = new Map(FULL_CARDS.map((card) => [cardKey(card.kind, card.id), card]));
  const submitted = new Map<string, CardTextOverride>();
  for (const [index, entry] of raw.cards.entries()) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      errors.push(`cards[${index}]가 객체가 아니에요.`);
      continue;
    }
    const card = entry as Record<string, unknown>;
    const kind = card.kind;
    const id = card.id;
    if (kind !== "right" && kind !== "decision" && kind !== "duty") {
      errors.push(`cards[${index}].kind는 right·decision·duty 중 하나여야 해요.`);
      continue;
    }
    if (typeof id !== "string") {
      errors.push(`cards[${index}].id가 문자열이 아니에요.`);
      continue;
    }
    const key = cardKey(kind, id);
    if (!expected.has(key)) {
      errors.push(`알 수 없는 카드예요: ${kind}:${id}`);
      continue;
    }
    if (submitted.has(key)) {
      errors.push(`같은 카드가 두 번 들어 있어요: ${kind}:${id}`);
      continue;
    }
    const title = cleanText(card.title);
    const summary = cleanText(card.summary);
    const hope = cleanText(card.hope);
    const tension = cleanText(card.tension);
    const where = `${expected.get(key)!.title}(${kind}:${id})`;
    if (!title) errors.push(`${where}: title이 비어 있어요.`);
    else if (textLength(title) > 24) errors.push(`${where}: title이 24자를 넘어요.`);
    if (!summary) errors.push(`${where}: summary가 비어 있어요.`);
    else if (textLength(summary) > 60) errors.push(`${where}: summary가 60자를 넘어요(${textLength(summary)}).`);
    if (!hope) errors.push(`${where}: hope가 비어 있어요.`);
    else if (textLength(hope) > 60) errors.push(`${where}: hope가 60자를 넘어요(${textLength(hope)}).`);
    if (!tension) errors.push(`${where}: tension이 비어 있어요.`);
    else if (textLength(tension) > 60) errors.push(`${where}: tension이 60자를 넘어요(${textLength(tension)}).`);
    for (const [field, text] of Object.entries({ title, summary, hope, tension })) {
      for (const term of FORBIDDEN_TERMS) {
        if (text.includes(term)) errors.push(`${where}.${field}: 금칙어 "${term}"가 들어 있어요.`);
      }
    }
    submitted.set(key, { id: id as CardTextOverride["id"], kind, title, summary, hope, tension });
  }

  for (const [key, card] of expected) {
    if (!submitted.has(key)) {
      errors.push(`카드가 빠졌어요: ${card.kind}:${card.id} (${card.title})`);
    }
  }

  if (errors.length > 0) return { ok: false, errors };
  const cards = FULL_CARDS.map((card) => submitted.get(cardKey(card.kind, card.id))!);
  return { ok: true, pack: { format: CARD_PACK_FORMAT, version: 1, cards } };
}
