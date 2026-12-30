import type { ToastKind } from "../domain/types";

let toastTimer: number | null = null;

/** 스크린리더에도 읽히는 짧은 알림. 토스트 영역은 aria-live="polite"다. */
export function showToast(message: string, kind: ToastKind = "info"): void {
  const region = document.getElementById("toast-region");
  if (!region) return;
  region.replaceChildren();
  const toast = document.createElement("div");
  toast.className = `toast toast-${kind}`;
  toast.textContent = message;
  region.append(toast);
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.add("toast-leaving");
    window.setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, 220);
  }, 3400);
}
