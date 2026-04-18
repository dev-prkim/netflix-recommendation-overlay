import { describe, it, expect, beforeAll } from "vitest";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY as string;
const BASE_URL = "https://api.themoviedb.org/3";

// ─── 사전 조건 체크 ───────────────────────────────────────────────────────────
beforeAll(() => {
  if (!API_KEY || API_KEY === "test-api-key") {
    throw new Error(
      "[통합테스트] VITE_TMDB_API_KEY가 .env에 설정되지 않았습니다.\n" +
      "실행 방법: npm run test:integration"
    );
  }
});

describe("TMDB API Key 유효성", () => {
  it("API key가 .env에 설정되어 있음", () => {
    expect(API_KEY).toBeTruthy();
    expect(typeof API_KEY).toBe("string");
    expect(API_KEY.length).toBeGreaterThan(10);
  });

  it("TMDB /authentication 엔드포인트 정상 응답 (200)", async () => {
    const res = await fetch(`${BASE_URL}/authentication?api_key=${API_KEY}`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
  });

  it("잘못된 API key는 401 반환", async () => {
    const res = await fetch(`${BASE_URL}/authentication?api_key=invalid_key_12345`);
    expect(res.status).toBe(401);
  });
});

describe("TMDB 영화 검색 API", () => {
  it("영화 검색 결과 반환", async () => {
    const res = await fetch(
      `${BASE_URL}/search/movie?api_key=${API_KEY}&query=Inception&language=ko-KR`
    );
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(Array.isArray(data.results)).toBe(true);
    expect(data.results.length).toBeGreaterThan(0);
  });

  it("영화 검색 결과에 필수 필드 포함", async () => {
    const res = await fetch(
      `${BASE_URL}/search/movie?api_key=${API_KEY}&query=Parasite&language=ko-KR`
    );
    const data = await res.json();
    const movie = data.results[0];
    expect(movie).toHaveProperty("id");
    expect(movie).toHaveProperty("title");
    expect(movie).toHaveProperty("vote_average");
    expect(movie).toHaveProperty("vote_count");
    expect(movie).toHaveProperty("release_date");
  });

  it("존재하지 않는 제목은 빈 결과 반환", async () => {
    const res = await fetch(
      `${BASE_URL}/search/movie?api_key=${API_KEY}&query=XXXXXXXXXNOTEXIST12345`
    );
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.results).toEqual([]);
  });
});

describe("TMDB TV 검색 API", () => {
  it("TV 시리즈 검색 결과 반환", async () => {
    const res = await fetch(
      `${BASE_URL}/search/tv?api_key=${API_KEY}&query=Breaking+Bad&language=ko-KR`
    );
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.results.length).toBeGreaterThan(0);
  });

  it("TV 검색 결과에 필수 필드 포함", async () => {
    const res = await fetch(
      `${BASE_URL}/search/tv?api_key=${API_KEY}&query=Squid+Game&language=ko-KR`
    );
    const data = await res.json();
    const show = data.results[0];
    expect(show).toHaveProperty("id");
    expect(show).toHaveProperty("name");
    expect(show).toHaveProperty("vote_average");
    expect(show).toHaveProperty("first_air_date");
  });
});

describe("TMDB 상세 조회 API", () => {
  it("영화 상세 정보 조회 (runtime 포함)", async () => {
    const inceptionId = 27205;
    const res = await fetch(
      `${BASE_URL}/movie/${inceptionId}?api_key=${API_KEY}&language=ko-KR`
    );
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.id).toBe(inceptionId);
    expect(data.runtime).toBeGreaterThan(0);
    expect(Array.isArray(data.genres)).toBe(true);
  });

  it("TV 상세 정보 조회 (episode_run_time 포함)", async () => {
    const breakingBadId = 1396;
    const res = await fetch(
      `${BASE_URL}/tv/${breakingBadId}?api_key=${API_KEY}&language=ko-KR`
    );
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.id).toBe(breakingBadId);
    expect(Array.isArray(data.episode_run_time)).toBe(true);
    expect(Array.isArray(data.genres)).toBe(true);
  });

  it("존재하지 않는 ID는 404 반환", async () => {
    const res = await fetch(`${BASE_URL}/movie/99999999?api_key=${API_KEY}`);
    expect(res.status).toBe(404);
  });
});

describe("TMDB multi 검색 (content.ts에서 사용)", () => {
  it("/search/multi 로 영화+TV 동시 검색", async () => {
    const res = await fetch(
      `${BASE_URL}/search/multi?api_key=${API_KEY}&query=Avengers&language=ko-KR`
    );
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data.results.length).toBeGreaterThan(0);
    // media_type 필드가 있어야 함
    const types = data.results.map((r: { media_type: string }) => r.media_type);
    expect(types.some((t: string) => t === "movie" || t === "tv")).toBe(true);
  });
});
