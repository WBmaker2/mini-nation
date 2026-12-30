/** HTML 템플릿에 값을 넣을 때 항상 거치는 이스케이프. */
export function esc(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function qs<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`요소를 찾지 못했어요: ${selector}`);
  return element;
}

export function qsa<T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] {
  return Array.from(root.querySelectorAll<T>(selector));
}

/** "+3", "−2", "0" 처럼 변화량을 읽기 쉬운 문자열로 만든다. */
export function signed(value: number): string {
  if (value > 0) return `+${value}`;
  if (value < 0) return `−${Math.abs(value)}`;
  return "0";
}

export function changeWord(value: number): string {
  if (value > 0) return `${value} 올랐어요`;
  if (value < 0) return `${Math.abs(value)} 내렸어요`;
  return "그대로예요";
}

export function changeArrow(value: number): string {
  if (value > 0) return "↑";
  if (value < 0) return "↓";
  return "→";
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
}

/**
 * 숫자 뒤에 붙는 조사 '로/으로'를 한국어 수 읽기에 맞춰 고른다.
 * 시드처럼 임의의 정수에 붙일 때 쓴다(예: 4821로, 4823으로). 끝자리 0(영)·3(삼)·6(육)은 받침이 있어 '으로'.
 */
export function withRoNumber(value: number | string): string {
  const text = String(value);
  const last = text.replace(/[^0-9]/g, "").slice(-1);
  return `${text}${last === "0" || last === "3" || last === "6" ? "으로" : "로"}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function prefersReducedMotion(): boolean {
  return (
    document.documentElement.dataset.motion === "reduce" ||
    (typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      document.documentElement.dataset.motion !== "auto")
  );
}
