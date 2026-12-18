import type { GraphLink, GraphNode } from "../types";
import { getId } from "./buildGraph";
import { hasImage, wantsName } from "./drawNode";

let lastTime = 0;

// a small step from a number towards where it should end up
function closer(value: number, goal: number, step: number) {
  return value + (goal - value) * step;
}

function isLinked(links: GraphLink[], a: GraphNode, b: GraphNode) {
  for (const link of links) {
    const source = getId(link.source);
    const target = getId(link.target);
    if (source === a.id && target === b.id) return true;
    if (source === b.id && target === a.id) return true;
  }
  return false;
}

// runs before every frame. moves everything a small step towards where it should be
export function animate(
  nodes: GraphNode[],
  links: GraphLink[],
  focus: GraphNode | null,
  scale: number,
  calm: boolean | null,
) {
  const now = performance.now();
  // a longer frame gets a bigger step, but never a huge one
  const time = Math.min(now - lastTime, 32);
  lastTime = now;
  const step = calm ? 1 : time / 70;
  const move = calm ? 1 : time / 120;

  for (const node of nodes) {
    const active = focus !== null && focus.id === node.id;
    node.drawX = closer(node.drawX, node.x || 0, move);
    node.drawY = closer(node.drawY, node.y || 0, move);
    node.size = closer(node.size, active ? 1.1 : 1, move);
    node.nameFade = closer(
      node.nameFade,
      wantsName(node, scale, active) ? 1 : 0,
      step,
    );
    node.imageFade = closer(node.imageFade, hasImage(node) ? 1 : 0, move);

    // when a node is in focus, everything not linked to it fades
    let goal = 1;
    if (focus && focus.id !== node.id && !isLinked(links, focus, node))
      goal = 0.2;
    node.fade = closer(node.fade, goal, step);
  }

  for (const link of links) {
    let goal = 1;
    if (
      focus &&
      getId(link.source) !== focus.id &&
      getId(link.target) !== focus.id
    )
      goal = 0.25;
    // new lines start at 0 so they fade in
    link.fade = closer(link.fade || 0, goal, step);
  }
}
