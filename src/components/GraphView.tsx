import { forceCollide } from "d3-force";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import type { ForceGraphMethods } from "react-force-graph-2d";
import { IMG } from "../api/tmdb";
import type { GraphLink, GraphNode, LinkType, MovieDetails } from "../types";
import { animate } from "../utils/animate";
import { buildGraph, getId } from "../utils/buildGraph";
import { drawHitArea, drawLink, drawNode, getRadius } from "../utils/drawNode";
import { getMore } from "../utils/grow";
import { getSentence } from "../utils/things";
import LinkTypePicker from "./LinkTypePicker";
import NodeCard from "./NodeCard";
import type { CardRow } from "./NodeCard";

type Props = {
  movieA: MovieDetails;
  movieB: MovieDetails;
  linkType: LinkType;
  counts: Record<LinkType, number>;
  onLinkTypeChange: (type: LinkType) => void;
  onBack: () => void;
};

function GraphView({
  movieA,
  movieB,
  linkType,
  counts,
  onLinkTypeChange,
  onBack,
}: Props) {
  // the nodes and lines in the graph
  const [data, setData] = useState(() =>
    buildGraph(movieA, movieB, linkType, window.innerWidth < 640),
  );
  const [loading, setLoading] = useState(false);
  // the ids of the nodes we already grew from
  const [grown, setGrown] = useState<string[]>([]);
  // the ids of the nodes that have nothing more to show
  const [done, setDone] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const graphRef = useRef<ForceGraphMethods | undefined>(undefined);
  const [hovered, setHovered] = useState<GraphNode | null>(null);
  const [selected, setSelected] = useState<GraphNode | null>(null);
  // true if the user asked their system for less animation
  const calm = useReducedMotion();
  const moveTime = calm ? 0 : 400;
  // true when the graph changed and the camera has to fit it again
  const needFit = useRef(true);
  const fitted = useRef(false);
  const [size, setSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  useEffect(() => {
    function onResize() {
      setSize({ width: window.innerWidth, height: window.innerHeight });
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    // push the nodes apart more than the default
    graphRef.current?.d3Force("charge")?.strength(-220);
    graphRef.current?.d3Force("link")?.distance(110);
    graphRef.current?.d3Force(
      "collide",
      forceCollide((node) => getRadius(node as GraphNode)),
    );
  }, []);

  // zoom and move so the whole graph fits in the free part of the screen
  function fit(cardNode: GraphNode | null) {
    const graph = graphRef.current;
    if (!graph) return;
    const box = graph.getGraphBbox();
    if (!box) return;
    // no animation the first time
    const time = fitted.current ? moveTime : 0;
    fitted.current = true;

    const phone = size.width < 640;
    // room for the bar and the sentence at the top
    const top = phone ? 230 : 130;
    let right = 0;
    let bottom = 0;
    if (cardNode && !phone) right = 340;
    if (cardNode && phone) bottom = 280;

    if (cardNode && phone) {
      // on a phone, zoom in on the clicked node
      graph.zoom(0.7, time);
      graph.centerAt(
        cardNode.x,
        (cardNode.y || 0) - (top - bottom) / 2 / 0.7,
        time,
      );
      return;
    }

    const boxWidth = box.x[1] - box.x[0];
    const boxHeight = box.y[1] - box.y[0];
    const air = phone ? 100 : 160;
    const zoom = Math.min(
      (size.width - right - air) / boxWidth,
      (size.height - top - bottom - air) / boxHeight,
      1.5,
    );
    graph.zoom(zoom, time);
    graph.centerAt(
      (box.x[0] + box.x[1]) / 2 + right / 2 / zoom,
      (box.y[0] + box.y[1]) / 2 - (top - bottom) / 2 / zoom,
      time,
    );
  }

  function restart(type: LinkType) {
    onLinkTypeChange(type);
    setData(buildGraph(movieA, movieB, type, size.width < 640));
    needFit.current = true;
    setSelected(null);
    setHovered(null);
    setGrown([]);
    setDone([]);
  }

  async function grow(node: GraphNode) {
    if (loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const more = await getMore(node, linkType, data.nodes, data.links);
      if (more.nodes.length === 0) {
        setDone([...done, node.id]);
      }
      setData({
        nodes: [...data.nodes, ...more.nodes],
        links: [...data.links, ...more.links],
      });
      needFit.current = true;
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }

  function clickNode(node: GraphNode) {
    setSelected(node);
    fit(node);
    if (!grown.includes(node.id)) {
      // the first click on a node also grows the graph from it
      setGrown([...grown, node.id]);
      grow(node);
    }
  }

  function closeCard() {
    setSelected(null);
    fit(null);
  }

  const focus = hovered || selected;

  const rows: CardRow[] = [];
  if (selected) {
    for (const link of data.links) {
      const source = getId(link.source);
      const target = getId(link.target);
      if (source !== selected.id && target !== selected.id) continue;
      const otherId = source === selected.id ? target : source;
      const other = data.nodes.find((node) => node.id === otherId);
      if (other) {
        rows.push({ name: other.name, label: link.label });
      }
    }
  }

  return (
    <div className="relative isolate h-screen w-screen overflow-hidden">
      {/* a faded grey still from each movie, one on each side */}
      {movieA.backdrop_path && (
        <motion.img
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-1/2 w-full object-cover grayscale contrast-125 mix-blend-multiply [mask-image:linear-gradient(to_bottom,black_50%,transparent)] sm:inset-y-0 sm:right-auto sm:h-full sm:w-1/2 sm:[mask-image:linear-gradient(to_right,black_45%,transparent)]"
          src={IMG + "w1280" + movieA.backdrop_path}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.07 }}
          transition={{ duration: 0.6 }}
        />
      )}
      {movieB.backdrop_path && (
        <motion.img
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 w-full object-cover grayscale contrast-125 mix-blend-multiply [mask-image:linear-gradient(to_top,black_50%,transparent)] sm:inset-y-0 sm:left-auto sm:h-full sm:w-1/2 sm:[mask-image:linear-gradient(to_left,black_45%,transparent)]"
          src={IMG + "w1280" + movieB.backdrop_path}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.07 }}
          transition={{ duration: 0.6 }}
        />
      )}

      {/* top bar, clicks go through it to the graph except on the buttons */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <button
            className="pointer-events-auto border border-ink bg-paper/80 px-4 py-2 text-xs font-semibold tracking-[0.14em] text-ink uppercase transition hover:bg-ink hover:text-paper active:scale-95"
            onClick={onBack}
          >
            Change movies
          </button>
          <div className="pointer-events-none order-last w-full text-center sm:order-none sm:w-auto">
            <div className="pointer-events-auto inline-block">
              <LinkTypePicker
                value={linkType}
                counts={counts}
                onChange={restart}
              />
            </div>
          </div>
          <button
            className={
              "pointer-events-auto border border-ink bg-paper/80 px-4 py-2 text-xs font-semibold tracking-[0.14em] text-ink uppercase transition hover:bg-ink hover:text-paper active:scale-95 " +
              (grown.length === 0 ? "invisible" : "")
            }
            onClick={() => restart(linkType)}
          >
            Reset graph
          </button>
        </div>

        {/* the key makes it fade in again when the link type changes */}
        <motion.h1
          key={linkType}
          className="mx-auto mt-4 max-w-2xl text-center font-serif text-xl font-normal tracking-tight text-balance sm:text-3xl"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {getSentence(movieA.title, movieB.title, linkType, counts[linkType])}
        </motion.h1>
        {grown.length === 0 && (
          <p className="mt-1 text-center text-sm text-grey sm:text-base">
            Click anything in the graph to see more of it.
          </p>
        )}
      </div>

      <ForceGraph2D
        ref={graphRef}
        graphData={data}
        width={size.width}
        height={size.height}
        onRenderFramePre={(_ctx, scale) =>
          animate(data.nodes, data.links, focus, scale, calm)
        }
        nodeCanvasObject={(node, ctx, scale) =>
          drawNode(node as GraphNode, ctx, scale)
        }
        onNodeClick={(node) => clickNode(node as GraphNode)}
        onBackgroundClick={closeCard}
        nodePointerAreaPaint={(node, color, ctx) =>
          drawHitArea(node as GraphNode, color, ctx)
        }
        linkCanvasObject={(link, ctx, scale) =>
          drawLink(link as GraphLink, ctx, scale)
        }
        linkCanvasObjectMode={() => "replace"}
        onNodeHover={(node) => setHovered(node as GraphNode | null)}
        // no default tooltip
        nodeLabel={() => ""}
        // keep drawing every frame
        autoPauseRedraw={false}
        // work out the whole layout right away
        warmupTicks={120}
        cooldownTicks={0}
        maxZoom={1.5}
        minZoom={0.3}
        onEngineStop={() => {
          if (needFit.current) {
            needFit.current = false;
            fit(selected);
          }
        }}
        // the node follows the mouse while you drag
        onNodeDrag={(node) => {
          node.drawX = node.x;
          node.drawY = node.y;
        }}
        // a dragged node stays where you drop it
        onNodeDragEnd={(node) => {
          node.fx = node.x;
          node.fy = node.y;
        }}
      />

      <AnimatePresence>
        {selected && (
          <NodeCard
            node={selected}
            rows={rows}
            loading={loading}
            failed={failed}
            canShowMore={!done.includes(selected.id)}
            onShowMore={() => grow(selected)}
            onClose={closeCard}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default GraphView;
