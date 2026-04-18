import { describe, it, expect, beforeEach } from "vitest";
import {
  renderInPopup,
  removeWidget,
  buildWidgetHTML,
  getRatingColor,
  ratingToStars,
  formatVoteCount,
  truncate,
  positionOverlay,
  removeOverlay,
  WIDGET_CLASS,
} from "../src/overlay";
import type { OverlayData, UserSettings } from "../src/types";
import { DEFAULT_SETTINGS } from "../src/types";

const makeData = (overrides: Partial<OverlayData> = {}): OverlayData => ({
  title: "테스트 영화",
  year: "2023",
  rating: 7.5,
  voteCount: 2000,
  runtime: "120분",
  genres: ["액션", "스릴러"],
  overview: "테스트 줄거리입니다.",
  mediaType: "movie",
  posterPath: "/test.jpg",
  ...overrides,
});

const makeSettings = (overrides: Partial<UserSettings> = {}): UserSettings => ({
  ...DEFAULT_SETTINGS,
  ...overrides,
});

function makePopup(innerHtml = ""): HTMLElement {
  const popup = document.createElement("div");
  popup.className = "previewModal--container mini-modal";
  popup.innerHTML = innerHtml;
  document.body.appendChild(popup);
  return popup;
}

describe("ratingToStars", () => {
  it("10점은 별 5개", () => expect(ratingToStars(10)).toBe("★★★★★"));
  it("0점은 빈 별 5개", () => expect(ratingToStars(0)).toBe("☆☆☆☆☆"));
  it("7.5점은 별 4개", () => expect(ratingToStars(7.5)).toBe("★★★★☆"));
});

describe("formatVoteCount", () => {
  it("10000 이상 → 만 단위", () => expect(formatVoteCount(25000)).toBe("2.5만"));
  it("1000 이상 → k 단위", () => expect(formatVoteCount(1500)).toBe("1.5k"));
  it("1000 미만 → 그대로", () => expect(formatVoteCount(999)).toBe("999"));
});

describe("truncate", () => {
  it("maxLen 이하 → 그대로", () => expect(truncate("hello", 10)).toBe("hello"));
  it("초과 → 자르고 … 추가", () => expect(truncate("abcdefgh", 5)).toBe("abcde…"));
});

describe("getRatingColor", () => {
  it("8.0 이상 → 골드", () => expect(getRatingColor(8.0)).toBe("#FFD700"));
  it("6.5 이상 → 그린", () => expect(getRatingColor(7.0)).toBe("#4CAF50"));
  it("5.0 이상 → 오렌지", () => expect(getRatingColor(5.5)).toBe("#FF9800"));
  it("5.0 미만 → 레드", () => expect(getRatingColor(4.9)).toBe("#F44336"));
});

describe("buildWidgetHTML", () => {
  it("평점 숫자 포함", () => {
    const html = buildWidgetHTML(makeData({ rating: 8.5 }), false, makeSettings());
    expect(html).toContain("8.5");
  });

  it("장르 태그 포함", () => {
    const html = buildWidgetHTML(makeData({ genres: ["액션", "SF"] }), false, makeSettings());
    expect(html).toContain("액션");
    expect(html).toContain("SF");
  });

  it("강조 배지 — isHighlighted true 시 포함", () => {
    const html = buildWidgetHTML(makeData(), true, makeSettings());
    expect(html).toContain("tmdb-highlight-badge");
    expect(html).toContain("★ 추천");
  });

  it("강조 배지 — isHighlighted false 시 미포함", () => {
    const html = buildWidgetHTML(makeData(), false, makeSettings());
    expect(html).not.toContain("tmdb-highlight-badge");
  });

  it("SVG 원형 링 포함", () => {
    const html = buildWidgetHTML(makeData(), false, makeSettings());
    expect(html).toContain("<svg");
    expect(html).toContain("tmdb-ring-fill");
    expect(html).toContain("stroke-dasharray");
  });

  it("연도·러닝타임 포함", () => {
    const html = buildWidgetHTML(makeData({ year: "2010", runtime: "148분" }), false, makeSettings());
    expect(html).toContain("2010");
    expect(html).toContain("148분");
  });
});

describe("renderInPopup / removeWidget", () => {
  beforeEach(() => { document.body.innerHTML = ""; });

  it("팝업 내부에 위젯 추가됨", () => {
    const popup = makePopup();
    renderInPopup(popup, makeData(), makeSettings());
    expect(popup.querySelector(`.${WIDGET_CLASS}`)).not.toBeNull();
  });

  it("고평점+고투표수 → highlight 클래스", () => {
    const popup = makePopup();
    renderInPopup(popup, makeData({ rating: 8.5, voteCount: 5000 }),
      makeSettings({ minRating: 7.0, minVoteCount: 1000 }));
    expect(popup.querySelector(`.${WIDGET_CLASS}--highlight`)).not.toBeNull();
  });

  it("평점 미달 → highlight 없음", () => {
    const popup = makePopup();
    renderInPopup(popup, makeData({ rating: 5.0 }),
      makeSettings({ minRating: 7.0 }));
    expect(popup.querySelector(`.${WIDGET_CLASS}--highlight`)).toBeNull();
  });

  it("고평점 → 팝업에 highlight 클래스", () => {
    const popup = makePopup();
    renderInPopup(popup, makeData({ rating: 9.0, voteCount: 5000 }),
      makeSettings({ minRating: 7.0, minVoteCount: 1000 }));
    expect(popup.classList.contains("tmdb-popup--highlight")).toBe(true);
  });

  it("renderInPopup 두 번 → 위젯 하나만 존재", () => {
    const popup = makePopup();
    renderInPopup(popup, makeData(), makeSettings());
    renderInPopup(popup, makeData(), makeSettings());
    expect(popup.querySelectorAll(`.${WIDGET_CLASS}`).length).toBe(1);
  });

  it("inject target(.previewModal--metaData)이 있으면 그 안에 삽입", () => {
    const popup = makePopup('<div class="previewModal--metaData"></div>');
    renderInPopup(popup, makeData(), makeSettings());
    const meta = popup.querySelector(".previewModal--metaData");
    expect(meta?.querySelector(`.${WIDGET_CLASS}`)).not.toBeNull();
  });

  it("removeWidget 후 위젯 사라짐", () => {
    const popup = makePopup();
    renderInPopup(popup, makeData(), makeSettings());
    removeWidget(popup);
    expect(popup.querySelector(`.${WIDGET_CLASS}`)).toBeNull();
  });

  it("removeWidget은 highlight 클래스도 제거", () => {
    const popup = makePopup();
    renderInPopup(popup, makeData({ rating: 9.0, voteCount: 5000 }),
      makeSettings({ minRating: 7.0, minVoteCount: 1000 }));
    removeWidget(popup);
    expect(popup.classList.contains("tmdb-popup--highlight")).toBe(false);
  });
});

describe("positionOverlay (하위 호환)", () => {
  it("anchor 기준 top/left 설정", () => {
    const overlay = document.createElement("div");
    const anchor = document.createElement("div");
    anchor.getBoundingClientRect = () => ({ top: 100, bottom: 200, left: 50, right: 150 } as DOMRect);
    positionOverlay(overlay, anchor);
    expect(overlay.style.top).toBe("204px");
    expect(overlay.style.left).toBe("50px");
  });
});

describe("removeOverlay (하위 호환)", () => {
  it("#tmdb-overlay 없어도 에러 없음", () => {
    expect(() => removeOverlay()).not.toThrow();
  });
});
