import { renderInPopup } from "./overlay";
import {
  buildPopupSelector,
  extractTitleFromPopup,
  CURRENT_CONFIG,
} from "./selectors";
import type { BgMessage, BgResponse, OverlayData, UserSettings } from "./types";
import { DEFAULT_SETTINGS } from "./types";

let settings: UserSettings = DEFAULT_SETTINGS;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;

export function loadSettings() {
  chrome.runtime.sendMessage({ type: "GET_SETTINGS" } satisfies BgMessage, (res: BgResponse) => {
    if (res.success && "settings" in res) settings = res.settings;
  });
}

export function isNetflixPopup(el: HTMLElement): boolean {
  const sel = buildPopupSelector(CURRENT_CONFIG);
  return el.matches(sel);
}

export function handlePopup(popup: HTMLElement) {
  if (popup.dataset.tmdbInjected) return;

  // Netflix 팝업이 DOM에 붙은 직후엔 타이틀이 아직 렌더링되지 않을 수 있으므로 짧게 대기
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => {
    if (document.contains(popup)) injectWidget(popup);
  }, 300);
}

export async function injectWidget(popup: HTMLElement) {
  const title = extractTitleFromPopup(popup, CURRENT_CONFIG);
  if (!title) return;

  popup.dataset.tmdbInjected = "1";

  const msg: BgMessage = { type: "FETCH_TMDB", title };
  chrome.runtime.sendMessage(msg, (res: BgResponse) => {
    if (!res.success || !("data" in res)) return;
    if (!settings.enabled) return;
    if (!document.contains(popup)) return;
    renderInPopup(popup, res.data as OverlayData, settings);
  });
}

export function checkForPopup(el: HTMLElement) {
  if (isNetflixPopup(el)) {
    handlePopup(el);
    return;
  }
  // 추가된 노드 내부에 팝업이 있는지 확인
  const sel = buildPopupSelector(CURRENT_CONFIG);
  const inner = el.querySelector<HTMLElement>(sel);
  if (inner) handlePopup(inner);
}

// Netflix는 SPA — 팝업을 동적으로 DOM에 추가/제거
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of Array.from(mutation.addedNodes)) {
      if (node instanceof HTMLElement) checkForPopup(node);
    }
  }
});

observer.observe(document.body, { childList: true, subtree: true });

loadSettings();

chrome.storage.onChanged.addListener((changes: Record<string, chrome.storage.StorageChange>) => {
  if (changes.settings) settings = changes.settings.newValue ?? DEFAULT_SETTINGS;
});
