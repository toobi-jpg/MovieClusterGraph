import { IMG } from "../api/tmdb";
import type { GraphLink, GraphNode } from "../types";

const INK = "#161514";
const GREY = "#67635c";
const LINE = "#d4cfc4";
const PAPER = "#f0ede6";
const FONT = '"Archivo Variable", "Segoe UI", sans-serif';

const RED = "#c82924";

const PILL_H = 24;

// the images we already loaded
const images: Record<string, HTMLImageElement> = {};

function getImage(path: string) {
  if (!images[path]) {
    const img = new Image();
    img.src = IMG + "w185" + path;
    images[path] = img;
  }
  return images[path];
}

export function hasImage(node: GraphNode) {
  if (!node.image) return false;
  const img = getImage(node.image);
  return img.complete && img.naturalWidth > 0;
}

// the two picked movies and shared people always show their name, the rest when you zoom in or point at them
export function wantsName(node: GraphNode, scale: number, active: boolean) {
  return (
    node.main !== undefined || node.shared === true || active || scale > 0.8
  );
}

function movieWidth(node: GraphNode) {
  return node.main ? 64 : 40;
}

function personRadius(node: GraphNode) {
  return node.shared ? 25 : 19;
}

function pillWidth(node: GraphNode, ctx: CanvasRenderingContext2D) {
  ctx.font = "500 11px " + FONT;
  return ctx.measureText(node.name).width + 22;
}

// how much room a node needs
export function getRadius(node: GraphNode) {
  if (node.kind === "movie") {
    return movieWidth(node) + 14;
  }
  if (node.kind === "person") {
    return personRadius(node) + 14;
  }
  return Math.min(node.name.length * 3 + 14, 65);
}

function drawMovie(
  node: GraphNode,
  x: number,
  y: number,
  ctx: CanvasRenderingContext2D,
) {
  const w = movieWidth(node);
  const h = w * 1.5;
  const left = x - w / 2;
  const top = y - h / 2;
  const round = 2;

  // grey box with a shadow, shows until the poster is loaded
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.25)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, round);
  ctx.fill();
  ctx.restore();

  if (!node.image || node.imageFade === 0) return;
  ctx.save();
  ctx.globalAlpha = ctx.globalAlpha * node.imageFade;
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, round);
  ctx.clip();
  ctx.drawImage(getImage(node.image), left, top, w, h);
  ctx.restore();
}

function drawPerson(
  node: GraphNode,
  x: number,
  y: number,
  ctx: CanvasRenderingContext2D,
) {
  const r = personRadius(node);

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.2)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = node.shared ? RED : "white";
  ctx.beginPath();
  ctx.arc(x, y, r + (node.shared ? 5 : 2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (node.shared) {
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (node.image) {
    if (node.imageFade === 0) return;
    // cut the photo to a circle, use the top part
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * node.imageFade;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(getImage(node.image), x - r, y - r, r * 2, r * 3);
    ctx.restore();
  } else {
    ctx.fillStyle = GREY;
    ctx.font = "600 15px " + FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node.name.slice(0, 1), x, y + 1);
  }
}

// box with the name inside, for tags and studios. red if its shared
function drawPill(
  node: GraphNode,
  x: number,
  y: number,
  ctx: CanvasRenderingContext2D,
) {
  const w = pillWidth(node, ctx);

  ctx.fillStyle = node.shared ? RED : PAPER;
  ctx.strokeStyle = node.shared ? RED : INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - PILL_H / 2, w, PILL_H, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = node.shared ? PAPER : INK;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(node.name, x, y + 1);
}

// name under a node, same size on the screen at any zoom
function drawName(
  node: GraphNode,
  x: number,
  y: number,
  scale: number,
  ctx: CanvasRenderingContext2D,
) {
  if (node.nameFade < 0.01) return;
  let name = node.name;
  if (name.length > 22) {
    name = name.slice(0, 21) + "…";
  }

  ctx.font =
    (node.main || node.shared ? "600 " : "500 ") + 12 / scale + "px " + FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 4 / scale;
  ctx.lineJoin = "round";
  ctx.strokeText(name, x, y);
  ctx.fillStyle = INK;
  ctx.fillText(name, x, y);
}

// draws one node on the canvas
export function drawNode(
  node: GraphNode,
  ctx: CanvasRenderingContext2D,
  scale: number,
) {
  const x = node.drawX;
  const y = node.drawY;

  // new nodes start tiny and see through, then grow from their middle
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(node.size, node.size);
  ctx.translate(-x, -y);
  const alpha = node.fade * Math.min(node.size, 1);
  ctx.globalAlpha = alpha;

  if (node.kind === "movie") {
    drawMovie(node, x, y, ctx);
    ctx.globalAlpha = alpha * node.nameFade;
    drawName(node, x, y + movieWidth(node) * 0.75 + 6 / scale, scale, ctx);
  } else if (node.kind === "person") {
    drawPerson(node, x, y, ctx);
    ctx.globalAlpha = alpha * node.nameFade;
    drawName(node, x, y + personRadius(node) + 5 + 5 / scale, scale, ctx);
  } else {
    drawPill(node, x, y, ctx);
  }

  ctx.restore();
}

export function drawLink(
  link: GraphLink,
  ctx: CanvasRenderingContext2D,
  scale: number,
) {
  // the graph lib has not swapped the ids for the nodes yet
  if (typeof link.source === "string" || typeof link.target === "string")
    return;

  const fade = link.fade || 0;
  if (link.shared) {
    ctx.strokeStyle = "rgba(200, 41, 36, " + 0.6 * fade + ")";
  } else {
    ctx.strokeStyle = "rgba(0, 0, 0, " + 0.15 * fade + ")";
  }
  ctx.lineWidth = (link.shared ? 2 : 1) / scale;
  ctx.beginPath();
  ctx.moveTo(link.source.drawX, link.source.drawY);
  ctx.lineTo(link.target.drawX, link.target.drawY);
  ctx.stroke();
}

// the area of a node you can hover and click
export function drawHitArea(
  node: GraphNode,
  color: string,
  ctx: CanvasRenderingContext2D,
) {
  const x = node.drawX;
  const y = node.drawY;
  ctx.fillStyle = color;

  if (node.kind === "movie") {
    const w = movieWidth(node);
    ctx.fillRect(x - w / 2, y - w * 0.75, w, w * 1.5);
  } else if (node.kind === "person") {
    ctx.beginPath();
    ctx.arc(x, y, personRadius(node) + 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const w = pillWidth(node, ctx);
    ctx.fillRect(x - w / 2, y - PILL_H / 2, w, PILL_H);
  }
}
