import { describe, it, expect, beforeEach } from "vitest";
import {
  renderOverlay,
  removeOverlay,
  ratingToStars,
  formatVoteCount,
  truncate,
  positionOverlay,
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

describe("ratingToStars", () => {
  it("10점은 별 5개", () => {
    expect(ratingToStars(10)).toBe("★★★★★");
  });

  it("0점은 빈 별 5개", () => {
    expect(ratingToStars(0)).toBe("☆☆☆☆☆");
  });

  it("5점은 별 2~3개 (반올림)", () => {
    const result = ratingToStars(5);
    expect(result.length).toBe(5);
    expect(result).toMatch(/^[★☆]+$/);
  });

  it("7.5점은 별 4개", () => {
    expect(ratingToStars(7.5)).toBe("★★★★☆");
  });
});

describe("formatVoteCount", () => {
  it("10000 이상은 만 단위", () => {
    expect(formatVoteCount(10000)).toBe("1.0만");
    expect(formatVoteCount(25000)).toBe("2.5만");
  });

  it("1000 이상은 k 단위", () => {
    expect(formatVoteCount(1500)).toBe("1.5k");
    expect(formatVoteCount(9999)).toBe("10.0k");
  });

  it("1000 미만은 그대로", () => {
    expect(formatVoteCount(999)).toBe("999");
    expect(formatVoteCount(0)).toBe("0");
  });
});

describe("truncate", () => {
  it("maxLen 이하면 그대로", () => {
    expect(truncate("hello", 10)).toBe("hello");
  });

  it("maxLen 초과면 자르고 … 추가", () => {
    expect(truncate("abcdefgh", 5)).toBe("abcde…");
  });

  it("딱 maxLen이면 그대로", () => {
    expect(truncate("abcde", 5)).toBe("abcde");
  });
});

describe("positionOverlay", () => {
  it("anchor getBoundingClientRect 기반으로 top/left 설정", () => {
    const overlay = document.createElement("div");
    const anchor = document.createElement("div");
    anchor.getBoundingClientRect = () =>
      ({ top: 100, bottom: 200, left: 50, right: 150 } as DOMRect);

    positionOverlay(overlay, anchor);

    expect(overlay.style.position).toBe("absolute");
    expect(overlay.style.top).toBe("204px"); // bottom(200) + scrollY(0) + 4
    expect(overlay.style.left).toBe("50px");
    expect(overlay.style.zIndex).toBe("99999");
  });
});

describe("renderOverlay / removeOverlay", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("오버레이가 body에 추가됨", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(anchor, makeData(), makeSettings());

    expect(document.getElementById("tmdb-overlay")).not.toBeNull();
  });

  it("평점/투표수 기준 초과 시 highlight 클래스", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(
      anchor,
      makeData({ rating: 8.0, voteCount: 5000 }),
      makeSettings({ minRating: 7.0, minVoteCount: 1000 })
    );

    const el = document.getElementById("tmdb-overlay");
    expect(el?.classList.contains("tmdb-overlay--highlight")).toBe(true);
  });

  it("평점 미달 시 highlight 없음", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(
      anchor,
      makeData({ rating: 5.0, voteCount: 5000 }),
      makeSettings({ minRating: 7.0, minVoteCount: 1000 })
    );

    const el = document.getElementById("tmdb-overlay");
    expect(el?.classList.contains("tmdb-overlay--highlight")).toBe(false);
  });

  it("투표수 미달 시 highlight 없음", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(
      anchor,
      makeData({ rating: 9.0, voteCount: 100 }),
      makeSettings({ minRating: 7.0, minVoteCount: 1000 })
    );

    const el = document.getElementById("tmdb-overlay");
    expect(el?.classList.contains("tmdb-overlay--highlight")).toBe(false);
  });

  it("TV 시리즈는 '시리즈' 텍스트 표시", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(anchor, makeData({ mediaType: "tv" }), makeSettings());

    expect(document.getElementById("tmdb-overlay")?.textContent).toContain("시리즈");
  });

  it("overview 없으면 tmdb-overview 미렌더링", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(anchor, makeData({ overview: "" }), makeSettings());

    expect(document.querySelector(".tmdb-overview")).toBeNull();
  });

  it("renderOverlay 두 번 호출 시 오버레이는 하나만", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(anchor, makeData(), makeSettings());
    renderOverlay(anchor, makeData(), makeSettings());

    expect(document.querySelectorAll("#tmdb-overlay").length).toBe(1);
  });

  it("removeOverlay 후 오버레이 사라짐", () => {
    const anchor = document.createElement("div");
    document.body.appendChild(anchor);
    anchor.getBoundingClientRect = () => ({ top: 0, bottom: 0, left: 0, right: 0 } as DOMRect);

    renderOverlay(anchor, makeData(), makeSettings());
    removeOverlay();

    expect(document.getElementById("tmdb-overlay")).toBeNull();
  });

  it("removeOverlay 오버레이 없을 때도 에러 없음", () => {
    expect(() => removeOverlay()).not.toThrow();
  });
});
