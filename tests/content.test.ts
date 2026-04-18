import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  loadSettings,
  isNetflixPopup,
  handlePopup,
  injectWidget,
  checkForPopup,
} from "../src/content";
import type { BgResponse, OverlayData } from "../src/types";
import { DEFAULT_SETTINGS } from "../src/types";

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

function makePopup(titleHtml = ""): HTMLElement {
  const popup = document.createElement("div");
  popup.className = "previewModal--container mini-modal";
  if (titleHtml) popup.innerHTML = titleHtml;
  document.body.appendChild(popup);
  return popup;
}

beforeEach(() => {
  document.body.innerHTML = "";
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("isNetflixPopup", () => {
  it(".mini-modal 요소는 true", () => {
    const el = document.createElement("div");
    el.className = "mini-modal";
    expect(isNetflixPopup(el)).toBe(true);
  });

  it(".previewModal--container 요소는 true", () => {
    const el = document.createElement("div");
    el.className = "previewModal--container";
    expect(isNetflixPopup(el)).toBe(true);
  });

  it("일반 div는 false", () => {
    const el = document.createElement("div");
    el.className = "some-other-class";
    expect(isNetflixPopup(el)).toBe(false);
  });
});

describe("handlePopup", () => {
  it("이미 tmdbInjected 마킹된 팝업은 재처리 안 함", async () => {
    const popup = makePopup('<div class="bob-title">테스트</div>');
    popup.dataset.tmdbInjected = "1";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    handlePopup(popup);
    await vi.advanceTimersByTimeAsync(300);

    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it("300ms 후 injectWidget 호출 (sendMessage 발생)", async () => {
    const popup = makePopup('<div class="bob-title">기생충</div>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    handlePopup(popup);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(300);
    expect(chrome.runtime.sendMessage).toHaveBeenCalled();
  });
});

describe("injectWidget", () => {
  it("타이틀 없으면 sendMessage 미호출", async () => {
    const popup = makePopup(); // 타이틀 없음
    await injectWidget(popup);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it("타이틀 있으면 FETCH_TMDB 메시지 전송", async () => {
    const popup = makePopup('<div class="bob-title">인셉션</div>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    await injectWidget(popup);
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ type: "FETCH_TMDB", title: "인셉션" }),
      expect.any(Function)
    );
  });

  it("팝업이 DOM에서 제거된 후 응답 오면 위젯 미삽입", async () => {
    const popup = makePopup('<div class="bob-title">사라진팝업</div>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      popup.remove(); // 응답 전 팝업 제거
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    await injectWidget(popup);
    expect(popup.querySelector(".tmdb-widget")).toBeNull();
  });

  it("API 실패 시 위젯 미삽입", async () => {
    const popup = makePopup('<div class="bob-title">오류영화</div>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: false, error: "Not found" });
    });

    await injectWidget(popup);
    expect(popup.querySelector(".tmdb-widget")).toBeNull();
  });

  it("injectWidget 후 tmdbInjected 마킹", async () => {
    const popup = makePopup('<div class="bob-title">마킹테스트</div>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    await injectWidget(popup);
    expect(popup.dataset.tmdbInjected).toBe("1");
  });
});

describe("checkForPopup", () => {
  it("요소 자체가 팝업이면 handlePopup 경로 진입 (300ms 후 sendMessage)", async () => {
    const popup = makePopup('<div class="bob-title">직접팝업</div>');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    checkForPopup(popup);
    await vi.advanceTimersByTimeAsync(300);
    expect(chrome.runtime.sendMessage).toHaveBeenCalled();
  });

  it("요소 내부에 팝업이 있으면 handlePopup 경로 진입", async () => {
    const wrapper = document.createElement("div");
    const popup = document.createElement("div");
    popup.className = "mini-modal";
    popup.innerHTML = '<div class="bob-title">중첩팝업</div>';
    wrapper.appendChild(popup);
    document.body.appendChild(wrapper);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, data: mockOverlayData });
    });

    checkForPopup(wrapper);
    await vi.advanceTimersByTimeAsync(300);
    expect(chrome.runtime.sendMessage).toHaveBeenCalled();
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
