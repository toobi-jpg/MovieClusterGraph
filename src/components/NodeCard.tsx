import { motion } from "motion/react";
import { IMG } from "../api/tmdb";
import type { GraphNode } from "../types";

// one line in the card, like a movie and the character played in it
export type CardRow = {
  name: string;
  label: string;
};

type Props = {
  node: GraphNode;
  rows: CardRow[];
  loading: boolean;
  failed: boolean;
  canShowMore: boolean;
  onShowMore: () => void;
  onClose: () => void;
};

function tmdbUrl(node: GraphNode) {
  // our ids look like person-123 and tmdb urls look like /person/123
  let kind = node.id.split("-")[0];
  if (kind === "studio") {
    kind = "company";
  }
  return "https://www.themoviedb.org/" + kind + "/" + node.tmdbId;
}

function NodeCard({
  node,
  rows,
  loading,
  failed,
  canShowMore,
  onShowMore,
  onClose,
}: Props) {
  return (
    <motion.div
      className="absolute inset-x-3 bottom-3 z-10 border border-ink bg-paper p-5 sm:inset-x-auto sm:top-28 sm:right-6 sm:bottom-auto sm:w-80"
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", visualDuration: 0.3, bounce: 0.15 }}
    >
      <button
        className="absolute top-4 right-4 h-8 w-8 text-xl leading-none text-ink transition hover:text-red active:scale-90"
        aria-label="Close"
        onClick={onClose}
      >
        ×
      </button>

      <div className="flex items-center gap-3 pr-8">
        {node.image && node.kind === "movie" && (
          <img
            className="h-18 w-12 object-cover"
            src={IMG + "w185" + node.image}
            alt=""
          />
        )}
        {node.image && node.kind === "person" && (
          <img
            className="h-14 w-14 rounded-full object-cover object-top"
            src={IMG + "w185" + node.image}
            alt=""
          />
        )}
        <div>
          <p className="font-serif text-xl leading-tight">{node.name}</p>
          {node.shared && (
            <p className="text-xs font-semibold tracking-[0.12em] text-red uppercase">
              In both movies
            </p>
          )}
        </div>
      </div>

      <ul className="mt-4 max-h-28 overflow-auto sm:max-h-60">
        {rows.map((row) => (
          <li
            key={row.name + row.label}
            className="border-t border-ink/10 py-2"
          >
            <p className="font-medium">{row.name}</p>
            <p className="text-sm text-grey">{row.label}</p>
          </li>
        ))}
      </ul>

      {failed && (
        <p className="mt-3 text-sm text-red" role="alert">
          Could not load more. Check your connection and try again.
        </p>
      )}

      <div className="mt-3 flex items-center justify-between">
        {canShowMore ? (
          <button
            className="bg-ink px-4 py-2 text-xs font-semibold tracking-[0.14em] text-paper uppercase transition hover:bg-red active:scale-95 disabled:opacity-50"
            disabled={loading}
            onClick={onShowMore}
          >
            {loading ? "Loading" : "Show more"}
          </button>
        ) : (
          <p className="text-sm text-grey">Nothing more to show</p>
        )}
        <a
          className="text-xs font-semibold tracking-[0.14em] uppercase underline decoration-1 underline-offset-4 transition-colors hover:text-red"
          href={tmdbUrl(node)}
          target="_blank"
          rel="noreferrer"
        >
          Open on TMDB
        </a>
      </div>
    </motion.div>
  );
}

export default NodeCard;
