import { describe, expect, it } from "vitest";
import {
  ALL_CARDS,
  ALL_DECISION_CARDS,
  ALL_DUTY_CARDS,
  ALL_RIGHT_CARDS,
  DECISION_CARDS,
  DUTY_CARDS,
  EXTRA_DECISION_CARDS,
  EXTRA_RIGHT_CARDS,
  FULL_CARDS,
  RIGHT_CARDS,
} from "../../src/data/cards";
import { CITIZEN_ARCHETYPES } from "../../src/data/citizens";
import {
  ALL_EVENTS,
  EVENTS,
  EVENTS_BY_EPISODE,
  EVENTS_BY_SCENARIO,
} from "../../src/data/events";
import { SCENARIOS } from "../../src/data/scenarios";
import { SCENARIO_PACK_EVENTS } from "../../src/data/scenario-events";
import { validateContent } from "../../src/domain/content-check";
import { SCENARIO_IDS } from "../../src/domain/types";

describe("콘텐츠 검증", () => {
  it("검증 스크립트와 같은 검사에서 오류가 없다", () => {
    expect(validateContent()).toEqual([]);
  });

  it("기본 카드 16장 + 확장 카드 5장, 이벤트 144개, 시나리오 8개, 시민 6명이 있다", () => {
    expect(ALL_CARDS).toHaveLength(16);
    expect(RIGHT_CARDS).toHaveLength(8);
    expect(DECISION_CARDS).toHaveLength(3);
    expect(DUTY_CARDS).toHaveLength(5);
    expect(EXTRA_RIGHT_CARDS).toHaveLength(4);
    expect(EXTRA_DECISION_CARDS).toHaveLength(1);
    expect(ALL_RIGHT_CARDS).toHaveLength(12);
    expect(ALL_DECISION_CARDS).toHaveLength(4);
    expect(ALL_DUTY_CARDS).toHaveLength(5);
    expect(FULL_CARDS).toHaveLength(21);
    expect(EVENTS).toHaveLength(18);
    expect(SCENARIO_PACK_EVENTS).toHaveLength(126);
    expect(ALL_EVENTS).toHaveLength(144);
    expect(SCENARIOS).toHaveLength(8);
    expect(CITIZEN_ARCHETYPES).toHaveLength(6);
    for (const episode of [1, 2, 3, 4, 5, 6] as const) {
      expect(EVENTS_BY_EPISODE[episode]).toHaveLength(3);
    }
    for (const scenario of SCENARIO_IDS) {
      expect(Object.keys(EVENTS_BY_SCENARIO[scenario])).toHaveLength(6);
      for (const episode of [1, 2, 3, 4, 5, 6] as const) {
        expect(EVENTS_BY_SCENARIO[scenario][episode], `${scenario}/${episode}`).toHaveLength(3);
      }
    }
    for (const event of ALL_EVENTS) {
      expect([...event.situation].length, event.id).toBeLessThanOrEqual(180);
    }
  });

  it("모든 조항 카드에 기대와 부담 문구가 있다", () => {
    for (const card of FULL_CARDS) {
      expect(card.title.length, card.id).toBeGreaterThan(1);
      expect(card.summary.length, card.id).toBeGreaterThan(5);
      expect(card.hope.length, card.id).toBeGreaterThan(5);
      expect(card.tension.length, card.id).toBeGreaterThan(5);
    }
  });
});
