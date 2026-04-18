import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchTmdb, getSettings, saveSettings } from "../src/background";
import type { UserSettings } from "../src/types";
import { DEFAULT_SETTINGS } from "../src/types";

const mockMovieSearchResponse = {
  results: [
    {
      id: 123,
      title: "Inception",
      media_type: "movie",
      vote_average: 8.8,
      vote_count: 35000,
      release_date: "2010-07-16",
      genre_ids: [28, 878],
      overview: "A thief who steals corporate secrets.",
      poster_path: "/inception.jpg",
    },
  ],
};

const mockMovieDetailResponse = {
  id: 123,
  title: "인셉션",
  runtime: 148,
  vote_average: 8.8,
  vote_count: 35000,
  release_date: "2010-07-16",
  genres: [{ id: 28, name: "액션" }, { id: 878, name: "SF" }],
  overview: "도둑이 기업 비밀을 훔친다.",
  poster_path: "/inception.jpg",
};

const mockTvSearchResponse = {
  results: [
    {
      id: 456,
      name: "Breaking Bad",
      media_type: "tv",
      vote_average: 9.5,
      vote_count: 18000,
      first_air_date: "2008-01-20",
      genre_ids: [18, 80],
      overview: "Chemistry teacher turns drug manufacturer.",
      poster_path: "/bb.jpg",
    },
  ],
};

const mockTvDetailResponse = {
  id: 456,
  name: "브레이킹 배드",
  episode_run_time: [47, 48],
  vote_average: 9.5,
  vote_count: 18000,
  first_air_date: "2008-01-20",
  genres: [{ id: 18, name: "드라마" }, { id: 80, name: "범죄" }],
  overview: "화학 선생님이 마약 제조자로.",
  poster_path: "/bb.jpg",
  number_of_seasons: 5,
};

function mockFetchSequence(...responses: { ok: boolean; body: object }[]) {
  let call = 0;
  return vi.fn(() => {
    const { ok, body } = responses[call++ % responses.length];
    return Promise.resolve({ ok, status: ok ? 200 : 401, json: () => Promise.resolve(body) });
  });
}

beforeEach(() => {
  vi.stubGlobal("fetch", undefined);
});

describe("searchTmdb — 영화", () => {
  it("TMDB를 두 번 호출 (search + detail)", async () => {
    const mockFetch = mockFetchSequence(
      { ok: true, body: mockMovieSearchResponse },
      { ok: true, body: mockMovieDetailResponse }
    );
    vi.stubGlobal("fetch", mockFetch);

    await searchTmdb("Inception");
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("OverlayData 변환 — 영화", async () => {
    vi.stubGlobal("fetch", mockFetchSequence(
      { ok: true, body: mockMovieSearchResponse },
      { ok: true, body: mockMovieDetailResponse }
    ));

    const data = await searchTmdb("Inception");
    expect(data.title).toBe("인셉션");
    expect(data.year).toBe("2010");
    expect(data.rating).toBe(8.8);
    expect(data.runtime).toBe("148분");
    expect(data.genres).toContain("액션");
    expect(data.mediaType).toBe("movie");
  });

  it("year 파라미터 URL 포함", async () => {
    const mockFetch = mockFetchSequence(
      { ok: true, body: mockMovieSearchResponse },
      { ok: true, body: mockMovieDetailResponse }
    );
    vi.stubGlobal("fetch", mockFetch);

    await searchTmdb("Inception", "2010");
    expect((mockFetch.mock.calls[0][0] as unknown as string)).toContain("year=2010");
  });

  it("runtime null이면 N/A", async () => {
    vi.stubGlobal("fetch", mockFetchSequence(
      { ok: true, body: mockMovieSearchResponse },
      { ok: true, body: { ...mockMovieDetailResponse, runtime: null } }
    ));

    const data = await searchTmdb("Inception");
    expect(data.runtime).toBe("N/A");
  });
});

describe("searchTmdb — TV", () => {
  it("TV 엔드포인트 사용", async () => {
    const mockFetch = mockFetchSequence(
      { ok: true, body: mockTvSearchResponse },
      { ok: true, body: mockTvDetailResponse }
    );
    vi.stubGlobal("fetch", mockFetch);

    await searchTmdb("Breaking Bad");
    expect((mockFetch.mock.calls[1][0] as unknown as string)).toContain("/tv/456");
  });

  it("OverlayData 변환 — TV (러닝타임 평균)", async () => {
    vi.stubGlobal("fetch", mockFetchSequence(
      { ok: true, body: mockTvSearchResponse },
      { ok: true, body: mockTvDetailResponse }
    ));

    const data = await searchTmdb("Breaking Bad");
    expect(data.title).toBe("브레이킹 배드");
    expect(data.year).toBe("2008");
    expect(data.runtime).toBe("48분/화");
    expect(data.mediaType).toBe("tv");
  });

  it("episode_run_time 비어있으면 N/A", async () => {
    vi.stubGlobal("fetch", mockFetchSequence(
      { ok: true, body: mockTvSearchResponse },
      { ok: true, body: { ...mockTvDetailResponse, episode_run_time: [] } }
    ));

    const data = await searchTmdb("Breaking Bad");
    expect(data.runtime).toBe("N/A");
  });
});

describe("searchTmdb — 오류 처리", () => {
  it("결과 없으면 에러", async () => {
    vi.stubGlobal("fetch", mockFetchSequence({ ok: true, body: { results: [] } }));
    await expect(searchTmdb("없는영화")).rejects.toThrow("No results found");
  });

  it("search API 실패 시 에러", async () => {
    vi.stubGlobal("fetch", mockFetchSequence({ ok: false, body: {} }));
    await expect(searchTmdb("test")).rejects.toThrow("TMDB search failed");
  });

  it("detail API 실패 시 에러", async () => {
    const mockFetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockMovieSearchResponse) })
      .mockResolvedValueOnce({ ok: false, status: 404, json: () => Promise.resolve({}) });
    vi.stubGlobal("fetch", mockFetch);
    await expect(searchTmdb("Inception")).rejects.toThrow("TMDB detail failed");
  });
});

describe("getSettings", () => {
  it("저장된 설정 없으면 DEFAULT_SETTINGS 반환", async () => {
    const settings = await getSettings();
    expect(settings).toEqual(DEFAULT_SETTINGS);
  });

  it("저장된 설정 반환", async () => {
    const custom: UserSettings = { ...DEFAULT_SETTINGS, minRating: 9.0 };
    chrome.storage.sync.set({ settings: custom });
    const settings = await getSettings();
    expect(settings).toEqual(custom);
  });
});

describe("saveSettings", () => {
  it("설정 저장 후 불러오기", async () => {
    const custom: UserSettings = { ...DEFAULT_SETTINGS, minVoteCount: 5000 };
    await saveSettings(custom);
    const saved = await getSettings();
    expect(saved).toEqual(custom);
  });
});
