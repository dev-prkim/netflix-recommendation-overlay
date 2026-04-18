import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  CURRENT_CONFIG,
  CURRENT_VERSION,
  SELECTOR_HISTORY,
  buildCardSelector,
  buildPopupSelector,
  extractTitleFromCard,
  extractTitleFromPopup,
  findInjectTarget,
  diagnoseSelectorHealth,
} from "../src/selectors";

describe("buildCardSelector", () => {
  it("cardSelectors를 쉼표로 조인", () => {
    const cfg = { version: "t", cardSelectors: [".a", ".b"], popupSelectors: [], injectTargetSelectors: [], titleSelectors: [] };
    expect(buildCardSelector(cfg)).toBe(".a, .b");
  });

  it("인수 없으면 CURRENT_CONFIG 사용", () => {
    const result = buildCardSelector();
    CURRENT_CONFIG.cardSelectors.forEach((sel) => expect(result).toContain(sel));
  });
});

describe("buildPopupSelector", () => {
  it("popupSelectors를 쉼표로 조인", () => {
    const cfg = { version: "t", cardSelectors: [], popupSelectors: [".popup-a", ".popup-b"], injectTargetSelectors: [], titleSelectors: [] };
    expect(buildPopupSelector(cfg)).toBe(".popup-a, .popup-b");
  });

  it("CURRENT_CONFIG 팝업 셀렉터 포함", () => {
    const result = buildPopupSelector();
    expect(result).toContain("mini-modal");
  });
});

describe("extractTitleFromCard", () => {
  let card: HTMLElement;
  beforeEach(() => { card = document.createElement("div"); document.body.appendChild(card); });
  afterEach(() => { document.body.innerHTML = ""; });

  it(".bob-title → text", () => {
    card.innerHTML = '<div class="bob-title">기생충</div>';
    expect(extractTitleFromCard(card)).toBe("기생충");
  });

  it("img alt 폴백", () => {
    card.innerHTML = '<img alt="오징어 게임" />';
    expect(extractTitleFromCard(card)).toBe("오징어 게임");
  });

  it("요소 없으면 빈 문자열", () => {
    expect(extractTitleFromCard(card)).toBe("");
  });
});

describe("extractTitleFromPopup", () => {
  let popup: HTMLElement;
  beforeEach(() => { popup = document.createElement("div"); popup.className = "mini-modal"; document.body.appendChild(popup); });
  afterEach(() => { document.body.innerHTML = ""; });

  it(".bob-title → text", () => {
    popup.innerHTML = '<div class="bob-title">킹덤</div>';
    expect(extractTitleFromPopup(popup)).toBe("킹덤");
  });

  it(".previewModal--bob-title span → text", () => {
    popup.innerHTML = '<div class="previewModal--bob-title"><span>도깨비</span></div>';
    expect(extractTitleFromPopup(popup)).toBe("도깨비");
  });

  it("img alt 폴백", () => {
    popup.innerHTML = '<img alt="미스터 선샤인" />';
    expect(extractTitleFromPopup(popup)).toBe("미스터 선샤인");
  });

  it("팝업 자체 aria-label 폴백", () => {
    popup.setAttribute("aria-label", "이태원 클라쓰");
    expect(extractTitleFromPopup(popup)).toBe("이태원 클라쓰");
  });

  it("타이틀 없으면 빈 문자열", () => {
    expect(extractTitleFromPopup(popup)).toBe("");
  });
});

describe("findInjectTarget", () => {
  beforeEach(() => { document.body.innerHTML = ""; });

  it(".previewModal--metaData 있으면 반환", () => {
    const popup = document.createElement("div");
    popup.innerHTML = '<div class="previewModal--metaData"></div>';
    document.body.appendChild(popup);
    const target = findInjectTarget(popup);
    expect(target.className).toBe("previewModal--metaData");
  });

  it("일치하는 target 없으면 팝업 자체 반환", () => {
    const popup = document.createElement("div");
    document.body.appendChild(popup);
    expect(findInjectTarget(popup)).toBe(popup);
  });
});

describe("diagnoseSelectorHealth", () => {
  beforeEach(() => { document.body.innerHTML = ""; });

  it("팝업 없으면 working: false", () => {
    expect(diagnoseSelectorHealth().working).toBe(false);
  });

  it("팝업 있으면 working: true", () => {
    const el = document.createElement("div");
    el.className = "mini-modal";
    document.body.appendChild(el);
    const r = diagnoseSelectorHealth();
    expect(r.working).toBe(true);
    expect(r.foundPopups).toBeGreaterThan(0);
  });

  it("version 반환", () => {
    expect(diagnoseSelectorHealth().version).toBe(CURRENT_VERSION);
  });
});

describe("CURRENT_CONFIG 무결성", () => {
  it("popupSelectors 비어있지 않음", () => expect(CURRENT_CONFIG.popupSelectors.length).toBeGreaterThan(0));
  it("injectTargetSelectors 비어있지 않음", () => expect(CURRENT_CONFIG.injectTargetSelectors.length).toBeGreaterThan(0));
  it("titleSelectors 비어있지 않음", () => expect(CURRENT_CONFIG.titleSelectors.length).toBeGreaterThan(0));
  it("version 형식 (YYYY-MM)", () => expect(CURRENT_VERSION).toMatch(/^\d{4}-\d{2}$/));
});

describe("SELECTOR_HISTORY", () => {
  it("히스토리 항목 존재", () => expect(SELECTOR_HISTORY.length).toBeGreaterThan(0));
  it("각 항목에 version/popupSelectors 존재", () => {
    for (const entry of SELECTOR_HISTORY) {
      expect(entry.version).toBeTruthy();
      expect(Array.isArray(entry.popupSelectors)).toBe(true);
    }
  });
});
