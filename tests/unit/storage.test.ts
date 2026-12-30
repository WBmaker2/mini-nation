// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { encodeConstitution } from "../../src/domain/constitution";
import { runFullNation } from "../../src/domain/simulator";
import type {
  CardPackFile,
  Constitution,
  Draft,
  MeetingNotes,
  RunSummary,
  Settings,
} from "../../src/domain/types";
import {
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  addRun,
  cleanMultiline,
  exportBackupBundle,
  importBackupBundle,
  loadClassCharter,
  loadLessonProgress,
  saveClassCharter,
  saveLessonProgress,
  cleanSingleLine,
  clearAllData,
  loadCustomCardPack,
  loadDraft,
  loadMeetingNotes,
  loadRuns,
  loadSettings,
  loadState,
  removeRun,
  resetMemoryStore,
  saveCustomCardPack,
  saveDraft,
  saveMeetingNotes,
  saveSettings,
  saveState,
} from "../../src/storage/local";

const constitution: Constitution = {
  seed: 4821,
  rights: ["expression", "education"],
  decision: "majority",
  budget: { living: 4, educationCulture: 6, safetyEnvironment: 2 },
  duty: "neighbor",
};

function makeRun(index: number): RunSummary {
  const state = runFullNation(4821 + index, constitution, { nationName: `나라 ${index}` });
  return {
    id: `run-${index}`,
    date: "2026-12-30T10:00:00.000Z",
    seed: state.seed,
    constitution: encodeConstitution(state.constitution),
    nationName: state.nationName,
    indicators: state.indicators,
    topScene: "장면",
    reflection: [{ q: "질문", a: "답" }],
  };
}

beforeEach(() => {
  clearAllData();
  resetMemoryStore();
});

describe("저장·복원", () => {
  it("진행 상태를 저장하고 그대로 복원한다", () => {
    const state = runFullNation(4821, constitution, { nationName: "미리내 나라", preamble: "함께하는 나라" });
    state.finalReflection = [{ q: "가장 마음에 드는 조항은 무엇인가요?", a: "표현의 자유" }];
    expect(saveState(state)).toBeUndefined();
    const loaded = loadState();
    expect(loaded).not.toBeNull();
    expect(loaded!.nationName).toBe("미리내 나라");
    expect(loaded!.preamble).toBe("함께하는 나라");
    expect(loaded!.results).toHaveLength(6);
    expect(loaded!.finalReflection[0].a).toBe("표현의 자유");
    expect(loaded!.indicators).toEqual(state.indicators);
  });

  it("완료 기록은 최신순 최대 5개만 남기고 같은 id는 교체한다", () => {
    for (let index = 0; index < 7; index += 1) {
      addRun(makeRun(index));
    }
    const runs = loadRuns();
    expect(runs).toHaveLength(5);
    expect(runs.map((run) => run.id)).toEqual(["run-6", "run-5", "run-4", "run-3", "run-2"]);

    const updated = { ...makeRun(4), nationName: "고친 이름" };
    addRun(updated);
    const after = loadRuns();
    expect(after).toHaveLength(5);
    expect(after[0].id).toBe("run-4");
    expect(after[0].nationName).toBe("고친 이름");
    expect(new Set(after.map((run) => run.id)).size).toBe(5);

    removeRun("run-4");
    expect(loadRuns().map((run) => run.id)).not.toContain("run-4");
    expect(loadRuns()).toHaveLength(4);
  });

  it("기록에는 로컬 이름·서문이 아니라 코드만 들어간다", () => {
    const state = runFullNation(4822, constitution, { nationName: "비밀 이름", preamble: "비밀 서문" });
    const run = makeRun(1);
    expect(run.constitution).toBe(encodeConstitution(state.constitution));
    expect(JSON.stringify(run)).not.toContain("비밀");
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.runs) ?? "[]");
    expect(JSON.stringify(parsed)).not.toContain("미리내");
  });

  it("설정을 저장·복원하고 잘못된 값은 기본값으로 되돌린다", () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    const settings: Settings = { fontSize: "xl", theme: "dark", reduceMotion: true, language: "ko" };
    saveSettings(settings);
    expect(loadSettings()).toEqual(settings);
    localStorage.setItem(STORAGE_KEYS.settings, '{"fontSize":"giant","theme":"neon","reduceMotion":"yes"}');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("초안을 저장·복원한다", () => {
    const draft: Draft = {
      seed: 4821,
      nationName: "미리내",
      preamble: "",
      rights: ["expression", "help"],
      decision: "deliberation",
      budget: { living: 4, educationCulture: 4, safetyEnvironment: 4 },
      duty: "tax",
      prediction: "새 시민이 더 만족할 것 같아요.",
      scenarioId: "newtech",
      packs: ["digital", "delegation"],
    };
    saveDraft(draft);
    expect(loadDraft()).toEqual(draft);
  });

  it("망가진 저장 데이터는 무시하고 null을 돌려준다", () => {
    localStorage.setItem(STORAGE_KEYS.state, "{broken");
    expect(loadState()).toBeNull();
    localStorage.setItem(STORAGE_KEYS.state, JSON.stringify({ version: 1, seed: 1 }));
    expect(loadState()).toBeNull();
    localStorage.setItem(STORAGE_KEYS.runs, JSON.stringify([{ id: "bad" }, makeRun(1)]));
    expect(loadRuns()).toHaveLength(1);
    localStorage.setItem(
      STORAGE_KEYS.draft,
      JSON.stringify({ ...loadDraftFallback(), rights: ["expression", "expression"] }),
    );
    expect(loadDraft()).toBeNull();
  });

  it("데이터 전체 삭제는 상태·기록·설정·초안을 모두 지운다", () => {
    saveState(runFullNation(4821, constitution));
    addRun(makeRun(1));
    saveSettings({ fontSize: "lg", theme: "light", reduceMotion: false, language: "en" });
    saveDraft({
      seed: 1,
      nationName: "",
      preamble: "",
      rights: [],
      decision: null,
      budget: { living: 4, educationCulture: 4, safetyEnvironment: 4 },
      duty: null,
      prediction: "",
      scenarioId: "base",
      packs: [],
    });
    clearAllData();
    expect(loadState()).toBeNull();
    expect(loadRuns()).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEYS.settings)).toBeNull();
    expect(loadDraft()).toBeNull();
  });

  it("모든 사용자 입력은 제어문자를 지우고 길이를 제한한다", () => {
    expect(cleanSingleLine("안녕\u0000하세요\n반가워요", 5)).toBe("안녕 하세");
    expect(cleanSingleLine("가".repeat(40), 12)).toHaveLength(12);
    expect(cleanSingleLine(123, 12)).toBe("");
    expect(cleanMultiline("첫 줄\n\n둘째 줄\u0007", 100)).toBe("첫 줄\n둘째 줄");
  });
});

function loadDraftFallback(): Draft {
  return {
    seed: 1,
    nationName: "",
    preamble: "",
    rights: [],
    decision: null,
    budget: { living: 4, educationCulture: 4, safetyEnvironment: 4 },
    duty: null,
    prediction: "",
    scenarioId: "base",
    packs: [],
  };
}


describe("Phase 4 저장", () => {
  it("모둠 회의 메모를 저장하고 제어문자·길이를 정리한다", () => {
    expect(loadMeetingNotes().reasons).toEqual(["", "", "", "", ""]);
    const notes: MeetingNotes = {
      groupName: "3모둠",
      recorder: "기록관",
      reasons: ["이유1", "이유2", "이유3", "이유4", "이유5"],
      roleNotes: "발표 순서\n역할 나누기",
    };
    saveMeetingNotes(notes);
    expect(loadMeetingNotes()).toEqual(notes);
    saveMeetingNotes({
      ...notes,
      groupName: "가".repeat(40),
      reasons: ["나".repeat(200), "", "", "", ""],
      roleNotes: "첫 줄\n\n둘째 줄",
    });
    const loaded = loadMeetingNotes();
    expect(loaded.groupName).toHaveLength(24);
    expect(loaded.reasons[0]).toHaveLength(140);
    expect(loaded.roleNotes).toBe("첫 줄\n둘째 줄");
  });

  it("진행 상태의 시나리오와 확장 조항을 저장·복원한다", () => {
    const state = runFullNation(4821, {
      ...constitution,
      rights: ["connection", "future"],
      decision: "delegation",
      scenario: "growth",
    });
    saveState(state);
    const loaded = loadState();
    expect(loaded).not.toBeNull();
    expect(loaded!.scenario).toBe("growth");
    expect(loaded!.constitution.scenario).toBe("growth");
    expect(loaded!.constitution.rights).toEqual(["connection", "future"]);
    expect(loaded!.constitution.decision).toBe("delegation");
    const run = makeRun(2);
    run.constitution = encodeConstitution({ ...state.constitution, scenario: "growth", decision: "delegation", rights: ["connection", "future"] });
    run.seed = 4821;
    addRun(run);
    expect(loadRuns()[0].constitution).toContain(".growth");
  });

  it("교사용 조항 팩 파일을 저장·복원하고 전체 삭제 때 함께 지운다", () => {
    const pack: CardPackFile = {
      format: "mini-nation-cards",
      version: 1,
      cards: [
        {
          id: "expression",
          kind: "right",
          title: "생각을 말할 권리",
          summary: "요약",
          hope: "기대",
          tension: "부담",
        },
      ],
    };
    expect(loadCustomCardPack()).toBeNull();
    saveCustomCardPack(pack);
    expect(loadCustomCardPack()).toEqual(pack);
    clearAllData();
    expect(loadCustomCardPack()).toBeNull();
  });
});


describe("개선 단계 저장", () => {
  it("우리 반 헌법과 수업 진행 상태를 저장·복원한다", () => {
    saveClassCharter({
      className: "6학년 3반",
      right1: "누구나 의견을 말해요",
      right2: "쉬고 싶을 때 쉬어요",
      decision: "숙의 합의",
      budgetLesson: 5,
      budgetPlay: 3,
      budgetCare: 4,
      duty: "서로의 이야기를 끝까지 들어요",
      promise: "매일 아침 인사해요",
    });
    const charter = loadClassCharter();
    expect(charter.className).toBe("6학년 3반");
    expect(charter.budgetLesson + charter.budgetPlay + charter.budgetCare).toBe(12);
    saveLessonProgress({ currentStep: 2, done: [0, 1, 1], roles: ["하람", "", "", ""], elapsed: 632, running: true, startedAt: 123456 });
    const lesson = loadLessonProgress();
    expect(lesson.currentStep).toBe(2);
    expect(lesson.done).toEqual([0, 1]);
    expect(lesson.elapsed).toBe(632);
    expect(lesson.running).toBe(true);
    expect(lesson.roles[0]).toBe("하람");
  });

  it("에피소드 성찰 메모가 있는 상태를 저장·복원하고, 없던 예전 상태도 빈 메모로 읽는다", () => {
    const state = runFullNation(4821, constitution, { nationName: "메모 나라" });
    state.episodeNotes = [{ episode: 1, satisfied: "하람", uneasy: "나루", note: "질문이 좋았어요." }];
    saveState(state);
    expect(loadState()!.episodeNotes).toEqual(state.episodeNotes);
    const legacy = JSON.parse(JSON.stringify(state));
    delete legacy.episodeNotes;
    localStorage.setItem(STORAGE_KEYS.state, JSON.stringify(legacy));
    const loaded = loadState();
    expect(loaded).not.toBeNull();
    expect(loaded!.episodeNotes).toEqual([]);
  });

  it("백업 번들로 내보내고 다시 가져오며, 잘못된 백업은 거부한다", () => {
    addRun(makeRun(1));
    saveClassCharter({ ...loadClassCharter(), className: "백업 반" });
    const bundle = exportBackupBundle();
    expect(bundle.format).toBe("mini-nation-backup");
    expect(bundle.version).toBe(1);
    expect(bundle.data.runs).toBeDefined();
    expect(bundle.data.classCharter).toBeDefined();
    clearAllData();
    expect(loadRuns()).toEqual([]);
    const result = importBackupBundle(bundle);
    expect(result.ok).toBe(true);
    expect(result.imported).toContain("runs");
    expect(loadRuns()).toHaveLength(1);
    expect(loadClassCharter().className).toBe("백업 반");
    expect(importBackupBundle({ format: "other", version: 1, data: {} }).ok).toBe(false);
    expect(importBackupBundle({ format: "mini-nation-backup", version: 2, data: {} }).ok).toBe(false);
    expect(importBackupBundle(null).ok).toBe(false);
  });
});
