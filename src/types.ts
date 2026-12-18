export type Movie = {
  id: number;
  title: string;
  release_date: string;
  poster_path: string | null;
  backdrop_path: string | null;
};

export type CreditMovie = Movie & {
  popularity: number;
  character?: string;
  job?: string;
};

export type CastPerson = {
  id: number;
  name: string;
  profile_path: string | null;
  character: string;
};

export type CrewPerson = {
  id: number;
  name: string;
  profile_path: string | null;
  job: string;
};

export type LinkType = "actors" | "crew" | "tags" | "studios";

// person, tag or studio that a movie has
export type Thing = {
  id: string;
  kind: "person" | "tag" | "studio";
  tmdbId: number;
  name: string;
  image: string | null;
  label: string;
};

export type GraphNode = {
  id: string;
  kind: "movie" | "person" | "tag" | "studio";
  tmdbId: number;
  name: string;
  image: string | null;
  // set on the two picked movies
  main?: "a" | "b";
  // true when both picked movies have it
  shared?: boolean;
  // where it is, the graph lib moves these
  x?: number;
  y?: number;
  fx?: number;
  fy?: number;
  drawX: number;
  drawY: number;
  size: number;
  fade: number;
  nameFade: number;
  imageFade: number;
};

export type GraphLink = {
  source: string | GraphNode;
  target: string | GraphNode;
  label: string;
  shared?: boolean;
  fade?: number;
};

export type MovieDetails = Movie & {
  genres: { id: number; name: string }[];
  production_companies: { id: number; name: string }[];
  credits: { cast: CastPerson[]; crew: CrewPerson[] };
  keywords: { keywords: { id: number; name: string }[] };
};
