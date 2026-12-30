import { esc } from "../app/dom";
import { NEED_LABELS } from "../data/labels";
import type { Citizen, NeedMap } from "../domain/types";
import { needBars } from "./indicator-chart";

/** 홈·빌더의 시민 미리보기 카드. 이름·역할·이야기·걱정·초기 필요를 텍스트로 모두 담는다. */
export function citizenPreviewCard(citizen: Citizen): string {
  return `
    <article class="citizen-card" aria-labelledby="citizen-${citizen.id}-name">
      <header class="citizen-head">
        <h3 class="citizen-name" id="citizen-${citizen.id}-name">${esc(citizen.name)}</h3>
        <span class="citizen-role">${esc(citizen.role)}</span>
      </header>
      <p class="citizen-story">${esc(citizen.story)}</p>
      <p class="citizen-worry"><span class="citizen-worry-label">걱정</span> ${esc(citizen.worry)}</p>
      <ul class="need-chips" aria-label="${esc(citizen.name)}의 필요 3개와 초기 상태">
        ${citizen.needs
          .map(
            (need) =>
              `<li class="need-chip"><span>${NEED_LABELS[need]}</span><strong>${citizen.initial[need]}</strong></li>`,
          )
          .join("")}
      </ul>
    </article>
  `;
}

/** 에피소드 결과의 시민 필요 변화 카드. 변화 전후 수치와 막대를 함께 보여 준다. */
export function citizenDeltaCard(citizen: Citizen, before: NeedMap, after: NeedMap): string {
  return `
    <article class="citizen-delta-card" aria-labelledby="delta-${citizen.id}-name">
      <header class="citizen-delta-head">
        <h3 class="citizen-name" id="delta-${citizen.id}-name">${esc(citizen.name)}</h3>
        <span class="citizen-role">${esc(citizen.role)}</span>
      </header>
      ${needBars(
        citizen.needs.map((key) => ({
          key,
          before: before[key],
          after: after[key],
        })),
      )}
    </article>
  `;
}
