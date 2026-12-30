#!/usr/bin/env node
/**
 * 영어 UI 사전(src/i18n/en.json)을 만드는 개발용 스크립트.
 * - UI 크롤링 결과(임시 파일)와 데이터 문구, 도메인 문장 템플릿을 모아
 *   숫자·고유명사를 자리표시자(⟦n⟧)로 바꾼 뒤 기계 번역해 정적 사전으로 저장한다.
 * - 런타임에는 외부 요청 없이 이 사전만 사용한다.
 * 사용: I18N_CRAWL=/path/i18n-crawl.json node scripts/build-i18n.mjs
 */
import { createServer } from "vite";
import fs from "node:fs/promises";
import path from "node:path";

const CACHE = process.env.I18N_CACHE || "scripts/.i18n-cache.json";
const CRAWL = process.env.I18N_CRAWL || "scripts/.i18n-crawl.json";
const OUT = "src/i18n/en.json";
const OVERRIDES = "scripts/i18n-overrides.json";

const server = await createServer({ configFile: false, logLevel: "silent", appType: "custom", server: { middlewareMode: true, hmr: false } });
const load = (p) => server.ssrLoadModule(p);

const cardsMod = await load("/src/data/cards.ts");
const citizensMod = await load("/src/data/citizens.ts");
const eventsMod = await load("/src/data/events.ts");
const scenariosMod = await load("/src/data/scenarios.ts");
const labelsMod = await load("/src/data/labels.ts");
const guideMod = await load("/src/data/guide.ts");
const balanceMod = await load("/src/data/balance.ts");
const typesMod = await load("/src/domain/types.ts");
const simMod = await load("/src/domain/simulator.ts");
const endingMod = await load("/src/domain/ending.ts");
const compareMod = await load("/src/domain/compare.ts");

const { FULL_CARDS } = cardsMod;
const { CITIZEN_ARCHETYPES } = citizensMod;
const { ALL_EVENTS, EVENTS_BY_SCENARIO } = eventsMod;
const { SCENARIOS, PACK_META } = scenariosMod;
const { NEED_LABELS, METRIC_LABELS, BUDGET_LABELS, BUDGET_SHORT_LABELS, DECISION_LABELS, DUTY_LABELS, CONTEXT_LABELS, PROCESS_LABELS, EPISODE_META, EPISODE_NUMBERS } = labelsMod;
const { LESSON_STEPS, DISCUSSION_QUESTIONS, GROUP_ROLES, TEACHER_NOTES } = guideMod;
const { RIGHT_IDS, DECISION_IDS, DUTY_IDS, SCENARIO_IDS, BUDGET_KEYS } = typesMod;
const { createNation, simulateEpisode, runFullNation, pickEvent } = simMod;
const { buildEnding } = endingMod;
const { compareNations } = compareMod;

function clean(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}

// ── 1. 정적 데이터 문구 ───────────────────────────────────────────
const dataStrings = new Set();
const add = (v) => { if (typeof v === "string" && v.trim() && /[가-힣]/.test(v)) dataStrings.add(clean(v)); };
for (const card of FULL_CARDS) { add(card.title); add(card.summary); add(card.hope); add(card.tension); }
for (const c of CITIZEN_ARCHETYPES) { add(c.name); add(c.role); add(c.story); add(c.worry); }
for (const e of ALL_EVENTS) { add(e.title); add(e.situation); }
for (const s of SCENARIOS) { add(s.title); add(s.short); add(s.description); for (const ep of EPISODE_NUMBERS) add(s.episodeThemes[ep]); }
for (const v of [NEED_LABELS, METRIC_LABELS, BUDGET_LABELS, BUDGET_SHORT_LABELS, DECISION_LABELS, DUTY_LABELS, CONTEXT_LABELS, PROCESS_LABELS]) for (const s of Object.values(v)) add(s);
for (const ep of EPISODE_NUMBERS) { add(EPISODE_META[ep].title); add(EPISODE_META[ep].theme); }
for (const p of Object.values(PACK_META)) { add(p.title); add(p.description); }
for (const step of LESSON_STEPS) { add(step.time); add(step.title); add(step.detail); }
for (const q of DISCUSSION_QUESTIONS) add(q);
for (const r of GROUP_ROLES) { add(r.name); add(r.duty); add(r.question); }
for (const n of TEACHER_NOTES) add(n);

// ── 2. 크롤링한 UI 문구 ───────────────────────────────────────────
const uiStrings = new Set();
try {
  const crawled = JSON.parse(await fs.readFile(CRAWL, "utf8"));
  for (const s of crawled) add(s), uiStrings.add(clean(s));
} catch { console.warn("crawl file not found, skipping UI corpus:", CRAWL); }

// ── 3. 도메인 문장 템플릿 생성 ────────────────────────────────────
const tokens = new Set();
for (const card of FULL_CARDS) tokens.add(card.title);
for (const c of CITIZEN_ARCHETYPES) tokens.add(c.name);
for (const e of ALL_EVENTS) tokens.add(e.title);
for (const s of SCENARIOS) { tokens.add(s.title); for (const ep of EPISODE_NUMBERS) tokens.add(s.episodeThemes[ep]); }
for (const v of [BUDGET_LABELS, CONTEXT_LABELS, PROCESS_LABELS, DECISION_LABELS, DUTY_LABELS]) for (const s of Object.values(v)) tokens.add(s);
const TOKENS = [...tokens].filter((s) => s.length > 1).sort((a, b) => b.length - a.length);

function templatize(text, { useTokens = true, digits = true } = {}) {
  let t = clean(text);
  if (useTokens) {
    for (const token of TOKENS) t = t.split(token).join("\u0001");
  }
  if (digits) t = t.replace(/\d+/g, "\u0001");
  let index = 0;
  return t.replace(/\u0001/g, () => `⟦${index++}⟧`);
}
const domainKeys = new Set();
const collectDomain = (arr) => { for (const s of arr) { const k = templatize(s); if (/[가-힣]/.test(k)) domainKeys.add(k); } };

const seed = 4821;
const rightsPairs = [
  ["expression", "education"],
  ["connection", "future"],
  ["nature", "help"],
  ["rest", "privacy"],
  ["culture", "environment"],
  ["health", "forget"],
];
const budgets = [
  { living: 4, educationCulture: 4, safetyEnvironment: 4 },
  { living: 12, educationCulture: 0, safetyEnvironment: 0 },
  { living: 0, educationCulture: 0, safetyEnvironment: 12 },
];
console.log("simulating episode corpus...");
for (const scenario of SCENARIO_IDS) {
  for (const episode of EPISODE_NUMBERS) {
    for (const event of EVENTS_BY_SCENARIO[scenario][episode]) {
      for (const decision of DECISION_IDS) {
        for (const rights of rightsPairs) {
          for (const duty of DUTY_IDS) {
            for (const budget of budgets) {
              const state = createNation(seed, { seed, rights, decision, budget, duty, scenario });
              const result = simulateEpisode(state, event);
              collectDomain(result.explanations);
              collectDomain([result.sceneLine]);
              collectDomain(result.reactions.map((r) => r.text));
            }
          }
        }
      }
    }
  }
}
console.log("episode templates so far:", domainKeys.size);

console.log("simulating ending/compare corpus...");
const endings = [];
const compareStates = [];
let runCount = 0;
for (const scenario of ["base", "rebuild", "newtech", "growth"]) {
  for (const decision of DECISION_IDS) {
    for (const rights of [["expression", "education"], ["connection", "future"], ["nature", "help"], ["rest", "privacy"], ["culture", "environment"], ["health", "forget"]]) {
      for (const duty of DUTY_IDS) {
        for (const budget of [{ living: 4, educationCulture: 4, safetyEnvironment: 4 }, { living: 3, educationCulture: 6, safetyEnvironment: 3 }, { living: 6, educationCulture: 3, safetyEnvironment: 3 }]) {
          for (const s of [4821]) {
            const state = runFullNation(s, { seed: s, rights, decision, budget, duty, scenario });
            runCount += 1;
            const ending = buildEnding(state);
            collectDomain(ending.strengths);
            collectDomain(ending.tensions);
            for (const citizen of ending.citizens) collectDomain([citizen.reflection, citizen.view]);
            endings.push({ state, ending });
            if (compareStates.length < 40 && (scenario === "base" || scenario === "rebuild")) compareStates.push(state);
          }
        }
      }
    }
  }
}
for (let i = 0; i < compareStates.length; i += 1) {
  for (let j = 1; j <= 3; j += 1) {
    const a = compareStates[i];
    const b = compareStates[(i + j * 3) % compareStates.length];
    const cmp = compareNations(a, b);
    collectDomain(cmp.summary);
    for (const row of cmp.indicatorRows) collectDomain([row.sentence]);
  }
}
console.log("full runs:", runCount, "templates:", domainKeys.size);

// ── 4. 번역할 키 모으기 ───────────────────────────────────────────
const keys = new Map(); // key -> source description
for (const s of dataStrings) keys.set(templatize(s, { useTokens: false }), "data");
for (const s of uiStrings) keys.set(templatize(s, { useTokens: false }), "ui");
for (const k of domainKeys) keys.set(k, "domain");
// 수동 추가 문구(크롤링에 없는 토스트·오류·확인 문구)
const manual = [
  "헌법 코드가 올바르지 않아요. 코드를 다시 확인해 주세요.",
  "헌법 코드가 올바르지 않아요. 코드를 다시 확인해 주세요.",
  "세 번째 헌법 코드가 올바르지 않아요. 코드를 다시 확인해 주세요.",
  "헌법 코드를 복사했어요. 친구에게 붙여넣어 보세요.",
  "복사하지 못했어요. 코드를 길게 눌러 직접 복사해 주세요.",
  "헌법 코드를 복사했어요. 비교 화면이나 친구에게 붙여넣어 보세요.",
  "헌법 코드를 복사했어요. 같은 시드·같은 헌법이면 같은 결과가 나와요.",
  "복사하지 못했어요. 코드를 직접 복사해 주세요.",
  "새 시드로 새 나라를 준비했어요. 이름을 정하고 헌법을 만들어 보세요.",
  "같은 시드로 새 헌법을 준비했어요.",
  "조항 문구를 적용했어요. 빌더와 인쇄 카드에 바로 반영돼요.",
  "조항 문구를 적용했어요. 빌더와 인쇄 카드에 바로 반영돼요.",
  "기본 조항 문구로 되돌렸어요.",
  "기본 조항 문구로 되돌릴까요?",
  "JSON 파일을 내려받았어요.",
  "파일을 만들지 못했어요. ‘JSON 복사’를 이용해 주세요.",
  "파일을 편집기에 불러왔어요. ‘검증하고 적용’을 눌러 주세요.",
  "파일을 읽지 못했어요.",
  "UTF-8 텍스트 JSON 파일인지 확인해 주세요.",
  "JSON 문장을 읽지 못했어요.",
  "쉼표·따옴표·괄호가 빠지지 않았는지 확인해 주세요.",
  "문자열은 큰따옴표(\")로 감싸야 해요.",
  "조항 JSON을 복사했어요.",
  "복사하지 못했어요. 편집기 내용을 직접 선택해 복사해 주세요.",
  "조항 문구를 적용했어요. 빌더와 인쇄 카드에 바로 반영돼요.",
  "조항 문구를 적용했어요. 빌더와 인쇄 카드에 바로 반영돼요.",
  "기록을 삭제했어요.",
  "이 기기의 데이터를 모두 삭제했어요.",
  "저장한 나라를 열까요?",
  "기록을 삭제할까요?",
  "새 헌법으로 30일을 시작할까요?",
  "기본 조항 문구로 되돌릴까요?",
  "이 기기의 데이터를 모두 삭제할까요?",
  "정말 모두 삭제할까요?",
  "모두 삭제",
  "취소",
  "새로 시작",
  "기록 삭제",
  "저장한 나라 열기",
  "계속",
  "확인했어요, 계속",
  "기본 문구로 되돌리기",
  "JSON 파일을 읽지 못했어요.",
];
for (const s of manual) add(s), keys.set(templatize(s, { useTokens: false }), "manual");
// UI에 동적으로 나타나는 공통 짧은 문구
for (const s of [
  "완료", "지금", "예정", "선택", "선택됨", "권리", "의사결정", "책임·의무", "기대", "부담",
  "홈으로", "홈", "설정", "조항 카드", "수업 가이드", "헌법 빌더", "헌법 빌더로 돌아가기",
]) keys.set(templatize(s, { useTokens: false }), "extra");

const cache = JSON.parse(await fs.readFile(CACHE, "utf8").catch(() => "{}"));
let overrides = {};
try { overrides = JSON.parse(await fs.readFile(OVERRIDES, "utf8")); } catch {}

const todo = [...keys.keys()].filter((k) => !(k in cache));
console.log("keys:", keys.size, "to translate:", todo.length);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function translateOne(text) {
  const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=en&dt=t&q=" + encodeURIComponent(text);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      return data[0].map((seg) => seg[0]).join("");
    } catch (err) {
      if (attempt === 4) throw err;
      await sleep(500 * (attempt + 1) ** 2);
    }
  }
}
let cursor = 0;
let done = 0;
const failed = [];
async function worker() {
  while (cursor < todo.length) {
    const key = todo[cursor++];
    try {
      const raw = await translateOne(key);
      const srcPh = (key.match(/⟦\d+⟧/g) || []).sort().join(",");
      const outPh = (raw.match(/⟦\d+⟧/g) || []).sort().join(",");
      if (srcPh !== outPh) { failed.push([key, raw, "placeholder mismatch"]); continue; }
      cache[key] = raw.replace(/\s+/g, " ").trim();
    } catch (err) {
      failed.push([key, String(err), "request failed"]);
    }
    done += 1;
    if (done % 50 === 0) {
      console.log(`translated ${done}/${todo.length}`);
      await fs.writeFile(CACHE, JSON.stringify(cache, null, 0));
    }
  }
}
await Promise.all(Array.from({ length: 6 }, () => worker()));
await fs.writeFile(CACHE, JSON.stringify(cache, null, 0));

const entries = {};
const post = (s) => s
  .replace(/\bSid\b/g, "Seed")
  .replace(/\bSids\b/g, "Seeds")
  .replace(/\bspace\b/g, "block")
  .replace(/\bspaces\b/g, "blocks")
  .replace(/\bSatisfaction\b/g, "satisfaction");
for (const key of keys.keys()) {
  let en = cache[key];
  if (!en) continue;
  entries[key] = post(en);
}
for (const [key, en] of Object.entries(overrides)) entries[key] = en;
// 같은 키가 여러 출처에서 나온 경우 overrides가 최종
const payload = {
  version: 1,
  generatedAt: new Date().toISOString(),
  stats: { entries: Object.keys(entries).length, failed: failed.length },
  entries,
};
await fs.writeFile(OUT, JSON.stringify(payload, null, 2));
console.log("wrote", OUT, "entries:", Object.keys(entries).length, "failed:", failed.length);
if (failed.length) console.log(failed.slice(0, 10));
await server.close();
