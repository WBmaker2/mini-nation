import { isDecisionId, isDutyId, isRightId } from "../data/cards";
import { isScenarioId } from "../data/scenarios";
import { decodeConstitution, validateConstitution } from "../domain/constitution";
import {
  BUDGET_KEYS,
  CITIZEN_IDS,
  METRIC_KEYS,
  NEED_KEYS,
  PACK_IDS,
} from "../domain/types";
import type {
  BudgetKey,
  CardPackFile,
  Draft,
  MeetingNotes,
  MetricMap,
  NationState,
  RunSummary,
  Settings,
} from "../domain/types";

export const STORAGE_KEYS = {
  state: "mini-nation:v1:state",
  runs: "mini-nation:v1:runs",
  settings: "mini-nation:v1:settings",
  draft: "mini-nation:v1:draft",
  customCards: "mini-nation:v1:custom-cards",
  meeting: "mini-nation:v1:meeting",
} as const;

export const DEFAULT_SETTINGS: Settings = {
  fontSize: "md",
  theme: "system",
  reduceMotion: false,
  language: "ko",
};

const memoryStore = new Map<string, string>();

function getStorage(): Storage | null {
  try {
    if (typeof globalThis === "undefined" || !("localStorage" in globalThis)) return null;
    const storage = globalThis.localStorage;
    const probe = "mini-nation:v1:__probe__";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

function readRaw(key: string): string | null {
  const storage = getStorage();
  if (storage) {
    try {
      const stored = storage.getItem(key);
      if (stored !== null) return stored;
    } catch {
      // 저장소 접근이 막히면 메모리 저장으로 대체한다.
    }
  }
  return memoryStore.get(key) ?? null;
}

function writeRaw(key: string, value: string): boolean {
  memoryStore.set(key, value);
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeRaw(key: string): void {
  memoryStore.delete(key);
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // 무시: 메모리 저장은 이미 지웠다.
  }
}

function readJson(key: string): unknown {
  const raw = readRaw(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** 제어문자를 지우고 한 줄 입력을 정리한다. 코드 포인트 기준으로 길이를 제한한다. */
export function cleanSingleLine(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  const cleaned = input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...cleaned].slice(0, maxLength).join("").trim();
}

/** 여러 줄 입력용. 줄바꿈은 남기고 나머지 제어문자를 정리한다. */
export function cleanMultiline(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  const cleaned = input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n")
    .trim();
  return [...cleaned].slice(0, maxLength).join("").trim();
}

function validSeed(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 999_999;
}

function validMetricMap(value: unknown): value is MetricMap {
  if (!isRecord(value)) return false;
  return METRIC_KEYS.every((key) => {
    const metric = value[key];
    return typeof metric === "number" && Number.isFinite(metric) && metric >= 0 && metric <= 100;
  });
}

function validRun(value: unknown): value is RunSummary {
  if (!isRecord(value)) return false;
  if (typeof value.id !== "string" || !value.id) return false;
  if (typeof value.date !== "string") return false;
  if (!validSeed(value.seed)) return false;
  if (typeof value.constitution !== "string" || !decodeConstitution(value.constitution)) return false;
  if (typeof value.nationName !== "string") return false;
  if (!validMetricMap(value.indicators)) return false;
  if (typeof value.topScene !== "string") return false;
  if (!Array.isArray(value.reflection)) return false;
  return value.reflection.every(
    (entry) => isRecord(entry) && typeof entry.q === "string" && typeof entry.a === "string",
  );
}

function validDraft(value: unknown): value is Draft {
  if (!isRecord(value)) return false;
  if (!validSeed(value.seed)) return false;
  if (typeof value.nationName !== "string" || typeof value.preamble !== "string") return false;
  if (!Array.isArray(value.rights) || value.rights.length > 2) return false;
  if (!value.rights.every((id) => isRightId(id))) return false;
  if (new Set(value.rights).size !== value.rights.length) return false;
  if (value.decision !== null && !isDecisionId(value.decision)) return false;
  if (value.duty !== null && !isDutyId(value.duty)) return false;
  if (!isRecord(value.budget)) return false;
  let total = 0;
  for (const key of BUDGET_KEYS) {
    const amount = value.budget[key];
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 0 || amount > 12) {
      return false;
    }
    total += amount;
  }
  if (total !== 12) return false;
  if (typeof value.prediction !== "string") return false;
  if (value.scenarioId !== undefined && !isScenarioId(value.scenarioId)) return false;
  if (value.packs !== undefined) {
    if (!Array.isArray(value.packs) || !value.packs.every((pack) => PACK_IDS.includes(pack))) {
      return false;
    }
  }
  return true;
}

function validNationState(value: unknown): value is NationState {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;
  if (!validSeed(value.seed)) return false;
  if (typeof value.nationName !== "string" || typeof value.preamble !== "string") return false;
  if (!isRecord(value.constitution)) return false;
  if (validateConstitution(value.constitution) !== null) return false;
  if (value.constitution.seed !== value.seed) return false;
  if (!Array.isArray(value.citizens) || value.citizens.length !== 6) return false;
  for (const citizen of value.citizens) {
    if (!isRecord(citizen) || !CITIZEN_IDS.includes(citizen.id as (typeof CITIZEN_IDS)[number])) {
      return false;
    }
    if (!isRecord(citizen.needs)) return false;
    for (const key of NEED_KEYS) {
      const amount = citizen.needs[key];
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0 || amount > 100) {
        return false;
      }
    }
  }
  if (!validMetricMap(value.indicators)) return false;
  if (![1, 2, 3, 4, 5, 6].includes(value.episodeIndex as number)) return false;
  if (!Array.isArray(value.results)) return false;
  for (const result of value.results) {
    if (!isRecord(result) || typeof result.eventId !== "string" || typeof result.sceneLine !== "string") {
      return false;
    }
    if (!Array.isArray(result.citizenNeeds) || !Array.isArray(result.explanations)) return false;
    if (!Array.isArray(result.reactions) || !validMetricMap(result.afterIndicators)) return false;
  }
  if (!Array.isArray(value.finalReflection)) return false;
  if (typeof value.completed !== "boolean") return false;
  return true;
}

export function loadState(): NationState | null {
  const raw = readJson(STORAGE_KEYS.state);
  if (!validNationState(raw)) return null;
  const state = raw as NationState;
  // 로컬 텍스트는 저장 시 정리된 길이로 다시 보정한다.
  state.nationName = cleanSingleLine(state.nationName, 12) || "작은 나라";
  state.preamble = cleanSingleLine(state.preamble, 60);
  const scenario = isScenarioId(state.scenario)
    ? state.scenario
    : state.constitution.scenario && isScenarioId(state.constitution.scenario)
      ? state.constitution.scenario
      : "base";
  state.scenario = scenario;
  if (scenario !== "base") state.constitution.scenario = scenario;
  else delete state.constitution.scenario;
  state.finalReflection = state.finalReflection
    .filter((entry) => isRecord(entry) && typeof entry.q === "string")
    .slice(0, 3)
    .map((entry) => ({ q: cleanSingleLine(entry.q, 100), a: cleanSingleLine(entry.a, 100) }));
  return state;
}

export function saveState(state: NationState): void {
  writeRaw(STORAGE_KEYS.state, JSON.stringify(state));
}

export function clearState(): void {
  removeRaw(STORAGE_KEYS.state);
}

export function loadRuns(): RunSummary[] {
  const raw = readJson(STORAGE_KEYS.runs);
  if (!Array.isArray(raw)) return [];
  return raw.filter(validRun).slice(0, 5);
}

function saveRuns(runs: RunSummary[]): void {
  writeRaw(STORAGE_KEYS.runs, JSON.stringify(runs.slice(0, 5)));
}

/** 완료 기록을 최신순 최대 5개로 저장한다. 같은 id가 있으면 교체한다. */
export function addRun(run: RunSummary): RunSummary[] {
  const existing = loadRuns().filter((entry) => entry.id !== run.id);
  const next = [run, ...existing].slice(0, 5);
  saveRuns(next);
  return next;
}

export function removeRun(id: string): RunSummary[] {
  const next = loadRuns().filter((entry) => entry.id !== id);
  saveRuns(next);
  return next;
}

export function loadSettings(): Settings {
  const raw = readJson(STORAGE_KEYS.settings);
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS };
  return {
    fontSize: raw.fontSize === "lg" || raw.fontSize === "xl" ? raw.fontSize : "md",
    theme: raw.theme === "light" || raw.theme === "dark" ? raw.theme : "system",
    reduceMotion: raw.reduceMotion === true,
    language: raw.language === "en" ? "en" : "ko",
  };
}

export function saveSettings(settings: Settings): void {
  writeRaw(STORAGE_KEYS.settings, JSON.stringify(settings));
}

export function loadDraft(): Draft | null {
  const raw = readJson(STORAGE_KEYS.draft);
  if (!validDraft(raw)) return null;
  const draft = raw as Draft;
  return {
    seed: draft.seed,
    nationName: cleanSingleLine(draft.nationName, 12),
    preamble: cleanSingleLine(draft.preamble, 60),
    rights: draft.rights.filter(isRightId),
    decision: draft.decision,
    budget: {
      living: draft.budget.living,
      educationCulture: draft.budget.educationCulture,
      safetyEnvironment: draft.budget.safetyEnvironment,
    },
    duty: draft.duty,
    prediction: cleanSingleLine(draft.prediction, 100),
    scenarioId: isScenarioId(draft.scenarioId) ? draft.scenarioId : "base",
    packs: Array.isArray(draft.packs)
      ? [...new Set(draft.packs.filter((pack) => PACK_IDS.includes(pack)))]
      : [],
  };
}

export function saveDraft(draft: Draft): void {
  writeRaw(STORAGE_KEYS.draft, JSON.stringify(draft));
}

/** 데이터 전체 삭제: 진행 상태·기록·설정·초안을 모두 지운다. */
export function clearAllData(): void {
  for (const key of Object.values(STORAGE_KEYS)) removeRaw(key);
  memoryStore.clear();
}

/** 테스트에서 메모리 대체 저장소를 비울 때 쓴다. */
export function resetMemoryStore(): void {
  memoryStore.clear();
}

export type { BudgetKey };


export const DEFAULT_MEETING_NOTES: MeetingNotes = {
  groupName: "",
  recorder: "",
  reasons: ["", "", "", "", ""],
  roleNotes: "",
};

function validMeetingNotes(value: unknown): value is MeetingNotes {
  if (!isRecord(value)) return false;
  if (typeof value.groupName !== "string" || typeof value.recorder !== "string") return false;
  if (typeof value.roleNotes !== "string") return false;
  if (!Array.isArray(value.reasons) || value.reasons.length !== 5) return false;
  return value.reasons.every((entry) => typeof entry === "string");
}

export function loadMeetingNotes(): MeetingNotes {
  const raw = readJson(STORAGE_KEYS.meeting);
  if (!validMeetingNotes(raw)) return { ...DEFAULT_MEETING_NOTES, reasons: ["", "", "", "", ""] };
  return {
    groupName: cleanSingleLine(raw.groupName, 24),
    recorder: cleanSingleLine(raw.recorder, 24),
    reasons: raw.reasons.slice(0, 5).map((reason) => cleanSingleLine(reason, 140)) as MeetingNotes["reasons"],
    roleNotes: cleanMultiline(raw.roleNotes, 300),
  };
}

export function saveMeetingNotes(notes: MeetingNotes): void {
  writeRaw(STORAGE_KEYS.meeting, JSON.stringify(notes));
}

export function loadCustomCardPack(): CardPackFile | null {
  const raw = readJson(STORAGE_KEYS.customCards);
  if (!isRecord(raw) || raw.format !== "mini-nation-cards" || raw.version !== 1) return null;
  if (!Array.isArray(raw.cards)) return null;
  const cards = raw.cards.filter((card): card is CardPackFile["cards"][number] => {
    if (!isRecord(card)) return false;
    return (
      (card.kind === "right" || card.kind === "decision" || card.kind === "duty") &&
      typeof card.id === "string" &&
      typeof card.title === "string" &&
      typeof card.summary === "string" &&
      typeof card.hope === "string" &&
      typeof card.tension === "string"
    );
  });
  if (cards.length === 0) return null;
  return { format: "mini-nation-cards", version: 1, cards };
}

export function saveCustomCardPack(pack: CardPackFile): void {
  writeRaw(STORAGE_KEYS.customCards, JSON.stringify(pack));
}

export function clearCustomCardPack(): void {
  removeRaw(STORAGE_KEYS.customCards);
}
