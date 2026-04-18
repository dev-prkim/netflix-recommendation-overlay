import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  attachListeners,
  scanCards,
  onMouseEnter,
  onMouseLeave,
  fetchAndShow,
  loadSettings,
} from "../src/content";
import type { BgResponse, OverlayData } from "../src/types";
import { DEFAULT_SETTINGS } from "../src/types";

function makeCard(innerHTML = ""): HTMLElement {
  const card = document.createElement("div");
  card.className = "title-card";
  card.innerHTML = innerHTML;
  document.body.appendChild(card);
  return card;
}

const mockOverlayData: OverlayData = {
  title: "테스트",
  year: "2023",
  rating: 8.0,
  voteCount: 3000,
  runtime: "120분",
  genres: ["액션"],
  overview: "줄거리",
  mediaType: "movie",
  posterPath: null,
};

beforeEach(() => {
  document.body.innerHTML = "";
  vi.useFakeTimers();
  // 모듈 레벨 currentCard 상태 초기화
  onMouseLeave();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("attachListeners", () => {
  it("카드에 tmdbBound 마킹", () => {
    const card = makeCard();
    attachListeners(card);
    expect(card.dataset.tmdbBound).toBe("1");
  });

  it("중복 호출 시 리스너 한 번만 등록", () => {
    const card = makeCard();
    const spy = vi.spyOn(card, "addEventListener");
    attachListeners(card);
    attachListeners(card);
    expect(spy).toHaveBeenCalledTimes(2); // mouseenter + mouseleave 최초 1회만
  });
});

describe("scanCards", () => {
  it(".title-card 요소에 리스너 부착", () => {
    const card = makeCard();
    scanCards();
    expect(card.dataset.tmdbBound).toBe("1");
  });

  it("이미 바인딩된 카드는 재등록 안 함", () => {
    const card = makeCard();
    card.dataset.tmdbBound = "1";
    const spy = vi.spyOn(card, "addEventListener");
    scanCards();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("onMouseEnter / onMouseLeave", () => {
  it("mouseenter 후 400ms 지나면 fetchAndShow 호출", async () => {
    const card = makeCard('<span class="title-card--title"><span>인셉션</span></span>');
    const successRes: BgResponse = { success: true, data: mockOverlayData };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)(successRes);
    });

    const event = new MouseEvent("mouseenter");
    Object.defineProperty(event, "currentTarget", { value: card });
    onMouseEnter(event);

    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(400);
    expect(chrome.runtime.sendMessage).toHaveBeenCalled();
  });

  it("mouseleave 시 타이머 취소 + removeOverlay", async () => {
    const card = makeCard();
    const event = new MouseEvent("mouseenter");
    Object.defineProperty(event, "currentTarget", { value: card });
    onMouseEnter(event);

    onMouseLeave();

    await vi.advanceTimersByTimeAsync(400);
    // 타이머 취소로 sendMessage 미호출
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it("같은 카드 재진입 시 중복 호출 없음", async () => {
    const card = makeCard('<span class="title-card--title"><span>중복테스트</span></span>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    const event = new MouseEvent("mouseenter");
    Object.defineProperty(event, "currentTarget", { value: card });

    onMouseEnter(event);
    onMouseEnter(event); // 같은 카드 재진입

    await vi.advanceTimersByTimeAsync(400);
    expect(chrome.runtime.sendMessage).toHaveBeenCalledTimes(1);
  });
});

describe("fetchAndShow", () => {
  it("타이틀 추출 실패 시 sendMessage 미호출", async () => {
    const card = makeCard(); // 타이틀 요소 없음
    await fetchAndShow(card);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it("타이틀 있으면 FETCH_TMDB 메시지 전송", async () => {
    const card = makeCard('<span class="title-card--title"><span>기생충</span></span>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    await fetchAndShow(card);

    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: "FETCH_TMDB", title: "기생충" }),
      expect.any(Function)
    );
  });

  it("API 실패 응답 시 오버레이 미렌더링", async () => {
    const card = makeCard('<span class="title-card--title"><span>오류영화</span></span>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: false, error: "Not found" });
    });

    await fetchAndShow(card);

    expect(document.getElementById("tmdb-overlay")).toBeNull();
  });
});

describe("loadSettings", () => {
  it("GET_SETTINGS 메시지 전송", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, settings: DEFAULT_SETTINGS });
    });

    loadSettings();

    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
      { type: "GET_SETTINGS" },
      expect.any(Function)
    );
  });
});
