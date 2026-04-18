import { findInjectTarget } from "./selectors";
import type { OverlayData, UserSettings } from "./types";

export const WIDGET_CLASS = "tmdb-widget";
const POPUP_HIGHLIGHT_CLASS = "tmdb-popup--highlight";

export function renderInPopup(popup: HTMLElement, data: OverlayData, settings: UserSettings) {
  popup.querySelector(`.${WIDGET_CLASS}`)?.remove();

  const isHighlighted =
    data.rating >= settings.minRating && data.voteCount >= settings.minVoteCount;

  const widget = document.createElement("div");
  widget.className = isHighlighted
    ? `${WIDGET_CLASS} ${WIDGET_CLASS}--highlight`
    : WIDGET_CLASS;
  widget.style.setProperty("--highlight-color", settings.highlightColor);
  widget.style.setProperty("--rating-color", getRatingColor(data.rating));

  widget.innerHTML = buildWidgetHTML(data, isHighlighted, settings);

  findInjectTarget(popup).appendChild(widget);

  if (isHighlighted) {
    popup.style.setProperty("--highlight-color", settings.highlightColor);
    popup.classList.add(POPUP_HIGHLIGHT_CLASS);
  }
}

export function removeWidget(popup: HTMLElement) {
  popup.querySelector(`.${WIDGET_CLASS}`)?.remove();
  popup.classList.remove(POPUP_HIGHLIGHT_CLASS);
}

export function buildWidgetHTML(
  data: OverlayData,
  isHighlighted: boolean,
  settings: UserSettings
): string {
  const circumference = 113.1; // 2π × r(18)
  const filled = Math.min(data.rating / 10, 1) * circumference;
  const stars = ratingToStars(data.rating);
  const voteText = formatVoteCount(data.voteCount) + " 평가";
  const genreTags = data.genres
    .slice(0, 3)
    .map((g) => `<span class="tmdb-genre-tag">${g}</span>`)
    .join("");
  const metaRow = [data.year, data.runtime].filter(Boolean).join(" · ");

  return `
    <div class="tmdb-divider"></div>
    <div class="tmdb-row">
      <div class="tmdb-score-ring" title="TMDB ${data.rating.toFixed(1)} / 10">
        <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
          <circle cx="22" cy="22" r="18" class="tmdb-ring-bg"/>
          <circle cx="22" cy="22" r="18" class="tmdb-ring-fill"
            stroke-dasharray="${filled.toFixed(1)} ${circumference}"
            transform="rotate(-90 22 22)"/>
        </svg>
        <span class="tmdb-score-num">${data.rating.toFixed(1)}</span>
      </div>
      <div class="tmdb-info-col">
        <div class="tmdb-stars" aria-label="별점 ${stars}">${stars}</div>
        <div class="tmdb-votes">${voteText}</div>
        ${metaRow ? `<div class="tmdb-meta-row">${metaRow}</div>` : ""}
      </div>
      ${isHighlighted
        ? `<span class="tmdb-highlight-badge" style="background:${settings.highlightColor}">★ 추천</span>`
        : ""}
    </div>
    ${genreTags ? `<div class="tmdb-genres">${genreTags}</div>` : ""}
  `;
}

export function getRatingColor(rating: number): string {
  if (rating >= 8.0) return "#FFD700";
  if (rating >= 6.5) return "#4CAF50";
  if (rating >= 5.0) return "#FF9800";
  return "#F44336";
}

export function ratingToStars(rating: number): string {
  const filled = Math.round(rating / 2);
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}

export function formatVoteCount(count: number): string {
  if (count >= 10000) return `${(count / 10000).toFixed(1)}만`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

export function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen) + "…";
}

// 하위 호환 — 기존 테스트에서 참조
export function positionOverlay(overlay: HTMLElement, anchor: HTMLElement) {
  const rect = anchor.getBoundingClientRect();
  overlay.style.position = "absolute";
  overlay.style.top = `${rect.bottom + window.scrollY + 4}px`;
  overlay.style.left = `${rect.left + window.scrollX}px`;
  overlay.style.zIndex = "99999";
}

export function removeOverlay() {
  document.getElementById("tmdb-overlay")?.remove();
}
