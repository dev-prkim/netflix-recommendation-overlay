import { describe, it, expect, vi } from "vitest";
import { parseFormValues, applySettingsToForm } from "../src/popup/popup";
import type { BgResponse, UserSettings } from "../src/types";
import { DEFAULT_SETTINGS } from "../src/types";

describe("parseFormValues", () => {
  it("정상 값 파싱", () => {
    const result = parseFormValues({
      enabled: true,
      minRating: "8.5",
      minVoteCount: "5000",
      highlightColor: "#ff0000",
    });
    expect(result.enabled).toBe(true);
    expect(result.minRating).toBe(8.5);
    expect(result.minVoteCount).toBe(5000);
    expect(result.highlightColor).toBe("#ff0000");
  });

  it("빈 minRating → DEFAULT 폴백", () => {
    const result = parseFormValues({
      enabled: false,
      minRating: "",
      minVoteCount: "1000",
      highlightColor: "#ffd700",
    });
    expect(result.minRating).toBe(DEFAULT_SETTINGS.minRating);
  });

  it("빈 minVoteCount → DEFAULT 폴백", () => {
    const result = parseFormValues({
      enabled: false,
      minRating: "7.0",
      minVoteCount: "",
      highlightColor: "#ffd700",
    });
    expect(result.minVoteCount).toBe(DEFAULT_SETTINGS.minVoteCount);
  });

  it("enabled: false", () => {
    const result = parseFormValues({
      enabled: false,
      minRating: "7.0",
      minVoteCount: "1000",
      highlightColor: "#ffd700",
    });
    expect(result.enabled).toBe(false);
  });
});

describe("applySettingsToForm", () => {
  function makeEls() {
    const enabled = document.createElement("input") as HTMLInputElement;
    const minRating = document.createElement("input") as HTMLInputElement;
    const minVoteCount = document.createElement("input") as HTMLInputElement;
    const highlightColor = document.createElement("input") as HTMLInputElement;
    const colorHex = document.createElement("span");
    return { enabled, minRating, minVoteCount, highlightColor, colorHex };
  }

  it("설정값이 폼 요소에 반영됨", () => {
    const els = makeEls();
    const settings: UserSettings = {
      enabled: true,
      minRating: 8.0,
      minVoteCount: 2000,
      highlightColor: "#00ff00",
    };
    applySettingsToForm(settings, els);

    expect(els.enabled.checked).toBe(true);
    expect(els.minRating.value).toBe("8");
    expect(els.minVoteCount.value).toBe("2000");
    expect(els.highlightColor.value).toBe("#00ff00");
    expect(els.colorHex.textContent).toBe("#00FF00");
  });

  it("highlightColor 대문자로 표시", () => {
    const els = makeEls();
    applySettingsToForm({ ...DEFAULT_SETTINGS, highlightColor: "#aabbcc" }, els);
    expect(els.colorHex.textContent).toBe("#AABBCC");
  });

  it("enabled: false 반영", () => {
    const els = makeEls();
    applySettingsToForm({ ...DEFAULT_SETTINGS, enabled: false }, els);
    expect(els.enabled.checked).toBe(false);
  });
});

describe("popup chrome.runtime 연동", () => {
  it("GET_SETTINGS 응답으로 설정 수신", () => {
    const mockSettings: UserSettings = {
      enabled: true,
      minRating: 8.0,
      minVoteCount: 2000,
      highlightColor: "#00ff00",
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, cb: unknown) => {
      (cb as (r: BgResponse) => void)({ success: true, settings: mockSettings });
    });

    let received: UserSettings | null = null;
    chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (res: BgResponse) => {
      if (res.success && "settings" in res) received = res.settings;
    });

    expect(received).toEqual(mockSettings);
  });

  it("SAVE_SETTINGS 전송 시 콜백 호출", () => {
    const cb = vi.fn();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (chrome.runtime.sendMessage as any).mockImplementation((_msg: unknown, callback: unknown) => {
      (callback as () => void)();
    });
    chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", settings: DEFAULT_SETTINGS }, cb);
    expect(cb).toHaveBeenCalled();
  });
});

describe("DEFAULT_SETTINGS 유효성", () => {
  it("minRating 0~10 범위", () => {
    expect(DEFAULT_SETTINGS.minRating).toBeGreaterThanOrEqual(0);
    expect(DEFAULT_SETTINGS.minRating).toBeLessThanOrEqual(10);
  });

  it("minVoteCount 양수", () => {
    expect(DEFAULT_SETTINGS.minVoteCount).toBeGreaterThan(0);
  });

  it("highlightColor hex 형식", () => {
    expect(DEFAULT_SETTINGS.highlightColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });

  it("enabled 기본값 true", () => {
    expect(DEFAULT_SETTINGS.enabled).toBe(true);
  });
});
