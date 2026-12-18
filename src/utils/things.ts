import type { LinkType, MovieDetails, Thing } from "../types";

export const LINK_TYPES: { type: LinkType; name: string }[] = [
  { type: "actors", name: "Actors" },
  { type: "crew", name: "Crew" },
  { type: "tags", name: "Genres and keywords" },
  { type: "studios", name: "Studios" },
];

const WORDS = {
  actors: { one: "actor", many: "actors", none: "actors" },
  crew: { one: "crew member", many: "crew members", none: "crew members" },
  tags: {
    one: "genre or keyword",
    many: "genres and keywords",
    none: "genres or keywords",
  },
  studios: { one: "studio", many: "studios", none: "studios" },
};

// the sentence over the graph, like "Heat and Ronin share 2 actors."
export function getSentence(
  titleA: string,
  titleB: string,
  type: LinkType,
  count: number,
) {
  const start = titleA + " and " + titleB + " share ";
  if (count === 0) {
    return start + "no " + WORDS[type].none + ".";
  }
  if (count === 1) {
    return start + "1 " + WORDS[type].one + ".";
  }
  return start + count + " " + WORDS[type].many + ".";
}

// the crew jobs we care about, biggest first
const JOBS = [
  "Director",
  "Screenplay",
  "Writer",
  "Story",
  "Novel",
  "Producer",
  "Executive Producer",
  "Director of Photography",
  "Original Music Composer",
  "Editor",
];

// get the things of a movie for one link type
export function getThings(movie: MovieDetails, type: LinkType) {
  const things: Thing[] = [];

  if (type === "actors") {
    for (const person of movie.credits.cast) {
      // dont add the same person twice
      if (things.find((thing) => thing.tmdbId === person.id)) continue;
      things.push({
        id: "person-" + person.id,
        kind: "person",
        tmdbId: person.id,
        name: person.name,
        image: person.profile_path,
        label: person.character,
      });
    }
  }

  if (type === "crew") {
    for (const job of JOBS) {
      for (const person of movie.credits.crew) {
        if (person.job !== job) continue;
        // same person with two jobs, just add the job to the label
        const found = things.find((thing) => thing.tmdbId === person.id);
        if (found) {
          found.label = found.label + ", " + job;
          continue;
        }
        things.push({
          id: "person-" + person.id,
          kind: "person",
          tmdbId: person.id,
          name: person.name,
          image: person.profile_path,
          label: job,
        });
      }
    }
  }

  if (type === "tags") {
    for (const genre of movie.genres) {
      things.push({
        id: "genre-" + genre.id,
        kind: "tag",
        tmdbId: genre.id,
        name: genre.name,
        image: null,
        label: "Genre",
      });
    }
    for (const keyword of movie.keywords.keywords) {
      things.push({
        id: "keyword-" + keyword.id,
        kind: "tag",
        tmdbId: keyword.id,
        name: keyword.name,
        image: null,
        label: "Keyword",
      });
    }
  }

  if (type === "studios") {
    for (const company of movie.production_companies) {
      things.push({
        id: "studio-" + company.id,
        kind: "studio",
        tmdbId: company.id,
        name: company.name,
        image: null,
        label: "Studio",
      });
    }
  }

  return things;
}

export function countShared(a: MovieDetails, b: MovieDetails, type: LinkType) {
  const thingsB = getThings(b, type);
  let count = 0;
  for (const thing of getThings(a, type)) {
    if (thingsB.find((other) => other.id === thing.id)) {
      count++;
    }
  }
  return count;
}
