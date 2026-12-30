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
  {
    id: "digitalcivic",
    title: "디지털 시민권",
    short: "디지털 시민",
    description: "마을이 온라인 공간과 연결망을 함께 써요. 연결 규칙, 온라인 예절, 디지털 격차, 배움과 창작, 혐오와 허위 정보, 시민 평가를 지나요.",
    episodeThemes: {
      1: "연결 규칙", 2: "온라인 예절", 3: "디지털 격차", 4: "배움과 창작", 5: "허위 정보", 6: "디지털 시민 평가",
    },
  },
  {
    id: "water",
    title: "물과 기후",
    short: "물·기후",
    description: "비가 오는 날과 마른 날이 크게 갈려요. 물 사용 규칙, 가뭄, 빗물과 홍수, 절수 아이디어, 물 나누기 분쟁, 기후 돌아보기를 지나요.",
    episodeThemes: {
      1: "물 사용 규칙", 2: "가뭄", 3: "빗물과 홍수", 4: "절수 아이디어", 5: "물 나누기 분쟁", 6: "물·기후 돌아보기",
    },
  },
  {
    id: "care",
    title: "돌봄 경제",
    short: "돌봄",
    description: "아이와 어르신, 아픈 이웃을 함께 돌보는 마을이에요. 돌봄 나누기, 아픈 이웃, 어르신과 아이, 돌봄 배움터, 돌봄 노동 분쟁, 돌봄 평가를 지나요.",
    episodeThemes: {
      1: "돌봄 나누기", 2: "아픈 이웃", 3: "어르신과 아이", 4: "돌봄 배움터", 5: "돌봄 노동 분쟁", 6: "돌봄 돌아보기",
    },
  },
  {
    id: "redev",
    title: "마을 재개발",
    short: "재개발",
    description: "오래된 마을에 새로운 계획이 들어와요. 계획 발표, 이사와 소음, 오래된 이웃, 새 공원과 가게, 집값과 공간 분쟁, 재개발 평가를 지나요.",
    episodeThemes: {
      1: "새 계획 발표", 2: "이사와 소음", 3: "오래된 이웃", 4: "새 공원과 가게", 5: "공간 분쟁", 6: "재개발 평가",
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
