export interface TmdbResult {
  id: number;
  title?: string;
  name?: string;
  media_type: "movie" | "tv";
  vote_average: number;
  vote_count: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids: number[];
  overview: string;
  poster_path: string | null;
}

export interface TmdbMovieDetail {
  id: number;
  title: string;
  runtime: number | null;
  vote_average: number;
  vote_count: number;
  release_date: string;
  genres: { id: number; name: string }[];
  overview: string;
  poster_path: string | null;
}

export interface TmdbTvDetail {
  id: number;
  name: string;
  episode_run_time: number[];
  vote_average: number;
  vote_count: number;
  first_air_date: string;
  genres: { id: number; name: string }[];
  overview: string;
  poster_path: string | null;
  number_of_seasons: number;
}

export type TmdbDetail = TmdbMovieDetail | TmdbTvDetail;

export interface OverlayData {
  title: string;
  year: string;
  rating: number;
  voteCount: number;
  runtime: string;
  genres: string[];
  overview: string;
  mediaType: "movie" | "tv";
  posterPath: string | null;
}

export interface UserSettings {
  minRating: number;
  minVoteCount: number;
  highlightColor: string;
  enabled: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  minRating: 7.0,
  minVoteCount: 1000,
  highlightColor: "#FFD700",
  enabled: true,
};

export type BgMessage =
  | { type: "FETCH_TMDB"; title: string; year?: string }
  | { type: "GET_SETTINGS" }
  | { type: "SAVE_SETTINGS"; settings: UserSettings };

export type BgResponse =
  | { success: true; data: OverlayData }
  | { success: false; error: string }
  | { success: true; settings: UserSettings };
