#!/usr/bin/env node
/**
 * 계수표 회귀 리포트.
 * 가능한 조합(권리 쌍 66 × 의사결정 4 × 예산 12 × 의무 5 = 15,840)을 모두 실행해
 * 지표 분포와 균형 불변식을 docs/balance-report.md에 기록한다.
 * 사용법: npm run report:balance  (--write를 붙이면 파일을 새로 씀)
 */
import { createServer } from "vite";
import fs from "node:fs/promises";

const WRITE = process.argv.includes("--write");
const OUT = "docs/balance-report.md";
const server = await createServer({ configFile: false, logLevel: "silent", appType: "custom", server: { middlewareMode: true, hmr: false } });
const sim = await server.ssrLoadModule("/src/domain/simulator.ts");
const bal = await server.ssrLoadModule("/src/data/balance.ts");
const types = await server.ssrLoadModule("/src/domain/types.ts");
const labels = await server.ssrLoadModule("/src/data/labels.ts");
await server.close();

const budgets = [
  { living: 4, educationCulture: 4, safetyEnvironment: 4 },
  { living: 3, educationCulture: 6, safetyEnvironment: 3 },
  { living: 6, educationCulture: 3, safetyEnvironment: 3 },
  { living: 12, educationCulture: 0, safetyEnvironment: 0 },
  { living: 0, educationCulture: 12, safetyEnvironment: 0 },
  { living: 0, educationCulture: 0, safetyEnvironment: 12 },
  { living: 6, educationCulture: 6, safetyEnvironment: 0 },
  { living: 0, educationCulture: 6, safetyEnvironment: 6 },
  { living: 6, educationCulture: 0, safetyEnvironment: 6 },
  { living: 2, educationCulture: 8, safetyEnvironment: 2 },
  { living: 2, educationCulture: 2, safetyEnvironment: 8 },
  { living: 8, educationCulture: 2, safetyEnvironment: 2 },
];

const stats = Object.fromEntries(types.METRIC_KEYS.map((key) => [key, { min: 101, max: -1, sum: 0, values: [] }]));
let count = 0;
let allHigh = 0;
let bestSum = -1;
let bestCombo = "";
const metricKeys = types.METRIC_KEYS;
for (let i = 0; i < types.RIGHT_IDS.length; i += 1) {
  for (let j = i + 1; j < types.RIGHT_IDS.length; j += 1) {
    for (const decision of types.DECISION_IDS) {
      for (const budget of budgets) {
        for (const duty of types.DUTY_IDS) {
          const nation = sim.runFullNation(4821, { seed: 4821, rights: [types.RIGHT_IDS[i], types.RIGHT_IDS[j]], decision, budget, duty });
          const values = metricKeys.map((key) => nation.indicators[key]);
          count += 1;
          for (const key of metricKeys) {
            const s = stats[key];
            const value = nation.indicators[key];
            s.min = Math.min(s.min, value);
            s.max = Math.max(s.max, value);
            s.sum += value;
            s.values.push(value);
          }
          if (values.every((value) => value >= 90)) allHigh += 1;
          const sum = values.reduce((a, b) => a + b, 0);
          if (sum > bestSum) {
            bestSum = sum;
            bestCombo = `${types.RIGHT_IDS[i]}+${types.RIGHT_IDS[j]} / ${decision} / ${budget.living}-${budget.educationCulture}-${budget.safetyEnvironment} / ${duty}`;
          }
        }
      }
    }
  }
}

const failures = [];
if (count !== 15840) failures.push(`조합 수가 15,840이 아니에요: ${count}`);
if (allHigh !== 0) failures.push(`4지표 모두 90 이상인 조합이 있어요: ${allHigh}`);
for (const key of metricKeys) {
  const s = stats[key];
  if (s.min < 0 || s.max > 100) failures.push(`${key} 지표가 0~100 범위를 벗어났어요.`);
  if (s.max - s.min < 10) failures.push(`${key} 지표의 범위가 10 미만이에요.`);
  if (s.max < 60) failures.push(`${key} 지표 최댓값이 60 미만이에요.`);
  if (s.min > 58) failures.push(`${key} 지표 최솟값이 58을 넘어요.`);
}
if (bestSum >= 360) failures.push(`지표 합 최댓값이 360 이상이에요: ${bestSum}`);

const buckets = [0, 40, 50, 60, 70, 80];
function row(key) {
  const s = stats[key];
  const avg = (s.sum / count).toFixed(2);
  const spread = (s.max - s.min).toString();
  return `| ${labels.METRIC_LABELS[key]} | ${s.min} | ${s.max} | ${avg} | ${spread} |`;
}
function bucketRow(key) {
  const s = stats[key];
  const counts = [];
  for (let i = 0; i < buckets.length; i += 1) {
    const lo = buckets[i];
    const hi = i + 1 < buckets.length ? buckets[i + 1] : 101;
    counts.push(s.values.filter((v) => v >= lo && v < hi).length);
  }
  return `| ${labels.METRIC_LABELS[key]} | ${counts.join(" | ")} |`;
}

const report = `# 계수표 균형 회귀 리포트

> 이 파일은 \`npm run report:balance -- --write\`로 자동 생성됩니다. 직접 고치지 말고 계수표(\`src/data/balance.ts\`)를 바꾼 뒤 다시 생성하세요.

- 계수표 버전: **${bal.BALANCE_VERSION}**
- 검증 조합: **${count.toLocaleString("ko-KR")}개** (권리 쌍 66 × 의사결정 4 × 예산 12 × 의무 5, 시드 4821, 기본 시나리오 6개 에피소드)
- 4지표 모두 90 이상인 조합: **${allHigh}개**
- 지표 합(단일 점수 아님, 참고용) 최댓값: **${bestSum}** — \`${bestCombo}\`

## 지표 분포

| 지표 | 최솟값 | 최댓값 | 평균 | 범위 |
| --- | ---: | ---: | ---: | ---: |
${metricKeys.map(row).join("\n")}

## 구간별 조합 수

| 지표 | 0~39 | 40~49 | 50~59 | 60~69 | 70~79 | 80+ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
${metricKeys.map(bucketRow).join("\n")}

## 불변식

- 모든 지표는 0~100 정수이다.
- 어떤 조합도 4지표 모두 90 이상을 얻지 못한다.
- 각 지표는 최댓값 60 이상, 최솟값 58 이하로 충분히 넓게 움직인다(범위 10 이상).
- 지표 합이 360 이상인 조합이 없다.

검사 결과: **${failures.length === 0 ? "통과" : "실패"}**
${failures.length ? "\n" + failures.map((f) => `- ${f}`).join("\n") + "\n" : ""}`;

if (WRITE) {
  await fs.writeFile(OUT, report);
  console.log(`wrote ${OUT}`);
}
if (failures.length > 0) {
  console.error("밸런스 검증 실패:");
  for (const failure of failures) console.error(" -", failure);
  process.exitCode = 1;
} else {
  let existing = "";
  try { existing = await fs.readFile(OUT, "utf8"); } catch {}
  if (existing !== report) {
    console.error(`${OUT}가 현재 계수표와 달라요. npm run report:balance -- --write 로 갱신해 주세요.`);
    process.exitCode = 1;
  } else {
    console.log(`밸런스 리포트 통과: ${count.toLocaleString("ko-KR")}개 조합, 4지표 90+ 독식 ${allHigh}개`);
  }
}
