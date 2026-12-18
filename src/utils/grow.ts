import { discoverMovies, getMovieDetails, getPersonMovies } from "../api/tmdb";
import type { GraphLink, GraphNode, LinkType, Movie } from "../types";
import { getId, movieNode, place, thingNode } from "./buildGraph";
import { getThings } from "./things";

// how many new nodes one click adds
const STEP = 5;

function hasLink(links: GraphLink[], a: string, b: string) {
  for (const link of links) {
    const source = getId(link.source);
    const target = getId(link.target);
    if (source === a && target === b) return true;
    if (source === b && target === a) return true;
  }
  return false;
}

// find movies for a person, tag or studio. label is what the line to the movie says
async function findMovies(node: GraphNode, type: LinkType) {
  const found: { movie: Movie; label: string }[] = [];

  if (node.kind === "person") {
    const credits = await getPersonMovies(node.tmdbId);
    const movies = type === "actors" ? credits.cast : credits.crew;
    movies.sort((a, b) => b.popularity - a.popularity);
    for (const movie of movies) {
      const label = type === "actors" ? movie.character : movie.job;
      found.push({ movie: movie, label: label || "" });
    }
  } else if (node.id.startsWith("genre")) {
    for (const movie of await discoverMovies("with_genres", node.tmdbId)) {
      found.push({ movie: movie, label: "Genre" });
    }
  } else if (node.id.startsWith("keyword")) {
    for (const movie of await discoverMovies("with_keywords", node.tmdbId)) {
      found.push({ movie: movie, label: "Keyword" });
    }
  } else {
    for (const movie of await discoverMovies("with_companies", node.tmdbId)) {
      found.push({ movie: movie, label: "Studio" });
    }
  }

  return found;
}

export async function getMore(
  node: GraphNode,
  type: LinkType,
  nodes: GraphNode[],
  links: GraphLink[],
) {
  const newNodes: GraphNode[] = [];
  const newLinks: GraphLink[] = [];

  // a movie, get more of its things
  if (node.kind === "movie") {
    const details = await getMovieDetails(node.tmdbId);
    for (const thing of getThings(details, type)) {
      if (hasLink(links, node.id, thing.id)) continue;

      // already in the graph, just add the line
      if (nodes.find((n) => n.id === thing.id)) {
        newLinks.push({
          source: node.id,
          target: thing.id,
          label: thing.label,
        });
        continue;
      }

      if (newNodes.length === STEP) continue;
      const newNode = thingNode(thing);
      // start on the clicked node
      place(newNode, node.drawX, node.drawY);
      newNodes.push(newNode);
      newLinks.push({ source: node.id, target: thing.id, label: thing.label });
    }
    return { nodes: newNodes, links: newLinks };
  }

  // a person, tag or studio, get more movies for it
  for (const item of await findMovies(node, type)) {
    if (newNodes.length === STEP) break;
    // skip movies with no poster
    if (!item.movie.poster_path) continue;
    const id = "movie-" + item.movie.id;
    if (hasLink(links, node.id, id)) continue;
    // one line per movie, even if the person had two jobs
    if (hasLink(newLinks, node.id, id)) continue;

    newLinks.push({ source: node.id, target: id, label: item.label });

    if (nodes.find((n) => n.id === id)) continue;
    const newNode = movieNode(item.movie);
    place(newNode, node.drawX, node.drawY);
    newNodes.push(newNode);
  }

  // the new movies can have other things from the graph in them, link those too
  const allDetails = await Promise.all(
    newNodes.map((newNode) => getMovieDetails(newNode.tmdbId)),
  );
  for (const details of allDetails) {
    for (const thing of getThings(details, type)) {
      if (thing.id === node.id) continue;
      if (nodes.find((n) => n.id === thing.id)) {
        newLinks.push({
          source: "movie-" + details.id,
          target: thing.id,
          label: thing.label,
        });
      }
    }
  }

  return { nodes: newNodes, links: newLinks };
}
