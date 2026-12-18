import { motion } from "motion/react";
import { IMG } from "../api/tmdb";
import type { Movie } from "../types";

type Props = {
  label: string;
  movie: Movie | null;
  active: boolean;
  onClear: () => void;
};

function MovieSlot({ label, movie, active, onClear }: Props) {
  if (!movie) {
    return (
      <div className="w-36 sm:w-44">
        <div
          className={
            "flex aspect-2/3 items-center justify-center border border-dashed text-grey transition-colors " +
            (active ? "border-red" : "border-ink/40")
          }
        >
          {label}
        </div>
      </div>
    );
  }

  return (
    <div className="w-36 sm:w-44">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", visualDuration: 0.4, bounce: 0.25 }}
      >
        {movie.poster_path ? (
          <div className="relative">
            <img
              className="relative aspect-2/3 w-full object-cover outline outline-offset-4 outline-ink"
              src={IMG + "w342" + movie.poster_path}
              alt=""
            />
          </div>
        ) : (
          <div className="flex aspect-2/3 items-center justify-center bg-line p-4 text-center">
            {movie.title}
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <p className="mt-3 text-center font-serif text-xl">{movie.title}</p>
        <p className="text-center text-xs tracking-[0.12em] text-grey uppercase">
          {movie.release_date ? movie.release_date.slice(0, 4) : ""}
        </p>
        <button
          className="mx-auto mt-1 block text-xs font-semibold tracking-[0.14em] uppercase underline decoration-1 underline-offset-4 transition-colors hover:text-red"
          onClick={onClear}
        >
          Change
        </button>
      </motion.div>
    </div>
  );
}

export default MovieSlot;
