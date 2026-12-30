import { SCENARIO_BY_ID } from "./scenarios";
import type {
  BudgetKey,
  DecisionContext,
  DecisionId,
  DutyId,
  EpisodeIndex,
  MetricKey,
  NeedKey,
  ProcessKind,
  RightId,
  ScenarioId,
} from "../domain/types";

export const NEED_LABELS: Record<NeedKey, string> = {
  livelihood: "생계",
  safety: "안전",
  respect: "존중",
  health: "건강",
  learning: "학습",
  culture: "문화",
  expression: "표현",
};

export const METRIC_LABELS: Record<MetricKey, string> = {
  freedom: "자유",
  equality: "평등",
  security: "안정",
  participation: "참여",
};

export const METRIC_SHORT: Record<MetricKey, string> = {
  freedom: "자유",
  equality: "평등",
  security: "안정",
  participation: "참여",
};

export const METRIC_MARKS: Record<MetricKey, string> = {
  freedom: "●",
  equality: "▲",
  security: "■",
  participation: "◆",
};

export const BUDGET_LABELS: Record<BudgetKey, string> = {
  living: "생활 기반",
  educationCulture: "교육·문화",
  safetyEnvironment: "안전·환경",
};

export const BUDGET_SHORT_LABELS: Record<BudgetKey, string> = {
  living: "생활",
  educationCulture: "교육·문화",
  safetyEnvironment: "안전·환경",
};

export const DECISION_LABELS: Record<DecisionId, string> = {
  majority: "다수결",
  deliberation: "숙의 합의",
  lottery: "추첨 시민회의",
  delegation: "시민 투표+대표자 위임",
};

export const RIGHT_LABELS: Record<RightId, string> = {
  expression: "표현의 자유",
  education: "교육받을 권리",
  health: "건강할 권리",
  rest: "편히 쉴 권리",
  environment: "환경을 지킬 권리",
  culture: "문화를 즐길 권리",
  privacy: "사생활을 지킬 권리",
  help: "도움을 요청할 권리",
  connection: "연결될 권리",
  forget: "잊힐 권리",
  nature: "동물과 자연을 지킬 권리",
  future: "미래 세대를 지킬 권리",
};

export const DUTY_LABELS: Record<DutyId, string> = {
  tax: "세금 내기",
  neighbor: "이웃 돕기",
  environment: "환경 지키기",
  rules: "규칙 존중하기",
  free: "자유롭게 맡기기",
};

export const CONTEXT_LABELS: Record<DecisionContext, string> = {
  routine: "일상적인 결정",
  urgent: "빠른 결정이 필요한 상황",
  minority: "소수 의견이 갈리는 상황",
  expert: "전문성과 일관성이 필요한 상황",
};

export const PROCESS_LABELS: Record<ProcessKind, string> = {
  fast: "빠르게 결정",
  deliberate: "숙의로 결정",
  lottery: "추첨으로 결정",
  delegated: "투표와 위임으로 결정",
};

export const EPISODE_META: Record<
  EpisodeIndex,
  { title: string; days: string; theme: string }
> = {
  1: { title: "기초 다지기", days: "1~5일", theme: "첫 시민회의" },
  2: { title: "날씨와 생활", days: "6~10일", theme: "날씨 피해" },
  3: { title: "새 시민 맞이", days: "11~15일", theme: "새 이웃" },
  4: { title: "축제와 문화", days: "16~20일", theme: "축제 준비" },
  5: { title: "분쟁과 규칙", days: "21~25일", theme: "이웃 분쟁" },
  6: { title: "한 달 돌아보기", days: "26~30일", theme: "평가와 계획" },
};

export const EPISODE_NUMBERS: EpisodeIndex[] = [1, 2, 3, 4, 5, 6];

export function episodeTheme(scenarioId: ScenarioId, episode: EpisodeIndex): string {
  return SCENARIO_BY_ID[scenarioId]?.episodeThemes[episode] ?? EPISODE_META[episode].theme;
}

export function budgetSummary(budget: Record<BudgetKey, number>): string {
  return `생활 ${budget.living} · 교육·문화 ${budget.educationCulture} · 안전·환경 ${budget.safetyEnvironment}`;
}
