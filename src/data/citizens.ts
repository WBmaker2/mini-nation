import type { Citizen, CitizenId } from "../domain/types";

export type CitizenArchetype = Pick<
  Citizen,
  "id" | "name" | "role" | "story" | "needs" | "worry"
>;

/**
 * 6명의 가상 시민. 특정 직업·성별·종교·국적을 부정적으로 그리지 않도록
 * 역할은 중립적인 생활 서술로만 적는다. 이름·역할은 고정이고, 필요 순서·초기값·민감도는 시드로 달라진다.
 */
export const CITIZEN_ARCHETYPES: Citizen[] = [
  {
    id: "c1",
    name: "보리",
    role: "농사를 짓는 시민",
    story: "아침 일찍 밭에 나가 온종일 흙을 만져요. 마을 장터에 먹거리를 내다 팔아요.",
    needs: ["livelihood", "safety", "respect"],
    initial: { livelihood: 50, safety: 50, respect: 50, health: 50, learning: 50, culture: 50, expression: 50 },
    worry: "날씨가 나빠지면 한 달 수입이 줄어요.",
    sensitivities: {},
  },
  {
    id: "c2",
    name: "하람",
    role: "공부하는 시민",
    story: "마을 도서관과 학교를 오가며 새로운 것을 배워요. 배운 것을 이웃과 나누고 싶어 해요.",
    needs: ["learning", "respect", "health"],
    initial: { livelihood: 50, safety: 50, respect: 50, health: 50, learning: 50, culture: 50, expression: 50 },
    worry: "학교와 도서관이 멀어요.",
    sensitivities: {},
  },
  {
    id: "c3",
    name: "소담",
    role: "가게를 하는 시민",
    story: "골목 입구에서 작은 가게를 열어요. 손님과 이야기를 나누며 동네 소식을 가장 먼저 들어요.",
    needs: ["livelihood", "respect", "culture"],
    initial: { livelihood: 50, safety: 50, respect: 50, health: 50, learning: 50, culture: 50, expression: 50 },
    worry: "손님이 줄면 가게를 이어 가기 어려워요.",
    sensitivities: {},
  },
  {
    id: "c4",
    name: "이든",
    role: "그림을 그리는 시민",
    story: "작은 방에서 그림을 그려요. 마을 사람들에게 작품을 보여 줄 작은 전시를 꿈꿔요.",
    needs: ["culture", "expression", "livelihood"],
    initial: { livelihood: 50, safety: 50, respect: 50, health: 50, learning: 50, culture: 50, expression: 50 },
    worry: "작품을 보여 줄 곳이 많지 않아요.",
    sensitivities: {},
  },
  {
    id: "c5",
    name: "나루",
    role: "공장에서 일하는 시민",
    story: "마을 공장에서 기계를 다뤄요. 일이 끝나면 동네 한 바퀴를 걸으며 쉬어요.",
    needs: ["health", "livelihood", "safety"],
    initial: { livelihood: 50, safety: 50, respect: 50, health: 50, learning: 50, culture: 50, expression: 50 },
    worry: "일터 공기가 나빠지면 건강이 걱정돼요.",
    sensitivities: {},
  },
  {
    id: "c6",
    name: "여울",
    role: "새로 이사 온 시민",
    story: "이번 달에 이 마을에 처음 왔어요. 아직 아는 사람이 적고 마을 규칙도 하나씩 배우는 중이에요.",
    needs: ["respect", "livelihood", "safety"],
    initial: { livelihood: 50, safety: 50, respect: 50, health: 50, learning: 50, culture: 50, expression: 50 },
    worry: "이 마을 규칙을 아직 잘 몰라요.",
    sensitivities: {},
  },
];

export const CITIZEN_BY_ID: Record<CitizenId, Citizen> = Object.fromEntries(
  CITIZEN_ARCHETYPES.map((citizen) => [citizen.id, citizen]),
) as Record<CitizenId, Citizen>;

export const CITIZENS_BY_ID_ORDER: CitizenId[] = ["c1", "c2", "c3", "c4", "c5", "c6"];
