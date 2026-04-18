import { renderOverlay, removeOverlay } from "./overlay";
import {
  buildCardSelector,
  extractTitleFromCard,
  diagnoseSelectorHealth,
  CURRENT_CONFIG,
} from "./selectors";
import type { BgMessage, BgResponse, OverlayData, UserSettings } from "./types";
import { DEFAULT_SETTINGS } from "./types";

let settings: UserSettings = DEFAULT_SETTINGS;
let hoverTimer: ReturnType<typeof setTimeout> | null = null;
let currentCard: HTMLElement | null = null;

export function loadSettings() {
  chrome.runtime.sendMessage({ type: "GET_SETTINGS" } satisfies BgMessage, (res: BgResponse) => {
    if (res.success && "settings" in res) settings = res.settings;
  });
}

export async function fetchAndShow(card: HTMLElement) {
  const title = extractTitleFromCard(card, CURRENT_CONFIG);
  if (!title) return;

  const msg: BgMessage = { type: "FETCH_TMDB", title };
  chrome.runtime.sendMessage(msg, (res: BgResponse) => {
    if (!res.success || !("data" in res)) return;
    if (!settings.enabled) return;
    renderOverlay(card, res.data as OverlayData, settings);
  });
}

export function onMouseEnter(e: MouseEvent) {
  const card = e.currentTarget as HTMLElement;
  if (currentCard === card) return;
  currentCard = card;

  if (hoverTimer) clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => fetchAndShow(card), 400);
}

export function onMouseLeave() {
  if (hoverTimer) clearTimeout(hoverTimer);
  hoverTimer = null;
  currentCard = null;
  removeOverlay();
}

export function attachListeners(card: HTMLElement) {
  if (card.dataset.tmdbBound) return;
  card.dataset.tmdbBound = "1";
  card.addEventListener("mouseenter", onMouseEnter);
  card.addEventListener("mouseleave", onMouseLeave);
}

export function scanCards() {
  document
    .querySelectorAll<HTMLElement>(buildCardSelector(CURRENT_CONFIG))
    .forEach(attachListeners);
}

// MutationObserver: Netflix는 SPA — DOM이 지속적으로 변경됨
const observer = new MutationObserver(() => scanCards());
observer.observe(document.body, { childList: true, subtree: true });

// 셀렉터 동작 진단 (콘솔 경고)
const health = diagnoseSelectorHealth(CURRENT_CONFIG);
if (!health.working) {
  console.warn(
    `[Netflix TMDB] 셀렉터 버전 ${health.version}이 카드를 찾지 못했습니다. ` +
    "Netflix DOM이 변경되었을 수 있습니다. selectors.ts를 업데이트하세요."
  );
}

loadSettings();
scanCards();

chrome.storage.onChanged.addListener((changes: Record<string, chrome.storage.StorageChange>) => {
  if (changes.settings) settings = changes.settings.newValue ?? DEFAULT_SETTINGS;
});
