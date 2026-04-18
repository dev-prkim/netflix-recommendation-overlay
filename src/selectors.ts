/**
 * Netflix DOM 셀렉터 버전 관리
 *
 * Netflix는 DOM 구조를 자주 변경하므로 셀렉터를 버전별로 관리한다.
 * Netflix 업데이트로 오버레이가 동작하지 않으면:
 *   1. CURRENT_VERSION을 새 버전 문자열로 올린다
 *   2. 셀렉터들을 실제 DOM에 맞게 수정한다
 *   3. SELECTOR_HISTORY에 이전 버전을 기록한다
 */

export type TitleAttr = "text" | "aria-label" | "alt";

export interface TitleSelectorConfig {
  selector: string;
  attr: TitleAttr;
}

export interface SelectorConfig {
  version: string;
  /** 레거시: 카드 직접 바인딩용 (현재 미사용) */
  cardSelectors: string[];
  /** Netflix hover 팝업 컨테이너 */
  popupSelectors: string[];
  /** 팝업 내부에서 TMDB 위젯을 삽입할 위치 */
  injectTargetSelectors: string[];
  /** 팝업 내부에서 타이틀을 추출하는 셀렉터 */
  titleSelectors: TitleSelectorConfig[];
}

// ─── 버전 히스토리 ────────────────────────────────────────────────────────────
export const SELECTOR_HISTORY: SelectorConfig[] = [
  {
    version: "2024-01",
    cardSelectors: [".title-card", ".slider-item"],
    popupSelectors: [".previewModal--container"],
    injectTargetSelectors: [".previewModal--metaData"],
    titleSelectors: [
      { selector: ".bob-title", attr: "text" },
      { selector: "img[alt]", attr: "alt" },
    ],
  },
];

// ─── 현재 사용 버전 ───────────────────────────────────────────────────────────
export const CURRENT_VERSION = "2025-01";

export const CURRENT_CONFIG: SelectorConfig = {
  version: CURRENT_VERSION,

  cardSelectors: [
    ".title-card",
    ".slider-item",
    '[data-uia="title-card"]',
    ".jawBoneContainer",
    ".lolomoRow .slider-item",
  ],

  // Netflix 미니 미리보기 팝업 (hover 시 나타나는 카드)
  popupSelectors: [
    ".previewModal--container.mini-modal",
    ".mini-modal",
    ".previewModal--container",
    '[data-uia="preview-modal"]',
  ],

  // 팝업 내 TMDB 위젯 삽입 위치 (위에서부터 우선순위 순)
  injectTargetSelectors: [
    ".previewModal--metaData",
    ".previewModal--info",
    "[class*='metaData']",
    "[class*='metadata']",
    "[class*='info']",
  ],

  // 팝업 내부에서 타이틀 추출
  titleSelectors: [
    { selector: ".previewModal--bob-title span", attr: "text" },
    { selector: ".previewModal--bob-title", attr: "text" },
    { selector: ".bob-title", attr: "text" },
    { selector: ".fallback-text", attr: "text" },
    { selector: ".previewModal--player-titleTreatment-logo img", attr: "alt" },
    { selector: '[data-uia="preview-modal-title"]', attr: "text" },
    { selector: "img[alt]", attr: "alt" },
    { selector: "[aria-label]", attr: "aria-label" },
  ],
};

export function buildCardSelector(config: SelectorConfig = CURRENT_CONFIG): string {
  return config.cardSelectors.join(", ");
}

export function buildPopupSelector(config: SelectorConfig = CURRENT_CONFIG): string {
  return config.popupSelectors.join(", ");
}

export function extractTitleFromCard(
  card: HTMLElement,
  config: SelectorConfig = CURRENT_CONFIG
): string {
  return extractTitle(card, config);
}

export function extractTitleFromPopup(
  popup: HTMLElement,
  config: SelectorConfig = CURRENT_CONFIG
): string {
  return extractTitle(popup, config);
}

function extractTitle(el: HTMLElement, config: SelectorConfig): string {
  for (const { selector, attr } of config.titleSelectors) {
    const target = el.querySelector<HTMLElement>(selector);
    if (!target) continue;

    let text: string | null = null;
    if (attr === "aria-label") text = target.getAttribute("aria-label");
    else if (attr === "alt") text = target.getAttribute("alt");
    else text = target.textContent;

    if (text?.trim()) return text.trim();
  }

  return el.getAttribute("aria-label")?.trim() ?? "";
}

export function findInjectTarget(
  popup: HTMLElement,
  config: SelectorConfig = CURRENT_CONFIG
): HTMLElement {
  for (const sel of config.injectTargetSelectors) {
    const el = popup.querySelector<HTMLElement>(sel);
    if (el) return el;
  }
  return popup;
}

export function diagnoseSelectorHealth(config: SelectorConfig = CURRENT_CONFIG): {
  version: string;
  foundPopups: number;
  working: boolean;
} {
  const popups = document.querySelectorAll(buildPopupSelector(config));
  return {
    version: config.version,
    foundPopups: popups.length,
    working: popups.length > 0,
  };
}
