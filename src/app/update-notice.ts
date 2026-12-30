import { L } from "../i18n";

/** 새 서비스 워커가 준비됐을 때 사용자가 직접 새로고침하도록 배너를 띄운다. */
export function showUpdateNotice(applyUpdate: () => void | Promise<void>): void {
  document.getElementById("pwa-update-banner")?.remove();
  const banner = document.createElement("div");
  banner.id = "pwa-update-banner";
  banner.className = "update-banner";
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");
  const text = document.createElement("p");
  text.textContent = L(
    "새 버전이 준비됐어요. 새로고침하면 최신 기능을 쓸 수 있어요.",
    "A new version is ready. Refresh to use the latest features.",
  );
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn-primary btn-small";
  button.textContent = L("새로고침", "Refresh");
  button.addEventListener("click", () => {
    button.disabled = true;
    button.textContent = L("업데이트 중…", "Updating…");
    void applyUpdate();
  });
  banner.append(text, button);
  document.body.append(banner);
}
