import {
  applyCardTextOverrides,
  getCards,
  getPackCards,
  isDecisionId,
  isDutyId,
  isRightId,
  resetCardTextOverrides,
} from "../data/cards";
import { validateCardPack } from "../domain/card-pack";
import { applyLanguage } from "../i18n";
import {
  decodeConstitution,
  encodeConstitution,
  stripLocalConstitution,
  validateConstitution,
} from "../domain/constitution";
import { buildEnding, topSceneLine } from "../domain/ending";
import { randomInt } from "../domain/rng";
import {
  advanceEpisode,
  applyEpisodeResult,
  createNation,
  pickEvent,
  runFullNation,
  simulateEpisode,
} from "../domain/simulator";
import type {
  BudgetKey,
  CardPackFile,
  ClassCharter,
  Constitution,
  DecisionId,
  Draft,
  DutyId,
  EpisodeNote,
  EpisodeResult,
  LessonProgress,
  MeetingNotes,
  NationState,
  PackId,
  RightId,
  RunSummary,
  ScenarioId,
  Settings,
} from "../domain/types";
import {
  DEFAULT_MEETING_NOTES,
  DEFAULT_SETTINGS,
  addRun,
  cleanMultiline,
  cleanSingleLine,
  clearAllData,
  clearCustomCardPack,
  clearState,
  DEFAULT_CLASS_CHARTER,
  DEFAULT_LESSON_PROGRESS,
  loadClassCharter,
  loadCustomCardPack,
  loadDraft,
  loadLessonProgress,
  loadMeetingNotes,
  loadRuns,
  loadSettings,
  loadState,
  removeRun,
  saveClassCharter,
  saveCustomCardPack,
  saveDraft,
  saveLessonProgress,
  saveMeetingNotes,
  saveSettings,
  saveState,
} from "../storage/local";

export const BUDGET_TOTAL = 12;
export const LIMITS = { nationName: 12, preamble: 60, prediction: 100, reflection: 100 } as const;

function randomSeed(): number {
  return randomInt(1000, 9999);
}

export function blankDraft(seed = randomSeed(), nationName = "", preamble = ""): Draft {
  return {
    seed,
    nationName,
    preamble,
    rights: [],
    decision: null,
    budget: { living: 4, educationCulture: 4, safetyEnvironment: 4 },
    duty: null,
    prediction: "",
    scenarioId: "base",
    packs: [],
  };
}

/** 팩을 켜고 끌 때 함께 켜고 꺼지는 조항 ID. */
export const PACK_CARD_IDS: Record<PackId, string[]> = {
  digital: ["connection", "forget"],
  nature: ["nature"],
  future: ["future"],
  delegation: ["delegation"],
};

export function packsForConstitution(c: Constitution): PackId[] {
  const packs: PackId[] = [];
  if (c.rights.some((id) => PACK_CARD_IDS.digital.includes(id))) packs.push("digital");
  if (c.rights.some((id) => PACK_CARD_IDS.nature.includes(id))) packs.push("nature");
  if (c.rights.some((id) => PACK_CARD_IDS.future.includes(id))) packs.push("future");
  if (c.decision === "delegation") packs.push("delegation");
  return packs;
}

export function draftBudgetTotal(draft: Pick<Draft, "budget">): number {
  return draft.budget.living + draft.budget.educationCulture + draft.budget.safetyEnvironment;
}

/** 빌더의 초안이 모두 채워졌으면 Constitution을, 아니면 null을 돌려준다. */
export function constitutionFromDraft(draft: Draft): Constitution | null {
  if (draft.rights.length !== 2 || !draft.decision || !draft.duty) return null;
  const candidate: Constitution = {
    seed: draft.seed,
    rights: [draft.rights[0], draft.rights[1]],
    decision: draft.decision,
    budget: { ...draft.budget },
    duty: draft.duty,
  };
  if (draft.scenarioId !== "base") candidate.scenario = draft.scenarioId;
  if (validateConstitution(candidate) !== null) return null;
  return candidate;
}

export function builderMissingMessage(draft: Draft): string | null {
  const missing: string[] = [];
  if (draft.rights.length < 2) missing.push("권리 2개");
  if (!draft.decision) missing.push("의사결정 방식");
  if (!draft.duty) missing.push("책임·의무");
  if (draftBudgetTotal(draft) !== BUDGET_TOTAL) missing.push("예산 12칸");
  if (missing.length === 0) return null;
  return `${missing.join("·")}를 모두 골라 주세요.`;
}

export interface AppStore {
  draft: Draft;
  state: NationState | null;
  runs: RunSummary[];
  settings: Settings;
  compareBase: NationState | null;
  compareRight: NationState | null;
  compareRightLabel: string;
  compareThird: NationState | null;
  compareThirdLabel: string;
  compareBaseLabel: string;
  meeting: MeetingNotes;
  classCharter: ClassCharter;
  lesson: LessonProgress;
  flash: string | null;
}

export const store: AppStore = {
  draft: blankDraft(4821),
  state: null,
  runs: [],
  settings: { ...DEFAULT_SETTINGS },
  compareBase: null,
  compareRight: null,
  compareRightLabel: "",
  compareThird: null,
  compareThirdLabel: "",
  compareBaseLabel: "",
  meeting: { ...DEFAULT_MEETING_NOTES, reasons: ["", "", "", "", ""] },
  classCharter: { ...DEFAULT_CLASS_CHARTER },
  lesson: { ...DEFAULT_LESSON_PROGRESS, roles: ["", "", "", ""] },
  flash: null,
};

function makeId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // 아래 대체 ID 사용
  }
  return `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function applySettingsToDocument(): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  let theme = store.settings.theme;
  if (theme === "system" && typeof window !== "undefined" && typeof window.matchMedia === "function") {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  root.dataset.theme = theme === "dark" ? "dark" : "light";
  root.dataset.themeMode = store.settings.theme;
  root.dataset.font = store.settings.fontSize;
  root.dataset.motion = store.settings.reduceMotion ? "reduce" : "auto";
  applyLanguage(store.settings.language);
}

export function updateSettings(patch: Partial<Settings>): void {
  store.settings = { ...store.settings, ...patch };
  saveSettings(store.settings);
  applySettingsToDocument();
}

export function initStore(): void {
  resetCardTextOverrides();
  const customPack = loadCustomCardPack();
  if (customPack) {
    const checked = validateCardPack(customPack);
    if (checked.ok) applyCardTextOverrides(checked.pack.cards);
    else clearCustomCardPack();
  }
  const loadedDraft = loadDraft();
  store.draft = loadedDraft ?? blankDraft();
  if (loadedDraft) {
    store.draft.packs = [
      ...new Set([
        ...store.draft.packs,
        ...inferPacksFromSelection(store.draft.rights, store.draft.decision),
      ]),
    ];
  }
  store.state = loadState();
  store.runs = loadRuns();
  store.settings = loadSettings();
  store.meeting = loadMeetingNotes();
  store.classCharter = loadClassCharter();
  store.lesson = loadLessonProgress();
  if (store.lesson.running && store.lesson.startedAt) {
    const extra = Math.max(0, Math.floor((Date.now() - store.lesson.startedAt) / 1000));
    store.lesson = { ...store.lesson, elapsed: Math.min(40 * 60, store.lesson.elapsed + extra), startedAt: Date.now() };
  }
  store.compareBase = null;
  store.compareRight = null;
  store.compareThird = null;
  store.compareThirdLabel = "";
  store.flash = null;
  applySettingsToDocument();
}

// ── 초안 ──────────────────────────────────────────────────────────

export function persistDraft(): void {
  saveDraft(store.draft);
}

export function updateDraft(patch: Partial<Draft>, persist = true): void {
  store.draft = { ...store.draft, ...patch };
  if (patch.nationName !== undefined) {
    store.draft.nationName = cleanSingleLine(patch.nationName, LIMITS.nationName);
  }
  if (patch.preamble !== undefined) {
    store.draft.preamble = cleanSingleLine(patch.preamble, LIMITS.preamble);
  }
  if (patch.prediction !== undefined) {
    store.draft.prediction = cleanSingleLine(patch.prediction, LIMITS.prediction);
  }
  if (persist) persistDraft();
}

export function toggleRight(right: RightId): void {
  const selected = store.draft.rights;
  if (selected.includes(right)) {
    updateDraft({ rights: selected.filter((id) => id !== right) });
  } else if (selected.length < 2) {
    updateDraft({ rights: [...selected, right] });
  } else {
    // 이미 2개를 고른 상태에서 다른 권리를 누르면 가장 먼저 고른 권리를 바꾼다.
    updateDraft({ rights: [selected[1], right] });
  }
}

export function setDecision(decision: DecisionId): void {
  updateDraft({ decision });
}

export function setDuty(duty: DutyId): void {
  updateDraft({ duty });
}

export function setBudget(values: Partial<Record<BudgetKey, number>>): void {
  updateDraft({ budget: { ...store.draft.budget, ...values } });
}

export function changeBudget(key: BudgetKey, delta: number): void {
  const next = Math.min(12, Math.max(0, store.draft.budget[key] + delta));
  updateDraft({ budget: { ...store.draft.budget, [key]: next } });
}

export function setDraftScenario(scenarioId: ScenarioId): void {
  updateDraft({ scenarioId });
}

export function inferPacksFromSelection(
  rights: RightId[],
  decision: DecisionId | null,
): PackId[] {
  const packs: PackId[] = [];
  if (rights.some((id) => PACK_CARD_IDS.digital.includes(id))) packs.push("digital");
  if (rights.some((id) => PACK_CARD_IDS.nature.includes(id))) packs.push("nature");
  if (rights.some((id) => PACK_CARD_IDS.future.includes(id))) packs.push("future");
  if (decision === "delegation") packs.push("delegation");
  return packs;
}

/** 조항 팩을 켜거나 끈다. 끌 때 그 팩에서 고른 조항은 함께 해제한다. */
export function togglePack(pack: PackId): void {
  const draft = store.draft;
  const enabled = draft.packs.includes(pack);
  if (enabled) {
    const rights = draft.rights.filter((id) => !PACK_CARD_IDS[pack].includes(id));
    const decision = pack === "delegation" && draft.decision === "delegation" ? null : draft.decision;
    updateDraft({ packs: draft.packs.filter((entry) => entry !== pack), rights, decision });
  } else {
    updateDraft({ packs: [...draft.packs, pack] });
  }
}

export function builderRightCards() {
  const ordered = getCards("right");
  const allowed = new Set(getPackCards(ordered, store.draft.packs).map((card) => card.id));
  return ordered.filter((card) => allowed.has(card.id));
}

export function builderDecisionCards() {
  const ordered = getCards("decision");
  const allowed = new Set(getPackCards(ordered, store.draft.packs).map((card) => card.id));
  return ordered.filter((card) => allowed.has(card.id));
}

export function builderDutyCards() {
  return getCards("duty");
}

export function isPackEnabled(pack: PackId): boolean {
  return store.draft.packs.includes(pack);
}

export function newSeedForDraft(): number {
  let seed = randomSeed();
  if (seed === store.draft.seed) seed = (seed % 9000) + 1000;
  return seed;
}

export function randomizeDraftSeed(): void {
  updateDraft({ seed: newSeedForDraft() });
}

// ── 나라 시작·진행 ────────────────────────────────────────────────

export function prepareBuilderFromHome(): void {
  updateDraft({
    seed: store.draft.seed,
    nationName: cleanSingleLine(store.draft.nationName, LIMITS.nationName),
    preamble: cleanSingleLine(store.draft.preamble, LIMITS.preamble),
  });
}

export function startNationFromDraft(): { ok: boolean; error?: string } {
  const core = constitutionFromDraft(store.draft);
  if (!core) {
    return { ok: false, error: builderMissingMessage(store.draft) ?? "헌법을 완성해 주세요." };
  }
  const constitution = stripLocalConstitution(core);
  const nation = createNation(core.seed, constitution, {
    nationName: store.draft.nationName || "작은 나라",
    preamble: store.draft.preamble,
  });
  nation.runId = makeId();
  nation.createdAt = new Date().toISOString();
  store.state = nation;
  saveState(nation);
  // 새 나라를 시작하면 빌더 초안의 조항 선택은 비워 둔다(같은 시드·이름은 유지).
  const budget = { ...store.draft.budget };
  store.draft = {
    ...blankDraft(core.seed, store.draft.nationName, store.draft.preamble),
    budget,
    prediction: store.draft.prediction,
    scenarioId: core.scenario ?? "base",
  };
  persistDraft();
  store.compareBase = null;
  store.compareRight = null;
  store.compareThird = null;
  return { ok: true };
}

export function startNationFromCode(input: string): { ok: boolean; error?: string } {
  const constitution = decodeConstitution(input);
  if (!constitution) {
    return { ok: false, error: "헌법 코드가 올바르지 않아요. 코드를 다시 확인해 주세요." };
  }
  const nation = createNation(constitution.seed, constitution, {
    nationName: "공유받은 나라",
    preamble: "",
  });
  nation.runId = makeId();
  nation.createdAt = new Date().toISOString();
  store.state = nation;
  saveState(nation);
  store.draft = {
    ...blankDraft(constitution.seed, "", ""),
    scenarioId: constitution.scenario ?? "base",
    packs: packsForConstitution(constitution),
  };
  persistDraft();
  store.compareBase = null;
  store.compareRight = null;
  store.compareThird = null;
  return { ok: true };
}

/** 현재 에피소드의 결과를 돌려준다. 이미 계산한 결과가 있으면 다시 계산하지 않는다. */
export function getOrPlayCurrentEpisode(): EpisodeResult {
  const state = store.state;
  if (!state) throw new Error("진행 중인 나라가 없어요.");
  const existing = state.results.find((entry) => entry.episode === state.episodeIndex);
  if (existing) return existing;
  const event = pickEvent(state.seed, state.episodeIndex, state.scenario);
  const result = simulateEpisode(state, event);
  const next = applyEpisodeResult(state, result);
  store.state = next;
  saveState(next);
  return result;
}

export function goToNextEpisode(): { completed: boolean } {
  const state = store.state;
  if (!state) return { completed: false };
  if (state.episodeIndex < 6) {
    const next = advanceEpisode(state);
    store.state = next;
    saveState(next);
    return { completed: false };
  }
  completeCurrentNation();
  return { completed: true };
}

export function completeCurrentNation(): void {
  const state = store.state;
  if (!state) return;
  const completed: NationState = { ...state, completed: true };
  store.state = completed;
  refreshRunSummary();
  saveState(completed);
}

/** 완료 요약을 기록에 저장하거나 갱신한다. */
export function refreshRunSummary(): void {
  const state = store.state;
  if (!state || !state.completed) return;
  if (!state.runId) state.runId = makeId();
  const report = buildEnding(state);
  const existing = store.runs.find((run) => run.id === state.runId);
  const summary: RunSummary = {
    id: state.runId,
    date: existing?.date ?? new Date().toISOString(),
    seed: state.seed,
    constitution: encodeConstitution(state.constitution),
    nationName: state.nationName,
    indicators: { ...state.indicators },
    topScene: topSceneLine(report),
    reflection: state.finalReflection.map((entry) => ({
      q: cleanSingleLine(entry.q, LIMITS.reflection),
      a: cleanSingleLine(entry.a, LIMITS.reflection),
    })),
  };
  store.runs = addRun(summary);
}

export function setReflection(index: number, value: string): void {
  const state = store.state;
  if (!state) return;
  const reportQuestions = buildEnding(state).questions;
  const answers = [...state.finalReflection];
  while (answers.length < 3) {
    answers.push({ q: reportQuestions[answers.length] ?? "", a: "" });
  }
  const cleaned = cleanSingleLine(value, LIMITS.reflection);
  answers[index] = { q: reportQuestions[index] ?? answers[index]?.q ?? "", a: cleaned };
  state.finalReflection = answers.slice(0, 3);
  saveState(state);
  if (state.completed) refreshRunSummary();
}

/** 저장 기록을 코드로 다시 계산해 완료 상태로 되돌린다. */
export function hydrateRun(run: RunSummary): NationState | null {
  const constitution = decodeConstitution(run.constitution);
  if (!constitution) return null;
  const state = runFullNation(run.seed, constitution, {
    nationName: run.nationName || "작은 나라",
  });
  state.runId = run.id;
  state.createdAt = run.date;
  state.finalReflection = run.reflection.map((entry) => ({
    q: cleanSingleLine(entry.q, LIMITS.reflection),
    a: cleanSingleLine(entry.a, LIMITS.reflection),
  }));
  return state;
}

export function removeSavedRun(id: string): void {
  store.runs = removeRun(id);
  if (store.compareBase?.runId === id) {
    store.compareBase = null;
    store.compareRight = null;
    store.compareThird = null;
  }
}

/** 결과 화면에서 "같은 시드로 다른 헌법 만들기" */
export function startDifferentConstitution(): void {
  const state = store.state;
  const seed = state?.seed ?? store.draft.seed;
  const nationName = state?.nationName ?? store.draft.nationName;
  const preamble = state?.preamble ?? store.draft.preamble;
  const budget = state ? { ...state.constitution.budget } : { ...store.draft.budget };
  const scenarioId = state?.scenario ?? store.draft.scenarioId;
  const packs = state ? packsForConstitution(state.constitution) : [...store.draft.packs];
  store.state = null;
  clearState();
  store.draft = { ...blankDraft(seed, nationName, preamble), budget, scenarioId, packs };
  persistDraft();
  store.compareBase = null;
  store.compareRight = null;
  store.compareThird = null;
}

/** 결과 화면에서 "새 시드로 시작" */
export function startFreshSeed(): void {
  const seed = newSeedForDraft();
  store.state = null;
  clearState();
  store.draft = blankDraft(seed, "", "");
  persistDraft();
  store.compareBase = null;
  store.compareRight = null;
  store.compareThird = null;
}

export function deleteAllUserData(): void {
  clearAllData();
  resetCardTextOverrides();
  store.draft = blankDraft();
  store.state = null;
  store.runs = [];
  store.settings = { ...DEFAULT_SETTINGS };
  store.meeting = { ...DEFAULT_MEETING_NOTES, reasons: ["", "", "", "", ""] };
  store.classCharter = { ...DEFAULT_CLASS_CHARTER };
  store.lesson = { ...DEFAULT_LESSON_PROGRESS, roles: ["", "", "", ""] };
  store.compareBase = null;
  store.compareRight = null;
  store.compareThird = null;
  store.compareThirdLabel = "";
  store.flash = null;
  applySettingsToDocument();
}

// ── Phase 4: 모둠 회의 기록·교사용 조항 편집 ──────────────────────

export function updateMeetingNotes(patch: Partial<MeetingNotes>): void {
  const merged: MeetingNotes = { ...store.meeting, ...patch };
  const next: MeetingNotes = {
    groupName: cleanSingleLine(merged.groupName, 24),
    recorder: cleanSingleLine(merged.recorder, 24),
    reasons: [
      0, 1, 2, 3, 4,
    ].map((index) =>
      cleanSingleLine(Array.isArray(merged.reasons) ? merged.reasons[index] : "", 140),
    ) as MeetingNotes["reasons"],
    roleNotes: cleanMultiline(merged.roleNotes, 300),
  };
  store.meeting = next;
  saveMeetingNotes(next);
}

/** 진행 중·완료한 나라의 헌법을 빌더 초안으로 불러온다. */
export function syncDraftFromState(): boolean {
  const state = store.state;
  if (!state) return false;
  const c = state.constitution;
  store.draft = {
    seed: state.seed,
    nationName: state.nationName,
    preamble: state.preamble,
    rights: [...c.rights],
    decision: c.decision,
    budget: { ...c.budget },
    duty: c.duty,
    prediction: store.draft.prediction,
    scenarioId: state.scenario,
    packs: packsForConstitution(c),
  };
  persistDraft();
  return true;
}

/** 교사용 JSON을 검증하고 적용한다. 효과 계수는 바뀌지 않고 문구만 바뀐다. */
export function applyTeacherCardPack(raw: unknown): { ok: boolean; errors: string[] } {
  const checked = validateCardPack(raw);
  if (!checked.ok) return { ok: false, errors: checked.errors };
  applyCardTextOverrides(checked.pack.cards);
  saveCustomCardPack(checked.pack);
  return { ok: true, errors: [] };
}

export function resetTeacherCardPack(): void {
  resetCardTextOverrides();
  clearCustomCardPack();
}

export function hasCustomCardPack(): boolean {
  return loadCustomCardPack() !== null;
}

export function currentCardPackFile(): CardPackFile | null {
  return loadCustomCardPack();
}

export function dismissFlash(): void {
  store.flash = null;
}

export function setFlash(message: string): void {
  store.flash = message;
}

export function isValidRight(value: unknown): value is RightId {
  return isRightId(value);
}

export function isValidDecision(value: unknown): value is DecisionId {
  return isDecisionId(value);
}

export function isValidDuty(value: unknown): value is DutyId {
  return isDutyId(value);
}

export { topSceneLine };


// ── 개선 단계: 에피소드 성찰 메모·우리 반 헌법·수업 진행 ──────────────

/** 에피소드 직후 적는 “가장 만족한 시민 / 가장 불편한 시민 / 한 줄 메모”를 저장한다. */
export function setEpisodeNote(
  episode: EpisodeNote["episode"],
  patch: Partial<Omit<EpisodeNote, "episode">>,
): void {
  const state = store.state;
  if (!state) return;
  const notes = [...(state.episodeNotes ?? [])];
  const index = notes.findIndex((entry) => entry.episode === episode);
  const current: EpisodeNote =
    index >= 0 ? notes[index] : { episode, satisfied: "", uneasy: "", note: "" };
  const next: EpisodeNote = {
    episode,
    satisfied: cleanSingleLine(patch.satisfied ?? current.satisfied, 30),
    uneasy: cleanSingleLine(patch.uneasy ?? current.uneasy, 30),
    note: cleanSingleLine(patch.note ?? current.note, 140),
  };
  if (index >= 0) notes[index] = next;
  else notes.push(next);
  notes.sort((a, b) => a.episode - b.episode);
  state.episodeNotes = notes.slice(0, 6);
  saveState(state);
}

export function updateClassCharter(patch: Partial<ClassCharter>): void {
  const merged: ClassCharter = { ...store.classCharter, ...patch };
  const clampBudget = (value: unknown, fallback: number): number => {
    const number = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
    return Math.min(12, Math.max(0, number));
  };
  const next: ClassCharter = {
    className: cleanSingleLine(merged.className, 24),
    right1: cleanSingleLine(merged.right1, 80),
    right2: cleanSingleLine(merged.right2, 80),
    decision: cleanSingleLine(merged.decision, 80),
    budgetLesson: clampBudget(merged.budgetLesson, store.classCharter.budgetLesson),
    budgetPlay: clampBudget(merged.budgetPlay, store.classCharter.budgetPlay),
    budgetCare: clampBudget(merged.budgetCare, store.classCharter.budgetCare),
    duty: cleanSingleLine(merged.duty, 80),
    promise: cleanSingleLine(merged.promise, 160),
  };
  store.classCharter = next;
  saveClassCharter(next);
}

export function updateLessonProgress(patch: Partial<LessonProgress>): void {
  const next: LessonProgress = {
    ...store.lesson,
    ...patch,
    roles: (patch.roles ?? store.lesson.roles).map((role) => cleanSingleLine(role, 24)) as LessonProgress["roles"],
  };
  next.currentStep = Math.min(3, Math.max(0, Math.round(next.currentStep)));
  next.done = [...new Set(next.done.filter((step) => [0, 1, 2, 3].includes(step)))].sort();
  next.elapsed = Math.min(40 * 60, Math.max(0, Math.floor(next.elapsed)));
  store.lesson = next;
  saveLessonProgress(next);
}
