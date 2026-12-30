import type { EpisodeIndex, PackId, ScenarioId } from "../domain/types";

export interface ScenarioMeta {
  id: ScenarioId;
  title: string;
  short: string;
  description: string;
  episodeThemes: Record<EpisodeIndex, string>;
}

export const SCENARIOS: ScenarioMeta[] = [
  {
    id: "base",
    title: "기본 · 작은 나라의 30일",
    short: "기본",
    description: "6명의 시민이 사는 작은 나라에서 첫 시민회의, 날씨, 새 이웃, 축제, 분쟁, 한 달 평가를 지나요.",
    episodeThemes: {
      1: "첫 시민회의",
      2: "날씨 피해",
      3: "새 이웃",
      4: "축제 준비",
      5: "이웃 분쟁",
      6: "평가와 계획",
    },
  },
  {
    id: "rebuild",
    title: "재난 이후 재건",
    short: "재건",
    description: "큰 바람이 지나간 뒤 마을을 다시 세워요. 임시 거처, 물자 배분, 돌봄, 안전한 집, 재건 우선순위, 회복 평가가 이어져요.",
    episodeThemes: {
      1: "임시 거처",
      2: "물자 나누기",
      3: "돌봄과 회복",
      4: "다시 여는 학교",
      5: "재건 순서",
      6: "회복 평가",
    },
  },
  {
    id: "newtech",
    title: "새 기술이 온 마을",
    short: "새 기술",
    description: "마을에 새로운 연결망과 자동화 기계가 들어와요. 연결 방식, 정보 보호, 일자리 변화, 기술 교육, 규칙, 기술 돌아보기를 지나요.",
    episodeThemes: {
      1: "연결망 개통",
      2: "정보와 기록",
      3: "일자리 변화",
      4: "배움의 기회",
      5: "기술 규칙",
      6: "기술 돌아보기",
    },
  },
  {
    id: "growth",
    title: "인구가 두 배로",
    short: "인구 증가",
    description: "한 달 사이 마을 인구가 두 배가 돼요. 새 집, 물과 교통, 새 이웃, 축제와 학교, 공간 분쟁, 다음 계획을 지나요.",
    episodeThemes: {
      1: "새 집 짓기",
      2: "물과 교통",
      3: "새 이웃 맞이",
      4: "축제와 학교",
      5: "공간 분쟁",
      6: "다음 계획",
    },
  },
];

export const SCENARIO_BY_ID: Record<ScenarioId, ScenarioMeta> = Object.fromEntries(
  SCENARIOS.map((scenario) => [scenario.id, scenario]),
) as Record<ScenarioId, ScenarioMeta>;

export const PACK_META: Record<
  PackId,
  { title: string; description: string; kind: "right" | "decision" }
> = {
  digital: {
    title: "디지털 권리 팩",
    description: "연결될 권리 · 잊힐 권리",
    kind: "right",
  },
  nature: {
    title: "동물·자연 권리 팩",
    description: "동물과 자연을 지킬 권리",
    kind: "right",
  },
  future: {
    title: "미래 세대 권리 팩",
    description: "미래 세대를 지킬 권리",
    kind: "right",
  },
  delegation: {
    title: "대표자 위임 결정 팩",
    description: "시민 투표 + 대표자 위임",
    kind: "decision",
  },
};

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === "string" && SCENARIOS.some((scenario) => scenario.id === value);
}
