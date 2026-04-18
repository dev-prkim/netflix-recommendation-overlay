import { describe, it, expect, beforeEach } from "vitest";
import {
  CURRENT_CONFIG,
  CURRENT_VERSION,
  SELECTOR_HISTORY,
  buildCardSelector,
  extractTitleFromCard,
  diagnoseSelectorHealth,
} from "../src/selectors";

describe("buildCardSelector", () => {
  it("cardSelectors를 쉼표로 조인", () => {
    const config = {
      version: "test",
      cardSelectors: [".card-a", ".card-b"],
      titleSelectors: [],
    };
    expect(buildCardSelector(config)).toBe(".card-a, .card-b");
  });

  it("인수 없으면 CURRENT_CONFIG 사용", () => {
    const result = buildCardSelector();
    CURRENT_CONFIG.cardSelectors.forEach((sel) => {
      expect(result).toContain(sel);
    });
  });
});

describe("extractTitleFromCard", () => {
  let card: HTMLElement;

  beforeEach(() => {
    card = document.createElement("div");
    document.body.appendChild(card);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("text attr — .title-card--title span", () => {
    card.innerHTML = '<div class="title-card--title"><span>기생충</span></div>';
    expect(extractTitleFromCard(card)).toBe("기생충");
  });

  it("text attr — .bob-title", () => {
    card.innerHTML = '<div class="bob-title">오징어 게임</div>';
    expect(extractTitleFromCard(card)).toBe("오징어 게임");
  });

  it("text attr — .fallback-text", () => {
    card.innerHTML = '<div class="fallback-text">도깨비</div>';
    expect(extractTitleFromCard(card)).toBe("도깨비");
  });

  it("aria-label attr", () => {
    card.innerHTML = '<div aria-label="킹덤">텍스트</div>';
    expect(extractTitleFromCard(card)).toBe("킹덤");
  });

  it("img alt attr", () => {
    card.innerHTML = '<img alt="미스터 선샤인" />';
    expect(extractTitleFromCard(card)).toBe("미스터 선샤인");
  });

  it("카드 자체 aria-label 폴백", () => {
    card.setAttribute("aria-label", "이태원 클라쓰");
    expect(extractTitleFromCard(card)).toBe("이태원 클라쓰");
  });

  it("타이틀 요소 없으면 빈 문자열", () => {
    card.innerHTML = "<div>텍스트 없음</div>";
    expect(extractTitleFromCard(card)).toBe("");
  });

  it("커스텀 config 사용", () => {
    const customConfig = {
      version: "custom",
      cardSelectors: [".custom"],
      titleSelectors: [{ selector: ".my-title", attr: "text" as const }],
    };
    card.innerHTML = '<div class="my-title">커스텀 타이틀</div>';
    expect(extractTitleFromCard(card, customConfig)).toBe("커스텀 타이틀");
  });
});

describe("diagnoseSelectorHealth", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("카드 없으면 working: false", () => {
    const result = diagnoseSelectorHealth(CURRENT_CONFIG);
    expect(result.working).toBe(false);
    expect(result.foundCards).toBe(0);
  });

  it("카드 있으면 working: true", () => {
    const card = document.createElement("div");
    card.className = "title-card";
    document.body.appendChild(card);

    const result = diagnoseSelectorHealth(CURRENT_CONFIG);
    expect(result.working).toBe(true);
    expect(result.foundCards).toBeGreaterThan(0);
  });

  it("version 반환", () => {
    const result = diagnoseSelectorHealth(CURRENT_CONFIG);
    expect(result.version).toBe(CURRENT_VERSION);
  });
});

describe("CURRENT_CONFIG 무결성", () => {
  it("cardSelectors 비어있지 않음", () => {
    expect(CURRENT_CONFIG.cardSelectors.length).toBeGreaterThan(0);
  });

  it("titleSelectors 비어있지 않음", () => {
    expect(CURRENT_CONFIG.titleSelectors.length).toBeGreaterThan(0);
  });

  it("version 문자열 형식 (YYYY-MM)", () => {
    expect(CURRENT_VERSION).toMatch(/^\d{4}-\d{2}$/);
  });
});

describe("SELECTOR_HISTORY", () => {
  it("히스토리 항목이 존재함", () => {
    expect(SELECTOR_HISTORY.length).toBeGreaterThan(0);
  });

  it("히스토리 각 항목에 version/cardSelectors/titleSelectors 존재", () => {
    for (const entry of SELECTOR_HISTORY) {
      expect(entry.version).toBeTruthy();
      expect(Array.isArray(entry.cardSelectors)).toBe(true);
      expect(Array.isArray(entry.titleSelectors)).toBe(true);
    }
  });
});
