import { CITIZEN_ARCHETYPES } from "../data/citizens";
import type { Citizen, CitizenId, CitizenState, NeedKey, NeedMap } from "./types";
import { NEED_KEYS } from "./types";
import { randInt, rngFor, shuffle } from "./rng";

export function emptyNeedMap(value = 50): NeedMap {
  return Object.fromEntries(NEED_KEYS.map((key) => [key, value])) as NeedMap;
}

/**
 * 같은 시드 → 같은 시민 6명.
 * 이름·역할·이야기·걱정은 고정 archetype을 쓰고, 화면 순서·필요 순서·초기 필요(40~65)·
 * 민감도(0.80~1.30)는 시드 RNG로 정한다.
 */
export function createCitizens(seed: number): Citizen[] {
  const rng = rngFor(seed, "citizens");
  const profiles = CITIZEN_ARCHETYPES.map((archetype) => {
    const orderedNeeds = shuffle(archetype.needs, rng) as [NeedKey, NeedKey, NeedKey];
    const initial = emptyNeedMap();
    const sensitivities: Citizen["sensitivities"] = {};
    for (const need of archetype.needs) {
      initial[need] = randInt(rng, 40, 65);
      sensitivities[need] = randInt(rng, 80, 130) / 100;
    }
    return {
      ...archetype,
      needs: orderedNeeds,
      initial,
      sensitivities,
    };
  });
  return shuffle(profiles, rng);
}

export function createCitizenStates(citizens: Citizen[]): CitizenState[] {
  return citizens.map((citizen) => ({
    id: citizen.id,
    needs: { ...citizen.initial },
  }));
}

/** id로 빠르게 찾기 위한 맵. UI 순서가 필요하면 createCitizens가 돌려준 배열을 쓴다. */
export function citizenProfileMap(citizens: Citizen[]): Record<CitizenId, Citizen> {
  return Object.fromEntries(citizens.map((citizen) => [citizen.id, citizen])) as Record<
    CitizenId,
    Citizen
  >;
}

export function getCitizenProfile(seed: number, id: CitizenId): Citizen {
  const found = createCitizens(seed).find((citizen) => citizen.id === id);
  // CITIZEN_ARCHETYPES에 6명이 모두 있으므로 도달하지 않는다.
  if (!found) throw new Error(`Unknown citizen: ${id}`);
  return found;
}

export function clampNeed(value: number): number {
  return Math.min(100, Math.max(0, Math.round(value)));
}
