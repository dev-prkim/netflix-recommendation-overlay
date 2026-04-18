import type { OverlayData, UserSettings } from "./types";

const OVERLAY_ID = "tmdb-overlay";

export function renderOverlay(anchor: HTMLElement, data: OverlayData, settings: UserSettings) {
  removeOverlay();

  const isHighlighted =
    data.rating >= settings.minRating && data.voteCount >= settings.minVoteCount;

  const stars = ratingToStars(data.rating);
  const voteFormatted = formatVoteCount(data.voteCount);
  const genreText = data.genres.slice(0, 3).join(" · ");

  const overlay = document.createElement("div");
  overlay.id = OVERLAY_ID;
  overlay.className = isHighlighted ? "tmdb-overlay tmdb-overlay--highlight" : "tmdb-overlay";
  overlay.style.setProperty("--highlight-color", settings.highlightColor);

  overlay.innerHTML = `
    <div class="tmdb-header">
      ${isHighlighted ? `<span class="tmdb-badge" style="background:${settings.highlightColor}">★ 추천</span>` : ""}
      <span class="tmdb-media-type">${data.mediaType === "movie" ? "영화" : "시리즈"}</span>
    </div>
    <div class="tmdb-rating-row">
      <span class="tmdb-stars">${stars}</span>
      <span class="tmdb-score ${isHighlighted ? "tmdb-score--high" : ""}">${data.rating.toFixed(1)}</span>
      <span class="tmdb-votes">(${voteFormatted})</span>
    </div>
    <div class="tmdb-meta">
      <span class="tmdb-year">${data.year}</span>
      <span class="tmdb-sep">·</span>
      <span class="tmdb-runtime">${data.runtime}</span>
      ${genreText ? `<span class="tmdb-sep">·</span><span class="tmdb-genre">${genreText}</span>` : ""}
    </div>
    ${data.overview ? `<p class="tmdb-overview">${truncate(data.overview, 80)}</p>` : ""}
  `;

  positionOverlay(overlay, anchor);
  document.body.appendChild(overlay);
}

export function removeOverlay() {
  document.getElementById(OVERLAY_ID)?.remove();
}

export function positionOverlay(overlay: HTMLElement, anchor: HTMLElement) {
  const rect = anchor.getBoundingClientRect();
  const scrollY = window.scrollY;
  const scrollX = window.scrollX;

  overlay.style.position = "absolute";
  overlay.style.top = `${rect.bottom + scrollY + 4}px`;
  overlay.style.left = `${rect.left + scrollX}px`;
  overlay.style.zIndex = "99999";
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
