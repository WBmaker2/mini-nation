import { getAllCards } from "../data/cards";
import { esc, qs } from "../app/dom";
import type { ConstitutionCard } from "../domain/types";
import { renderShell } from "./shell";

function kindLabel(kind: ConstitutionCard["kind"]): string {
  if (kind === "right") return "권리 카드";
  if (kind === "decision") return "의사결정 카드";
  return "책임·의무 카드";
}

function cardHtml(card: ConstitutionCard): string {
  return `
    <article class="clause-print-card clause-kind-${card.kind}" aria-label="${esc(kindLabel(card.kind))}: ${esc(card.title)}">
      <header class="clause-card-head">
        <span class="clause-card-kind">${kindLabel(card.kind)}</span>
        <span class="clause-card-brand">MINI NATION</span>
      </header>
      <h3 class="clause-card-title">${esc(card.title)}</h3>
      <p class="clause-card-summary">${esc(card.summary)}</p>
      <dl class="clause-card-details">
        <div><dt>기대</dt><dd>${esc(card.hope)}</dd></div>
        <div><dt>부담</dt><dd>${esc(card.tension)}</dd></div>
      </dl>
    </article>
  `;
}

function chunkCards<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export function cardPageCount(): number {
  return chunkCards(getAllCards(), 8).length;
}

function cardPagesHtml(): string {
  const pages = chunkCards(getAllCards(), 8);
  return pages
    .map(
      (cards, index) => `
        <section class="cards-page" aria-label="조항 카드 ${index + 1}쪽">
          ${cards.map(cardHtml).join("")}
          <p class="cards-page-foot">마이크로 국가 헌법 놀이터 · 조항 카드 ${index + 1}/${pages.length} · 가상의 나라를 설계하는 수업 자료</p>
        </section>`,
    )
    .join("");
}

export function renderCards(app: HTMLElement, options: { flash?: string | null } = {}): void {
  const total = getAllCards().length;
  const pages = cardPageCount();
  const mainHtml = `
    <div class="container cards-view-page">
      <div class="page-top">
        <a class="back-link" href="#/home"><span aria-hidden="true">←</span> 홈</a>
        <div class="page-top-text">
          <p class="kicker">모둠 토론용 인쇄 자료</p>
          <h1>조항 카드 ${total}장</h1>
          <p class="page-lead">기본 16장(권리 8·의사결정 3·책임 5)과 확장 5장(권리 4·의사결정 1)을 A4 한 장에 8장씩(2열 × 4행), 모두 ${pages}장으로 인쇄해요. 카드마다 기대와 부담이 함께 적혀 있어요.</p>
        </div>
      </div>
      <div class="cards-toolbar no-print">
        <button type="button" class="btn btn-primary btn-large" id="print-cards">A4 조항 카드 인쇄</button>
        <a class="btn btn-secondary" href="#/home">홈으로</a>
        <p class="toolbar-note">인쇄 대화상자에서 용지를 A4, 배율 100%, 머리글·바닥글 끄기를 권해요.</p>
      </div>
      <div class="cards-pages-preview">
        ${cardPagesHtml()}
      </div>
    </div>
  `;

  renderShell(app, {
    route: "cards",
    mainHtml,
    flash: options.flash ?? null,
    printSheet: `<div class="cards-print-sheet">${cardPagesHtml()}</div>`,
  });

  qs<HTMLButtonElement>(app, "#print-cards").addEventListener("click", () => {
    window.print();
  });
}
