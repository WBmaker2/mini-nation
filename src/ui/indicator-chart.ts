import {
  METRIC_LABELS,
  METRIC_MARKS,
  NEED_LABELS,
} from "../data/labels";
import type {
  CompareIndicatorRow,
  EpisodeResult,
  MetricKey,
  MetricMap,
  NeedKey,
} from "../domain/types";
import { METRIC_KEYS } from "../domain/types";

let chartSeq = 0;

/** 값(0~100)을 나타내는 가로 막대. 색만으로 구분하지 않도록 옆에 항상 숫자와 라벨을 둔다. */
export function barSvg(value: number, variant = "neutral", marker?: number): string {
  const width = Math.max(0, Math.min(100, value));
  const markerX = marker === undefined ? null : Math.max(0, Math.min(100, marker));
  return `
    <svg class="bar-svg" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect class="bar-track" x="0" y="0" width="100" height="10" rx="0"></rect>
      <rect class="bar-fill bar-${variant}" x="0" y="0" width="${width.toFixed(1)}" height="10"></rect>
      ${markerX === null ? "" : `<line class="bar-marker" x1="${markerX.toFixed(1)}" x2="${markerX.toFixed(1)}" y1="-1" y2="11"></line>`}
    </svg>
  `;
}

/** 지표 4개를 숫자 타일로 보여 준다. delta가 있으면 변화 문장도 함께 읽을 수 있다. */
export function indicatorTiles(
  values: MetricMap,
  options: { before?: MetricMap; linkToResult?: boolean } = {},
): string {
  return `
    <div class="metric-tiles">
      ${METRIC_KEYS.map((metric) => {
        const value = values[metric];
        const before = options.before?.[metric];
        const delta = before === undefined ? null : value - before;
        const deltaText =
          delta === null
            ? ""
            : delta === 0
              ? "변화 없음"
              : delta > 0
                ? `${delta} 올랐어요`
                : `${Math.abs(delta)} 내렸어요`;
        return `
          <div class="metric-tile metric-${metric}">
            <div class="metric-tile-head">
              <span class="metric-mark" aria-hidden="true">${METRIC_MARKS[metric]}</span>
              <span class="metric-label">${METRIC_LABELS[metric]}</span>
            </div>
            <div class="metric-value-row">
              ${
                before === undefined
                  ? ""
                  : `<span class="metric-before">${before}</span><span class="metric-arrow" aria-hidden="true">→</span>`
              }
              <span class="metric-value">${value}</span>
            </div>
            <span class="metric-delta ${delta !== null && delta < 0 ? "is-down" : delta !== null && delta > 0 ? "is-up" : ""}">
              ${deltaText}
            </span>
            ${barSvg(value, `metric-${metric}`)}
          </div>
        `;
      }).join("")}
    </div>
  `;
}

/** 시민의 필요 3개를 이전 값 표시선과 함께 막대로 보여 준다. */
export function needBars(
  needs: { key: NeedKey; before: number; after: number; delta?: number }[],
): string {
  return `
    <ul class="need-bars">
      ${needs
        .map((entry) => {
          const delta = entry.delta ?? entry.after - entry.before;
          const deltaText = delta > 0 ? `${delta} 올랐어요` : delta < 0 ? `${Math.abs(delta)} 내렸어요` : "그대로";
          return `
            <li class="need-row">
              <span class="need-name">${NEED_LABELS[entry.key]}</span>
              <span class="need-visual" aria-hidden="true">${barSvg(entry.after, `need-${entry.key}`, entry.before)}</span>
              <span class="need-values"><span class="sr-only">${NEED_LABELS[entry.key]} </span>${entry.before} → <strong>${entry.after}</strong> <span class="need-delta">${deltaText}</span></span>
            </li>
          `;
        })
        .join("")}
    </ul>
  `;
}

export function historyPoints(
  initial: MetricMap,
  history: EpisodeResult[],
): Record<MetricKey, number[]> {
  const points = {
    freedom: [initial.freedom],
    equality: [initial.equality],
    security: [initial.security],
    participation: [initial.participation],
  } as Record<MetricKey, number[]>;
  for (const result of [...history].sort((a, b) => a.episode - b.episode)) {
    for (const metric of METRIC_KEYS) points[metric].push(result.afterIndicators[metric]);
  }
  return points;
}

/** 결과 화면의 에피소드별 4지표 라인 차트. 같은 값은 옆의 표로도 제공한다. */
export function lineChart(initial: MetricMap, history: EpisodeResult[]): string {
  const seq = ++chartSeq;
  const sorted = [...history].sort((a, b) => a.episode - b.episode);
  const points = historyPoints(initial, sorted);
  const width = 760;
  const height = 300;
  const left = 46;
  const right = 20;
  const top = 24;
  const bottom = 44;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const x = (index: number) => left + (index / 6) * plotW;
  const y = (value: number) => top + (1 - value / 100) * plotH;
  const xLabels = ["시작", "1", "2", "3", "4", "5", "6"];
  const yTicks = [0, 25, 50, 75, 100];

  const summary = METRIC_KEYS.map((metric) => {
    const values = points[metric];
    return `${METRIC_LABELS[metric]} ${values[0]}에서 ${values[values.length - 1]}`;
  }).join(", ");

  return `
    <svg class="line-chart" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="line-chart-title-${seq} line-chart-desc-${seq}">
      <title id="line-chart-title-${seq}">에피소드별 4지표 변화</title>
      <desc id="line-chart-desc-${seq}">${summary}. 정확한 값은 아래 표에 있어요.</desc>
      <rect class="chart-bg" x="0" y="0" width="${width}" height="${height}"></rect>
      ${yTicks
        .map(
          (tick) => `
            <line class="chart-grid" x1="${left}" x2="${width - right}" y1="${y(tick).toFixed(1)}" y2="${y(tick).toFixed(1)}"></line>
            <text class="chart-axis-label" x="${left - 10}" y="${(y(tick) + 4).toFixed(1)}" text-anchor="end">${tick}</text>
          `,
        )
        .join("")}
      ${xLabels
        .map(
          (label, index) => `
            <line class="chart-grid chart-grid-v" x1="${x(index).toFixed(1)}" x2="${x(index).toFixed(1)}" y1="${top}" y2="${height - bottom}"></line>
            <text class="chart-axis-label" x="${x(index).toFixed(1)}" y="${height - 16}" text-anchor="middle">${label}</text>
          `,
        )
        .join("")}
      <text class="chart-axis-caption" x="${left + plotW / 2}" y="${height - 2}" text-anchor="middle">에피소드</text>
      ${METRIC_KEYS.map((metric) => {
        const coords = points[metric].map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
        return `
          <polyline class="chart-line metric-${metric}" points="${coords}"></polyline>
          ${points[metric]
            .map(
              (value, index) =>
                `<circle class="chart-dot metric-${metric}" cx="${x(index).toFixed(1)}" cy="${y(value).toFixed(1)}" r="${index === 6 ? 4.5 : 3.2}"></circle>`,
            )
            .join("")}
        `;
      }).join("")}
    </svg>
    <ul class="chart-legend" aria-label="지표 범례">
      ${METRIC_KEYS.map(
        (metric) => `
          <li class="legend-item">
            <span class="legend-swatch legend-${metric}" aria-hidden="true"></span>
            <span class="legend-mark" aria-hidden="true">${METRIC_MARKS[metric]}</span>
            <span>${METRIC_LABELS[metric]}</span>
          </li>`,
      ).join("")}
    </ul>
  `;
}

export function indicatorHistoryTable(initial: MetricMap, history: EpisodeResult[]): string {
  const sorted = [...history].sort((a, b) => a.episode - b.episode);
  const columns = ["시작", ...sorted.map((result) => `${result.episode}회`), "최종"];
  return `
    <div class="table-scroll">
      <table class="data-table history-table">
        <caption>에피소드별 지표 값 (0~100)</caption>
        <thead>
          <tr>
            <th scope="col">지표</th>
            ${columns.map((column) => `<th scope="col">${column}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${METRIC_KEYS.map((metric) => {
            const values = [
              initial[metric],
              ...sorted.map((result) => result.afterIndicators[metric]),
            ];
            return `
              <tr>
                <th scope="row"><span class="row-mark" aria-hidden="true">${METRIC_MARKS[metric]}</span>${METRIC_LABELS[metric]}</th>
                ${values.map((value) => `<td>${value}</td>`).join("")}
                <td><strong>${values[values.length - 1]}</strong></td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;
}

/** 비교 화면의 지표 나란히 보기: 내 헌법(잉크)과 비교 헌법(강조색) 막대를 두 줄로 그린다. */
export function compareBars(rows: CompareIndicatorRow[]): string {
  const seq = ++chartSeq;
  const width = 600;
  const height = 268;
  const left = 74;
  const right = 26;
  const top = 34;
  const rowH = 54;
  const barW = width - left - right;
  const x = (value: number) => left + (Math.max(0, Math.min(100, value)) / 100) * barW;
  const ticks = [0, 25, 50, 75, 100];

  return `
    <svg class="compare-chart" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="compare-chart-title-${seq} compare-chart-desc-${seq}">
      <title id="compare-chart-title-${seq}">두 헌법의 지표 비교</title>
      <desc id="compare-chart-desc-${seq}">${rows
        .map((row) => `${row.label}: 내 헌법 ${row.a}, 비교 헌법 ${row.b}`)
        .join(". ")}. 정확한 값은 아래 표에 있어요.</desc>
      <rect class="chart-bg" x="0" y="0" width="${width}" height="${height}"></rect>
      <g class="compare-legend">
        <rect class="compare-swatch-a" x="${left}" y="10" width="14" height="10"></rect>
        <text class="chart-axis-label" x="${left + 20}" y="19">내 헌법</text>
        <rect class="compare-swatch-b" x="${left + 96}" y="10" width="14" height="10"></rect>
        <text class="chart-axis-label" x="${left + 116}" y="19">비교 헌법</text>
      </g>
      ${ticks
        .map(
          (tick) => `
            <line class="chart-grid" x1="${x(tick).toFixed(1)}" x2="${x(tick).toFixed(1)}" y1="30" y2="${height - 18}"></line>
            <text class="chart-axis-label" x="${x(tick).toFixed(1)}" y="${height - 4}" text-anchor="middle">${tick}</text>
          `,
        )
        .join("")}
      ${rows
        .map((row, index) => {
          const baseY = top + 12 + index * rowH;
          return `
            <text class="compare-row-label" x="0" y="${baseY + 25}">${METRIC_LABELS[row.key]}</text>
            <rect class="bar-track" x="${left}" y="${baseY}" width="${barW}" height="13"></rect>
            <rect class="compare-bar-a" x="${left}" y="${baseY}" width="${Math.max(0, x(row.a) - left).toFixed(1)}" height="13"></rect>
            <rect class="bar-track" x="${left}" y="${baseY + 19}" width="${barW}" height="13"></rect>
            <rect class="compare-bar-b" x="${left}" y="${baseY + 19}" width="${Math.max(0, x(row.b) - left).toFixed(1)}" height="13"></rect>
            <text class="compare-value-label" x="${(x(row.a) + 5).toFixed(1)}" y="${baseY + 11}">${row.a}</text>
            <text class="compare-value-label" x="${(x(row.b) + 5).toFixed(1)}" y="${baseY + 30}">${row.b}</text>
          `;
        })
        .join("")}
    </svg>
  `;
}
