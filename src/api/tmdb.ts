import type { CreditMovie, Movie, MovieDetails } from "../types";

const API = "https://api.themoviedb.org/3";
const KEY = import.meta.env.VITE_TMDB_READ_KEY;

export const IMG = "https://image.tmdb.org/t/p/";

// all tmdb calls go through here
async function get(path: string) {
  const res = await fetch(API + path, {
    headers: { Authorization: "Bearer " + KEY },
  });
  if (!res.ok) {
    throw new Error("tmdb said no: " + res.status);
  }
  return res.json();
}

// search movies, only keep 5
export async function searchMovies(query: string): Promise<Movie[]> {
  const data = await get("/search/movie?query=" + encodeURIComponent(query));
  return data.results.slice(0, 5);
}

// one movie with cast, crew and keywords in the same call
export async function getMovieDetails(id: number): Promise<MovieDetails> {
  return get("/movie/" + id + "?append_to_response=credits,keywords");
}

export async function getPersonMovies(
  id: number,
): Promise<{ cast: CreditMovie[]; crew: CreditMovie[] }> {
  return get("/person/" + id + "/movie_credits");
}

// filter is the tmdb name for it, like with_genres
export async function discoverMovies(
  filter: string,
  id: number,
): Promise<Movie[]> {
  const data = await get(
    "/discover/movie?sort_by=popularity.desc&" + filter + "=" + id,
  );
  return data.results;
}
