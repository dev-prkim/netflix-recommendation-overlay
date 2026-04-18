import type {
  BgMessage,
  BgResponse,
  OverlayData,
  TmdbMovieDetail,
  TmdbTvDetail,
  TmdbResult,
  UserSettings,
} from "./types";
import { DEFAULT_SETTINGS } from "./types";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY as string;
const BASE_URL = "https://api.themoviedb.org/3";

export async function searchTmdb(title: string, year?: string): Promise<OverlayData> {
  const yearParam = year ? `&year=${year}` : "";
  const searchUrl = `${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(title)}${yearParam}&language=ko-KR`;

  const searchRes = await fetch(searchUrl);
  if (!searchRes.ok) throw new Error(`TMDB search failed: ${searchRes.status}`);

  const searchData = await searchRes.json();
  const results: TmdbResult[] = searchData.results ?? [];
  if (results.length === 0) throw new Error("No results found");

  const top = results[0];
  const mediaType = top.media_type === "movie" ? "movie" : "tv";
  const detailUrl = `${BASE_URL}/${mediaType}/${top.id}?api_key=${API_KEY}&language=ko-KR`;

  const detailRes = await fetch(detailUrl);
  if (!detailRes.ok) throw new Error(`TMDB detail failed: ${detailRes.status}`);

  const detail = await detailRes.json();

  if (mediaType === "movie") {
    const d = detail as TmdbMovieDetail;
    return {
      title: d.title,
      year: d.release_date?.slice(0, 4) ?? "",
      rating: Math.round(d.vote_average * 10) / 10,
      voteCount: d.vote_count,
      runtime: d.runtime ? `${d.runtime}분` : "N/A",
      genres: d.genres.map((g) => g.name),
      overview: d.overview,
      mediaType: "movie",
      posterPath: d.poster_path,
    };
  } else {
    const d = detail as TmdbTvDetail;
    const avgRuntime =
      d.episode_run_time.length > 0
        ? `${Math.round(d.episode_run_time.reduce((a, b) => a + b, 0) / d.episode_run_time.length)}분/화`
        : "N/A";
    return {
      title: d.name,
      year: d.first_air_date?.slice(0, 4) ?? "",
      rating: Math.round(d.vote_average * 10) / 10,
      voteCount: d.vote_count,
      runtime: avgRuntime,
      genres: d.genres.map((g) => g.name),
      overview: d.overview,
      mediaType: "tv",
      posterPath: d.poster_path,
    };
  }
}

export async function getSettings(): Promise<UserSettings> {
  return new Promise((resolve) => {
    chrome.storage.sync.get("settings", (result) => {
      resolve((result["settings"] as UserSettings) ?? DEFAULT_SETTINGS);
    });
  });
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ settings }, resolve);
  });
}

chrome.runtime.onMessage.addListener(
  (message: BgMessage, _sender, sendResponse: (r: BgResponse) => void) => {
    if (message.type === "FETCH_TMDB") {
      searchTmdb(message.title, message.year)
        .then((data) => sendResponse({ success: true, data }))
        .catch((err) =>
          sendResponse({ success: false, error: String(err.message) })
        );
      return true;
    }

    if (message.type === "GET_SETTINGS") {
      getSettings().then((settings) =>
        sendResponse({ success: true, settings } as BgResponse)
      );
      return true;
    }

    if (message.type === "SAVE_SETTINGS") {
      saveSettings(message.settings).then(() =>
        sendResponse({ success: true, settings: message.settings } as BgResponse)
      );
      return true;
    }
  }
);
