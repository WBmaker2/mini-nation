export type RouteName =
  | "home"
  | "builder"
  | "episode"
  | "result"
  | "compare"
  | "cards"
  | "settings"
  | "meeting"
  | "teacher"
  | "class-mode"
  | "worksheet"
  | "class-charter"
  | "lesson-kit";

const ROUTES: RouteName[] = [
  "home",
  "builder",
  "episode",
  "result",
  "compare",
  "cards",
  "settings",
  "meeting",
  "teacher",
  "class-mode",
  "worksheet",
  "class-charter",
  "lesson-kit",
];

/** "#/builder" → "builder". 모르는 경로는 home으로 보낸다. */
export function parseRoute(hash: string): RouteName {
  const cleaned = hash.replace(/^#\/?/, "").split("?")[0].split("/")[0];
  // 회의 기록 카드 주소는 링크와 같은 "#/meeting-card"를 쓴다.
  if (cleaned === "meeting-card") return "meeting";
  return (ROUTES as string[]).includes(cleaned) ? (cleaned as RouteName) : "home";
}

export function navigate(route: RouteName, options: { replace?: boolean } = {}): void {
  const target = `#/${route}`;
  if (location.hash === target) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }
  if (options.replace) {
    history.replaceState(null, "", target);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    location.hash = target;
  }
}

export function currentRoute(): RouteName {
  return parseRoute(location.hash);
}
