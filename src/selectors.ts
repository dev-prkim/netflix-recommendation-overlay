/**
 * Netflix DOM 셀렉터 버전 관리
 *
 * Netflix는 DOM 구조를 자주 변경하므로 셀렉터를 버전별로 관리한다.
 * Netflix 업데이트로 오버레이가 동작하지 않으면:
 *   1. CURRENT_VERSION을 새 버전 문자열로 올린다
 *   2. cardSelectors / titleSelectors를 실제 DOM에 맞게 수정한다
 *   3. SELECTOR_HISTORY에 이전 버전을 기록한다
 */

export type TitleAttr = "text" | "aria-label" | "alt";

export interface TitleSelectorConfig {
  selector: string;
  attr: TitleAttr;
}

export interface SelectorConfig {
  version: string;
  cardSelectors: string[];
  titleSelectors: TitleSelectorConfig[];
}

// ─── 버전 히스토리 ────────────────────────────────────────────────────────────
export const SELECTOR_HISTORY: SelectorConfig[] = [
  {
    version: "2024-01",
    cardSelectors: [".title-card", ".slider-item"],
    titleSelectors: [
      { selector: ".title-card--title span", attr: "text" },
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
  titleSelectors: [
    { selector: ".title-card--title span", attr: "text" },
    { selector: ".bob-title", attr: "text" },
    { selector: ".fallback-text", attr: "text" },
    { selector: "[aria-label]", attr: "aria-label" },
    { selector: "img[alt]", attr: "alt" },
  ],
};

export function buildCardSelector(config: SelectorConfig = CURRENT_CONFIG): string {
  return config.cardSelectors.join(", ");
}

export function extractTitleFromCard(
  card: HTMLElement,
  config: SelectorConfig = CURRENT_CONFIG
): string {
  for (const { selector, attr } of config.titleSelectors) {
    const el = card.querySelector<HTMLElement>(selector);
    if (!el) continue;

    let text: string | null = null;
    if (attr === "aria-label") text = el.getAttribute("aria-label");
    else if (attr === "alt") text = el.getAttribute("alt");
    else text = el.textContent;

    if (text?.trim()) return text.trim();
  }

  // 카드 자체의 aria-label 폴백
  const label = card.getAttribute("aria-label");
  return label?.trim() ?? "";
}

export function diagnoseSelectorHealth(config: SelectorConfig = CURRENT_CONFIG): {
  version: string;
  foundCards: number;
  working: boolean;
} {
  const cards = document.querySelectorAll(buildCardSelector(config));
  return {
    version: config.version,
    foundCards: cards.length,
    working: cards.length > 0,
  };
}
