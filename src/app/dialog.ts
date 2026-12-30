import { esc } from "./dom";

export interface DialogAction<T extends string = string> {
  value: T;
  label: string;
  kind?: "primary" | "secondary" | "danger";
}

export interface DialogOptions<T extends string = string> {
  title: string;
  bodyHtml: string;
  actions: DialogAction<T>[];
  className?: string;
  initialFocus?: string;
}

let openCount = 0;

/**
 * 네이티브 <dialog>로 접근 가능한 모달을 연다.
 * showModal()이 배경을 inert로 만들고 포커스 트랩을 제공하며, Esc(cancel)와 바깥 클릭으로 닫힌다.
 * 닫을 때 원래 포커스했던 요소로 되돌린다.
 */
export function openDialog<T extends string = string>(
  options: DialogOptions<T>,
): Promise<T | null> {
  return new Promise((resolve) => {
    const root = document.getElementById("modal-root") ?? document.body;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = document.createElement("dialog");
    dialog.className = `modal ${options.className ?? ""}`.trim();
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    const titleId = `dialog-title-${++openCount}`;
    dialog.setAttribute("aria-labelledby", titleId);
    dialog.innerHTML = `
      <div class="modal-panel">
        <header class="modal-head">
          <h2 id="${titleId}" class="modal-title">${esc(options.title)}</h2>
          <button type="button" class="modal-close" data-dialog-close aria-label="닫기">닫기</button>
        </header>
        <div class="modal-body">${options.bodyHtml}</div>
        <footer class="modal-actions">
          ${options.actions
            .map(
              (action) =>
                `<button type="button" class="btn btn-${action.kind ?? "secondary"}" data-dialog-value="${esc(action.value)}"${
                  options.initialFocus === action.value ? " data-autofocus" : ""
                }>${esc(action.label)}</button>`,
            )
            .join("")}
        </footer>
      </div>
    `;

    let settled = false;
    const finish = (value: T | null) => {
      if (settled) return;
      settled = true;
      if (dialog.open) dialog.close();
      dialog.remove();
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
      resolve(value);
    };

    dialog.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (target === dialog) {
        finish(null);
        return;
      }
      const closeButton = target.closest<HTMLElement>("[data-dialog-close]");
      if (closeButton) {
        finish(null);
        return;
      }
      const actionButton = target.closest<HTMLElement>("[data-dialog-value]");
      if (actionButton) {
        finish(actionButton.dataset.dialogValue as T);
      }
    });

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      finish(null);
    });

    // 네이티브 <dialog>의 포커스 가둠을 보완해, Tab/Shift+Tab이 모달 밖으로 나가지 않게 한다.
    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    });

    root.append(dialog);
    dialog.showModal();

    const autofocus = dialog.querySelector<HTMLElement>("[data-autofocus]");
    const closeButton = dialog.querySelector<HTMLElement>("[data-dialog-close]");
    (autofocus ?? closeButton ?? dialog.querySelector<HTMLElement>("button"))?.focus();
  });
}
