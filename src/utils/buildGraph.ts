import type {
  GraphLink,
  GraphNode,
  LinkType,
  Movie,
  MovieDetails,
  Thing,
} from "../types";
import { getThings } from "./things";

const MAX = 8;
// most shared things we show
export const MAX_SHARED = 20;
// how far from the middle the two movies sit
const SIDE = 200;

// get the id of a line end, it can be the id or the node
export function getId(end: string | GraphNode) {
  if (typeof end === "string") {
    return end;
  }
  return end.id;
}

export function movieNode(movie: Movie): GraphNode {
  return {
    id: "movie-" + movie.id,
    kind: "movie",
    tmdbId: movie.id,
    name: movie.title,
    image: movie.poster_path,
    drawX: 0,
    drawY: 0,
    size: 0,
    fade: 1,
    nameFade: 0,
    imageFade: 0,
  };
}

export function thingNode(thing: Thing): GraphNode {
  return {
    id: thing.id,
    kind: thing.kind,
    tmdbId: thing.tmdbId,
    name: thing.name,
    image: thing.image,
    drawX: 0,
    drawY: 0,
    size: 0,
    fade: 1,
    nameFade: 0,
    imageFade: 0,
  };
}

// put a node somewhere and draw it there too
export function place(node: GraphNode, x: number, y: number) {
  node.x = x;
  node.y = y;
  node.drawX = x;
  node.drawY = y;
}

// build the first graph, the two movies with their things around them
// tall is for phones, then the two movies sit over each other instead of side by side
export function buildGraph(
  movieA: MovieDetails,
  movieB: MovieDetails,
  type: LinkType,
  tall: boolean,
) {
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];

  // where the two movies go, a on the left and b on the right
  let ax = -SIDE;
  let ay = 0;
  let bx = SIDE;
  let by = 0;
  if (tall) {
    ax = 0;
    ay = -SIDE;
    bx = 0;
    by = SIDE;
  }

  const a = movieNode(movieA);
  a.main = "a";
  a.fx = ax;
  a.fy = ay;
  place(a, ax, ay);
  a.size = 1;
  const b = movieNode(movieB);
  b.main = "b";
  b.fx = bx;
  b.fy = by;
  place(b, bx, by);
  b.size = 1;
  nodes.push(a);
  nodes.push(b);

  const thingsA = getThings(movieA, type);
  const thingsB = getThings(movieB, type);

  let count = 0;
  for (const thing of thingsA) {
    if (count === MAX_SHARED) break;
    const other = thingsB.find((t) => t.id === thing.id);
    if (!other) continue;
    const node = thingNode(thing);
    node.shared = true;
    place(node, 0, 0);
    nodes.push(node);
    links.push({
      source: a.id,
      target: thing.id,
      label: thing.label,
      shared: true,
    });
    links.push({
      source: b.id,
      target: thing.id,
      label: other.label,
      shared: true,
    });
    count++;
  }

  count = 0;
  for (const thing of thingsA) {
    if (count === MAX) break;
    if (thingsB.find((t) => t.id === thing.id)) continue;
    const node = thingNode(thing);
    // start on top of the movie
    place(node, ax, ay);
    nodes.push(node);
    links.push({ source: a.id, target: thing.id, label: thing.label });
    count++;
  }

  count = 0;
  for (const thing of thingsB) {
    if (count === MAX) break;
    if (thingsA.find((t) => t.id === thing.id)) continue;
    const node = thingNode(thing);
    place(node, bx, by);
    nodes.push(node);
    links.push({ source: b.id, target: thing.id, label: thing.label });
    count++;
  }

  return { nodes, links };
}
