import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useState } from "react";
import MovieSearch from "./components/MovieSearch";
import MovieSlot from "./components/MovieSlot";
import { IMG, getMovieDetails } from "./api/tmdb";
import GraphView from "./components/GraphView";
import LinkTypePicker from "./components/LinkTypePicker";
import type { LinkType, Movie, MovieDetails } from "./types";
import { countShared } from "./utils/things";

function App() {
  const [movieA, setMovieA] = useState<MovieDetails | null>(null);
  const [movieB, setMovieB] = useState<MovieDetails | null>(null);
  const [linkType, setLinkType] = useState<LinkType>("actors");
  const [started, setStarted] = useState(false);

  const [picking, setPicking] = useState(false);
  const [pickFailed, setPickFailed] = useState(false);

  // the full movie and puts it in the first empty slot
  async function pickMovie(movie: Movie) {
    setPicking(true);
    setPickFailed(false);
    try {
      const details = await getMovieDetails(movie.id);
      if (!movieA) {
        setMovieA(details);
      } else {
        setMovieB(details);
      }
    } catch {
      setPickFailed(true);
    }
    setPicking(false);
  }

  const picked = movieA || movieB;
  const both = movieA && movieB;

  const counts = { actors: 0, crew: 0, tags: 0, studios: 0 };
  if (movieA && movieB) {
    counts.actors = countShared(movieA, movieB, "actors");
    counts.crew = countShared(movieA, movieB, "crew");
    counts.tags = countShared(movieA, movieB, "tags");
    counts.studios = countShared(movieA, movieB, "studios");
  }

  return (
    // less animation if the system asks for it
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false}>
        {started && movieA && movieB ? (
          <motion.div
            key="graph"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <GraphView
              movieA={movieA}
              movieB={movieB}
              linkType={linkType}
              counts={counts}
              onLinkTypeChange={setLinkType}
              onBack={() => setStarted(false)}
            />
          </motion.div>
        ) : (
          // start screen, the search in the middle and a movie on each side
          <motion.div
            key="picker"
            className="relative flex min-h-screen w-screen flex-col items-center justify-center gap-8 px-6 py-16 sm:grid sm:h-screen sm:grid-cols-3 sm:grid-rows-1 sm:place-items-center sm:gap-0 sm:overflow-hidden sm:py-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <AnimatePresence>
              {movieA?.backdrop_path && (
                <motion.img
                  key={movieA.backdrop_path}
                  className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-1/2 w-full object-cover grayscale contrast-125 mix-blend-multiply [mask-image:linear-gradient(to_bottom,black_50%,transparent)] sm:inset-y-0 sm:right-auto sm:h-full sm:w-1/2 sm:[mask-image:linear-gradient(to_right,black_45%,transparent)]"
                  src={IMG + "w1280" + movieA.backdrop_path}
                  alt=""
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.12 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                />
              )}
            </AnimatePresence>
            <AnimatePresence>
              {movieB?.backdrop_path && (
                <motion.img
                  key={movieB.backdrop_path}
                  className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 w-full object-cover grayscale contrast-125 mix-blend-multiply [mask-image:linear-gradient(to_top,black_50%,transparent)] sm:inset-y-0 sm:left-auto sm:h-full sm:w-1/2 sm:[mask-image:linear-gradient(to_left,black_45%,transparent)]"
                  src={IMG + "w1280" + movieB.backdrop_path}
                  alt=""
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.12 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                />
              )}
            </AnimatePresence>

            {/* the first movie, on the left or, on top on phones */}
            <div className="flex items-center justify-center">
              <AnimatePresence>
                {(movieA || (picking && !movieA)) && (
                  <motion.div
                    key="a"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                  >
                    <MovieSlot
                      label="Loading"
                      movie={movieA}
                      active={false}
                      onClear={() => setMovieA(null)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="w-full max-w-md">
              <AnimatePresence mode="wait">
                {!both ? (
                  <motion.div
                    key="search"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.25 }}
                  >
                    <MovieSearch
                      key={movieA ? "b" : "a"}
                      placeholder={
                        movieA ? "Now the second movie" : "Search for a movie"
                      }
                      skipId={picked ? picked.id : undefined}
                      onPick={pickMovie}
                    />
                    {pickFailed && (
                      <p
                        className="absolute mt-4 w-full text-center text-sm text-red"
                        role="alert"
                      >
                        Could not load that movie. Check your connection and
                        pick it again.
                      </p>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="compare"
                    className="text-center"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    // starts a bit after the search fades out
                    transition={{
                      type: "spring",
                      visualDuration: 0.4,
                      bounce: 0.1,
                      delay: 0.15,
                    }}
                  >
                    <p className="mb-3 font-serif text-lg text-grey">
                      Choose what to compare. The numbers show how much the two
                      movies share.
                    </p>
                    <LinkTypePicker
                      value={linkType}
                      counts={counts}
                      onChange={setLinkType}
                    />
                    <button
                      className="mx-auto mt-6 block bg-ink px-6 py-3 text-xs font-semibold tracking-[0.14em] text-paper uppercase transition hover:bg-red active:scale-95"
                      // focus the button right away
                      autoFocus
                      onClick={() => setStarted(true)}
                    >
                      Show connections
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* the second movie, on the right (or at the bottom on phones) */}
            <div className="flex items-center justify-center">
              <AnimatePresence>
                {(movieB || (picking && movieA && !movieB)) && (
                  <motion.div
                    key="b"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                  >
                    <MovieSlot
                      label="Loading"
                      movie={movieB}
                      active={false}
                      onClear={() => setMovieB(null)}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* tmdb notice, if i ever put it on a live page */}
            <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs text-grey">
              This product uses the TMDB API but is not endorsed or certified by
              TMDB.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
