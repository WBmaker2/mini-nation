import { esc, qs, qsa } from "../app/dom";
import { navigate } from "../app/router";
import { getOrPlayCurrentEpisode, goToNextEpisode, setEpisodeNote, store } from "../app/store";
import { BUDGET_LABELS, CONTEXT_LABELS, EPISODE_META, EPISODE_NUMBERS, NEED_LABELS, episodeTheme } from "../data/labels";
import { L } from "../i18n";
import { getDecisionTitle, getDutyCard, getDutyTitle, getRightTitle } from "../data/cards";
import { createCitizens, citizenProfileMap } from "../domain/citizens";
import { pickEvent } from "../domain/simulator";
import type { EpisodeIndex, NationState } from "../domain/types";
import { citizenDeltaCard } from "./citizen-card";
import { indicatorTiles } from "./indicator-chart";
import { renderShell } from "./shell";

function railStatus(state: NationState, episode: EpisodeIndex): "done" | "current" | "upcoming" {
  if (episode < state.episodeIndex) return "done";
  if (episode === state.episodeIndex) return "current";
  return "upcoming";
}

function railHtml(state: NationState): string {
  return `
    <ol class="episode-rail" aria-label="30일 타임라인">
      ${EPISODE_NUMBERS.map((episode) => {
        const status = railStatus(state, episode);
        const statusText = status === "done" ? "완료" : status === "current" ? "지금" : "예정";
        return `
          <li class="rail-step is-${status}"${status === "current" ? ' aria-current="step"' : ""}>
            <span class="rail-num">${String(episode).padStart(2, "0")}</span>
            <span class="rail-body">
              <strong>${esc(episodeTheme(state.scenario, episode))}</strong>
              <span class="rail-days">${esc(EPISODE_META[episode].days)} · ${statusText}</span>
            </span>
          </li>
        `;
      }).join("")}
    </ol>
  `;
}

function breakdownHtml(result: ReturnType<typeof getOrPlayCurrentEpisode>): string {
  if (!result.breakdown || result.breakdown.length === 0) return "";
  const byNeed = new Map<string, { event: number; budget: number; rights: number; duty: number; decision: number; total: number; count: number }>();
  for (const row of result.breakdown) {
    const entry = byNeed.get(row.need) ?? { event: 0, budget: 0, rights: 0, duty: 0, decision: 0, total: 0, count: 0 };
    entry.event += row.event;
    entry.budget += row.budget;
    entry.rights += row.rights;
    entry.duty += row.duty;
    entry.decision += row.decision;
    entry.total += row.total;
    entry.count += 1;
    byNeed.set(row.need, entry);
  }
  const fmt = (value: number) => {
    const rounded = Math.round(value * 10) / 10;
    return rounded > 0 ? `+${rounded}` : String(rounded);
  };
  const rows = [...byNeed.entries()];
  return `
    <h3 class="why-subtitle">${L("필요별 기여도 분해 (시민 평균, 점)", "Contribution breakdown by need (citizen average, points)")}</h3>
    <div class="table-scroll">
      <table class="data-table why-breakdown-table">
        <caption>${L("이번 에피소드에서 필요 변화를 만든 몫", "What moved each need in this episode")}</caption>
        <thead>
          <tr>
            <th scope="col">${L("필요", "Need")}</th>
            <th scope="col">${L("사건 압력", "Event pressure")}</th>
            <th scope="col">${L("예산", "Budget")}</th>
            <th scope="col">${L("권리", "Rights")}</th>
            <th scope="col">${L("의무", "Duty")}</th>
            <th scope="col">${L("의사결정", "Decision")}</th>
            <th scope="col">${L("합계", "Total")}</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              ([need, entry]) => `
                <tr>
                  <th scope="row">${NEED_LABELS[need as keyof typeof NEED_LABELS]}</th>
                  <td>${fmt(entry.event / entry.count)}</td>
                  <td>${fmt(entry.budget / entry.count)}</td>
                  <td>${fmt(entry.rights / entry.count)}</td>
                  <td>${fmt(entry.duty / entry.count)}</td>
                  <td>${fmt(entry.decision / entry.count)}</td>
                  <td><strong>${fmt(entry.total / entry.count)}</strong></td>
                </tr>`,
            )
            .join("")}
        </tbody>
      </table>
    </div>
    <p class="why-note">${L("예산 몫은 사건 압력을 예산이 키우거나 줄인 정도예요. 부정적인 사건 압력에는 예산이 완화 요인으로 작용해 +(플러스)로 나타나요. 시민마다 활성 필요 3개만 계산하므로 표의 평균은 그 필요를 가진 시민들의 평균이에요.", "The budget column shows how much the budget amplified or cushioned the event pressure. For negative pressure, budget relief appears as a positive value. Only each citizen's three active needs are counted, so averages include only citizens with that need.")}</p>
  `;
}

function episodeNoteHtml(state: NationState, current: number): string {
  const note = state.episodeNotes?.find((entry) => entry.episode === current);
  return `
    <section class="content-section episode-note-section" aria-labelledby="episode-note-title">
      <h2 id="episode-note-title">${L("이번 결정, 누가 만족하고 누가 불편했나요?", "Who was satisfied and who was uneasy?")}</h2>
      <p class="section-hint">${L("다음으로 넘어가기 전에 한 줄씩 적어 두면 결과 화면과 인쇄 요약에 모여요. 선택 사항이에요.", "Jot a line before moving on. Your notes collect on the results screen and printed summary. Optional.")}</p>
      <div class="episode-note-grid">
        <div class="field">
          <label for="episode-note-satisfied">${L("가장 만족했을 시민", "Most satisfied citizen")}</label>
          <input id="episode-note-satisfied" class="input" type="text" maxlength="30" autocomplete="off" data-episode-note="satisfied" value="${esc(note?.satisfied ?? "")}" placeholder="${L("이름이나 짧은 메모", "Name or short note")}" />
        </div>
        <div class="field">
          <label for="episode-note-uneasy">${L("가장 불편했을 시민", "Most uneasy citizen")}</label>
          <input id="episode-note-uneasy" class="input" type="text" maxlength="30" autocomplete="off" data-episode-note="uneasy" value="${esc(note?.uneasy ?? "")}" placeholder="${L("이름이나 짧은 메모", "Name or short note")}" />
        </div>
        <div class="field episode-note-wide">
          <label for="episode-note-text">${L("한 줄 메모", "One-line note")} <span class="label-note">${L("최대 140자", "up to 140 characters")}</span></label>
          <input id="episode-note-text" class="input" type="text" maxlength="140" autocomplete="off" data-episode-note="note" value="${esc(note?.note ?? "")}" placeholder="${L("왜 그렇게 생각했나요?", "Why do you think so?")}" />
        </div>
      </div>
    </section>
  `;
}

function whyTableHtml(state: NationState, result: ReturnType<typeof getOrPlayCurrentEpisode>, event: ReturnType<typeof pickEvent>): string {
  const constitution = state.constitution;
  const matched = result.matchedRights.map(getRightTitle).join(", ");
  const processTitle = getDecisionTitle(constitution.decision);
  const dutyTitle = getDutyTitle(constitution.duty);
  const dutyCard = getDutyCard(constitution.duty);
  const domainText = event.domains
    .map((key) => `${BUDGET_LABELS[key]} ${constitution.budget[key]}칸`)
    .join(" · ");
  return `
    <div class="table-scroll">
      <table class="data-table why-table">
        <caption>이 사건의 결과에 작용한 값</caption>
        <tbody>
          <tr>
            <th scope="row">사건 상황</th>
            <td>${CONTEXT_LABELS[event.context]} → ${esc(processTitle)}의 과정 만족 <strong>${result.processScore}점</strong></td>
          </tr>
          <tr>
            <th scope="row">예산 적합도</th>
            <td>${esc(domainText)} → <strong>${Math.round(result.budgetFit * 100)}%</strong>가 이 사건에 쓰임</td>
          </tr>
          <tr>
            <th scope="row">사건과 맞닿은 권리</th>
            <td>${matched ? esc(matched) + " (사건 주제와 맞아 효과가 커짐)" : "직접 겹친 권리는 없지만, 고른 권리의 기본 효과는 반영됨"}</td>
          </tr>
          <tr>
            <th scope="row">책임·의무</th>
            <td>${esc(dutyTitle)} — ${esc(dutyCard.hope)} ${esc(dutyCard.tension)}</td>
          </tr>
          <tr>
            <th scope="row">예산 배분</th>
            <td>${BUDGET_LABELS.living} ${constitution.budget.living} · ${BUDGET_LABELS.educationCulture} ${constitution.budget.educationCulture} · ${BUDGET_LABELS.safetyEnvironment} ${constitution.budget.safetyEnvironment}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="why-note">필요 변화는 사건의 필요 압력 × 예산 적합도 × 시민 민감도에 권리·의무·의사결정 보정을 더해 계산해요. 지표는 시민 필요 기본값에 조항·예산·과정 보정을 더하며, 모든 계수는 공개된 계수표에 있어요.</p>
    ${breakdownHtml(result)}
  `;
}

export function renderEpisode(app: HTMLElement, options: { flash?: string | null } = {}): void {
  if (!store.state) {
    store.flash = "먼저 헌법을 만들거나 이어서 할 나라를 준비해 주세요.";
    navigate("home", { replace: true });
    return;
  }
  if (store.state.completed) {
    navigate("result", { replace: true });
    return;
  }

  const state = store.state;
  const result = getOrPlayCurrentEpisode();
  const event = pickEvent(state.seed, result.episode, state.scenario);
  const citizens = createCitizens(state.seed);
  const profiles = citizenProfileMap(citizens);
  const current = state.episodeIndex;
  const meta = EPISODE_META[current];
  const nextLabel = current === 6 ? "30일 결과 보기" : "다음 5일로";

  const mainHtml = `
    <div class="container episode-page">
      <div class="episode-top">
        <p class="kicker">에피소드 ${current} / 6 · ${meta.days} · ${esc(episodeTheme(state.scenario, current))}</p>
        <h1 class="episode-title" id="episode-heading">${esc(event.title)}</h1>
        ${railHtml(state)}
      </div>

      <div class="episode-layout">
        <div class="episode-main">
          <section class="event-card" aria-labelledby="event-title">
            <p class="event-kicker">이번 5일의 사건</p>
            <h2 id="event-title">${esc(event.title)}</h2>
            <p class="event-situation">${esc(event.situation)}</p>
            <p class="event-meta">상황 성격: ${esc(CONTEXT_LABELS[event.context])} · 쓰인 예산 영역: ${event.domains.map((key) => esc(BUDGET_LABELS[key])).join(", ")}</p>
          </section>

          <section class="content-section" aria-labelledby="working-title">
            <h2 id="working-title">우리 헌법이 이렇게 작동했어요</h2>
            <ol class="explanation-list">
              ${result.explanations.map((line) => `<li>${esc(line)}</li>`).join("")}
            </ol>
          </section>

          <section class="content-section" aria-labelledby="reactions-title">
            <h2 id="reactions-title">시민 반응</h2>
            <ul class="reaction-list">
              ${result.reactions
                .map((reaction) => {
                  const profile = profiles[reaction.citizenId];
                  return `<li class="reaction-item"><strong class="reaction-name">${esc(profile?.name ?? "시민")}</strong><span>${esc(reaction.text)}</span></li>`;
                })
                .join("")}
            </ul>
          </section>

          <p class="scene-banner"><span class="scene-banner-label">이번 장면</span> ${esc(result.sceneLine)}</p>

          ${episodeNoteHtml(state, current)}

          <details class="why-details" id="why-details">
            <summary>왜 이렇게 됐나요?</summary>
            <div class="why-body">
              ${whyTableHtml(state, result, event)}
            </div>
          </details>
        </div>

        <aside class="episode-side" aria-label="이번 에피소드 지표">
          <section class="panel indicator-panel" aria-labelledby="indicator-change-title">
            <div class="panel-head-row">
              <h2 id="indicator-change-title">지표 변화</h2>
              <span class="panel-note">${current}번째 결과</span>
            </div>
            ${indicatorTiles(result.afterIndicators, { before: result.beforeIndicators })}
            <p class="side-note">지표는 0~100 사이 숫자이며, 좋고 나쁨을 매기는 등급이 아니에요. 네 지표를 함께 읽어 주세요.</p>
          </section>

          <section class="panel scene-summary-panel" aria-labelledby="summary-side-title">
            <h2 id="summary-side-title">한 줄 정리</h2>
            <p>${esc(result.sceneLine)}</p>
            <dl class="mini-facts">
              <div><dt>의사결정</dt><dd>${esc(getDecisionTitle(state.constitution.decision))}</dd></div>
              <div><dt>과정 만족</dt><dd>${result.processScore}점</dd></div>
              <div><dt>예산 적합도</dt><dd>${Math.round(result.budgetFit * 100)}%</dd></div>
            </dl>
          </section>
        </aside>
      </div>

      <section class="citizen-needs-section" aria-labelledby="citizen-needs-title">
        <div class="section-heading">
          <p class="section-index">시민</p>
          <div>
            <h2 id="citizen-needs-title">시민 필요 변화</h2>
            <p>활성 필요 3개의 변화예요. 막대의 짧은 표시선은 이번 에피소드 전 값을 나타내요. 자세한 수치는 오른쪽에 함께 적었어요.</p>
          </div>
        </div>
        <div class="citizen-delta-grid">
          ${citizens
            .map((profile) => {
              const entry = result.citizenNeeds.find((need) => need.id === profile.id);
              return citizenDeltaCard(profile, entry?.before ?? profile.initial, entry?.after ?? profile.initial);
            })
            .join("")}
        </div>
      </section>

      <div class="episode-footer-nav">
        <p class="episode-footer-note">${current === 6 ? "마지막 에피소드예요. 결과를 확인하고 헌법을 돌아봐요." : "결과를 확인한 뒤 다음 5일로 넘어가요. 계산한 결과는 자동으로 저장돼요."}</p>
        <button type="button" class="btn btn-primary btn-large btn-pulse" id="next-episode">${nextLabel} <span aria-hidden="true">→</span></button>
      </div>
    </div>
  `;

  renderShell(app, { route: "episode", mainHtml, flash: options.flash ?? null });

  qsa<HTMLInputElement>(app, "[data-episode-note]").forEach((input) => {
    input.addEventListener("input", () => {
      const key = input.dataset.episodeNote as "satisfied" | "uneasy" | "note";
      setEpisodeNote(current, { [key]: input.value });
    });
  });

  qs<HTMLButtonElement>(app, "#next-episode").addEventListener("click", () => {
    const { completed } = goToNextEpisode();
    navigate(completed ? "result" : "episode");
  });
}
