import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { IMG, searchMovies } from "../api/tmdb";
import type { Movie } from "../types";

type Props = {
  placeholder: string;
  // the movie in the other slot, dont show it again
  skipId?: number;
  onPick: (movie: Movie) => void;
};

function MovieSearch({ placeholder, skipId, onPick }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Movie[]>([]);
  const [message, setMessage] = useState("");

  function changeQuery(text: string) {
    setQuery(text);
    if (text.trim() === "") {
      setResults([]);
      setMessage("");
    }
  }

  useEffect(() => {
    if (query.trim() === "") return;
    // true when a newer search started
    let old = false;
    // wait a bit so we dont spam the api
    const timer = setTimeout(() => {
      searchMovies(query)
        .then((movies) => {
          if (old) return;
          const found = movies.filter((movie) => movie.id !== skipId);
          setResults(found);
          if (found.length === 0) {
            setMessage(
              "No movie found. Check the spelling or try another title.",
            );
          } else {
            setMessage("");
          }
        })
        .catch(() => {
          if (old) return;
          setResults([]);
          setMessage(
            "Could not reach TMDB. Check your connection and try again.",
          );
        });
    }, 300);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [query, skipId]);

  return (
    <div className="relative w-full">
      <input
        className="w-full border-b-2 border-ink bg-transparent px-1 py-3 font-serif text-2xl outline-none transition-colors placeholder:text-grey focus:border-red"
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus
        value={query}
        onChange={(e) => changeQuery(e.target.value)}
      />

      {message !== "" && (
        <p
          className="absolute z-10 mt-2 w-full border border-ink bg-paper px-4 py-3 text-center text-sm text-grey"
          role="status"
        >
          {message}
        </p>
      )}

      <AnimatePresence>
        {results.length > 0 && (
          <motion.ul
            className="absolute z-10 mt-2 w-full overflow-hidden border border-ink bg-paper"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {results.map((movie) => (
              <li key={movie.id}>
                <button
                  className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-ink/5 focus-visible:bg-ink/5 focus-visible:outline-none"
                  onClick={() => onPick(movie)}
                >
                  {movie.poster_path ? (
                    <img
                      className="h-14 w-10 object-cover"
                      src={IMG + "w92" + movie.poster_path}
                      alt=""
                    />
                  ) : (
                    <div className="h-14 w-10 bg-line" />
                  )}
                  <span>
                    <span className="block font-serif text-lg">
                      {movie.title}
                    </span>
                    <span className="block text-xs tracking-[0.12em] text-grey uppercase">
                      {movie.release_date ? movie.release_date.slice(0, 4) : ""}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default MovieSearch;
