export const NEED_KEYS = [
  "livelihood",
  "safety",
  "respect",
  "health",
  "learning",
  "culture",
  "expression",
] as const;
export type NeedKey = (typeof NEED_KEYS)[number];

export const METRIC_KEYS = ["freedom", "equality", "security", "participation"] as const;
export type MetricKey = (typeof METRIC_KEYS)[number];

export const RIGHT_IDS = [
  "expression",
  "education",
  "health",
  "rest",
  "environment",
  "culture",
  "privacy",
  "help",
  "connection",
  "forget",
  "nature",
  "future",
] as const;
export type RightId = (typeof RIGHT_IDS)[number];

export const DECISION_IDS = ["majority", "deliberation", "lottery", "delegation"] as const;
export type DecisionId = (typeof DECISION_IDS)[number];

export const DUTY_IDS = ["tax", "neighbor", "environment", "rules", "free"] as const;
export type DutyId = (typeof DUTY_IDS)[number];

export const BUDGET_KEYS = ["living", "educationCulture", "safetyEnvironment"] as const;
export type BudgetKey = (typeof BUDGET_KEYS)[number];

export const CITIZEN_IDS = ["c1", "c2", "c3", "c4", "c5", "c6"] as const;
export type CitizenId = (typeof CITIZEN_IDS)[number];

export type EpisodeIndex = 1 | 2 | 3 | 4 | 5 | 6;
export type DecisionContext = "routine" | "urgent" | "minority" | "expert";
export type ProcessKind = "fast" | "deliberate" | "lottery" | "delegated";

export const SCENARIO_IDS = ["base", "rebuild", "newtech", "growth", "digitalcivic", "water", "care", "redev"] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export const PACK_IDS = ["digital", "nature", "future", "delegation"] as const;
export type PackId = (typeof PACK_IDS)[number];

export type NeedMap = Record<NeedKey, number>;
export type MetricMap = Record<MetricKey, number>;

export interface Citizen {
  id: CitizenId;
  name: string;
  role: string;
  story: string;
  needs: [NeedKey, NeedKey, NeedKey];
  initial: NeedMap;
  worry: string;
  sensitivities: Partial<Record<NeedKey, number>>;
}

export interface CitizenState {
  id: CitizenId;
  needs: NeedMap;
}

export interface Constitution {
  seed: number;
  rights: [RightId, RightId];
  decision: DecisionId;
  budget: Record<BudgetKey, number>;
  duty: DutyId;
  /** 로컬 전용. 공유 코드에는 포함하지 않는다. */
  nationName?: string;
  /** 시나리오 팩. base(기본)가 아니면 헌법 코드 버전 2에 함께 담긴다. */
  scenario?: ScenarioId;
  /** 로컬 전용. 공유 코드에는 포함하지 않는다. */
  preamble?: string;
}

export interface ConstitutionCard {
  id: RightId | DecisionId | DutyId;
  kind: "right" | "decision" | "duty";
  title: string;
  summary: string;
  hope: string;
  tension: string;
}

export interface NationEvent {
  id: string;
  episode: EpisodeIndex;
  title: string;
  situation: string;
  domains: BudgetKey[];
  weight: Partial<Record<NeedKey, number>>;
  context: DecisionContext;
  themes: RightId[];
}

export interface EpisodeResult {
  episode: EpisodeIndex;
  eventId: string;
  eventTitle: string;
  beforeIndicators: MetricMap;
  afterIndicators: MetricMap;
  citizenNeeds: { id: CitizenId; before: NeedMap; after: NeedMap }[];
  process: ProcessKind;
  processScore: number;
  budgetFit: number;
  context: DecisionContext;
  matchedRights: RightId[];
  breakdown?: NeedBreakdownRow[];
  explanations: string[];
  reactions: { citizenId: CitizenId; text: string }[];
  sceneLine: string;
}

export interface EpisodeNote {
  episode: EpisodeIndex;
  satisfied: string;
  uneasy: string;
  note: string;
}

export interface NationState {
  seed: number;
  scenario: ScenarioId;
  nationName: string;
  preamble: string;
  constitution: Constitution;
  citizens: CitizenState[];
  indicators: MetricMap;
  /** 지금 진행할(또는 마지막으로 본) 에피소드 번호. results.length로 완료 여부를 판단한다. */
  episodeIndex: EpisodeIndex;
  results: EpisodeResult[];
  finalReflection: { q: string; a: string }[];
  episodeNotes?: EpisodeNote[];
  completed: boolean;
  version: 1;
  runId?: string;
  createdAt?: string;
}

export interface BudgetFactor {
  keys: BudgetKey[];
  floor: number;
  scale: number;
}

export interface BalanceTable {
  constants: {
    positiveFloor: number;
    positiveWeight: number;
    negativeFloor: number;
    negativeWeight: number;
    themeRightMultiplier: number;
    processBaseline: number;
    processWeight: number;
    needDeltaLimit: number;
  };
  rightNeedEffects: Record<RightId, Partial<Record<NeedKey, number>>>;
  rightMetricEffects: Record<RightId, Partial<Record<MetricKey, number>>>;
  rightBudgetFactors: Partial<Record<RightId, BudgetFactor>>;
  rightTensions: {
    environmentRightLivingCost: number;
    environmentRightRelief: number;
    expressionMinoritySafetyCost: number;
  };
  decisionProcessFit: Record<DecisionContext, Record<DecisionId, number>>;
  decisionNeedBias: Record<
    DecisionContext,
    Record<DecisionId, Partial<Record<NeedKey, number>>>
  >;
  decisionMetricEffects: Record<DecisionId, Partial<Record<MetricKey, number>>>;
  dutyNeedEffects: Record<DutyId, Partial<Record<NeedKey, number>>>;
  dutyMetricEffects: Record<DutyId, Partial<Record<MetricKey, number>>>;
  dutyTaxRelief: { keys: BudgetKey[]; factor: number };
  budgetMetricEffects: Record<BudgetKey, Partial<Record<MetricKey, number>>>;
  metricNeedWeights: Record<MetricKey, Partial<Record<NeedKey, number>>>;
}

export type NeedDeltaRow = {
  citizenId: CitizenId;
  need: NeedKey;
  before: number;
  after: number;
  delta: number;
};

export interface EndingCitizen {
  id: CitizenId;
  name: string;
  role: string;
  story: string;
  worry: string;
  needs: { key: NeedKey; before: number; after: number; delta: number }[];
  reflection: string;
  view: string;
}

export interface EndingScene {
  episode: EpisodeIndex;
  title: string;
  clause: string;
  line: string;
}

export interface EndingReport {
  indicators: MetricMap;
  interpretations: Record<MetricKey, string>;
  history: EpisodeResult[];
  scenes: EndingScene[];
  citizens: EndingCitizen[];
  strengths: string[];
  tensions: string[];
  questions: string[];
}

export interface CompareIndicatorRow {
  key: MetricKey;
  label: string;
  a: number;
  b: number;
  delta: number;
  sentence: string;
}

export interface CompareCitizenRow {
  id: CitizenId;
  name: string;
  role: string;
  needs: { key: NeedKey; a: number; b: number; delta: number }[];
  averageA: number;
  averageB: number;
}

export interface CompareClauseRow {
  slot: string;
  a: string;
  b: string;
  same: boolean;
}

export interface CompareSceneRow {
  episode: EpisodeIndex;
  title: string;
  a: string;
  b: string;
}

export interface CompareResult {
  sameSeed: boolean;
  sameScenario: boolean;
  sameConstitution: boolean;
  seedA: number;
  seedB: number;
  indicatorRows: CompareIndicatorRow[];
  citizenRows: CompareCitizenRow[];
  clauseRows: CompareClauseRow[];
  sceneRows: CompareSceneRow[];
  summary: string[];
}

export interface Settings {
  fontSize: "md" | "lg" | "xl";
  theme: "system" | "light" | "dark";
  reduceMotion: boolean;
  language: "ko" | "en";
}

export interface RunSummary {
  id: string;
  date: string;
  seed: number;
  constitution: string;
  nationName: string;
  indicators: MetricMap;
  topScene: string;
  reflection: { q: string; a: string }[];
}

export interface Draft {
  seed: number;
  nationName: string;
  preamble: string;
  rights: RightId[];
  decision: DecisionId | null;
  budget: Record<BudgetKey, number>;
  duty: DutyId | null;
  prediction: string;
  scenarioId: ScenarioId;
  packs: PackId[];
}

export type ToastKind = "info" | "success" | "error";


export interface CardTextOverride {
  id: RightId | DecisionId | DutyId;
  kind: "right" | "decision" | "duty";
  title: string;
  summary: string;
  hope: string;
  tension: string;
}

export interface CardPackFile {
  format: "mini-nation-cards";
  version: 1;
  cards: CardTextOverride[];
}

export interface MeetingNotes {
  groupName: string;
  recorder: string;
  reasons: [string, string, string, string, string];
  roleNotes: string;
}

export interface ThreeWayBoard {
  scenarioSame: boolean;
  seedSame: boolean;
  indicatorRows: { key: MetricKey; label: string; values: number[] }[];
  clauseRows: { slot: string; values: string[] }[];
  commonGaps: { key: NeedKey; label: string; values: number[]; average: number }[];
}

export interface ClassCharter {
  className: string;
  right1: string;
  right2: string;
  decision: string;
  budgetLesson: number;
  budgetPlay: number;
  budgetCare: number;
  duty: string;
  promise: string;
}

export interface LessonProgress {
  currentStep: number;
  done: number[];
  roles: [string, string, string, string];
  elapsed: number;
  running: boolean;
  startedAt: number | null;
}

export interface NeedBreakdownRow {
  need: NeedKey;
  event: number;
  budget: number;
  rights: number;
  duty: number;
  decision: number;
  total: number;
}
