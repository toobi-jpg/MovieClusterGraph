import { motion } from "motion/react";
import type { LinkType } from "../types";
import { LINK_TYPES } from "../utils/things";

type Props = {
  value: LinkType;
  counts: Record<LinkType, number>;
  onChange: (type: LinkType) => void;
};

function LinkTypePicker({ value, counts, onChange }: Props) {
  return (
    <div className="inline-grid grid-cols-2 border border-ink sm:inline-flex">
      {LINK_TYPES.map((item) => (
        <button
          key={item.type}
          className={
            "relative px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase transition-colors " +
            (value === item.type ? "text-paper" : "text-grey hover:text-ink")
          }
          aria-pressed={value === item.type}
          onClick={() => onChange(item.type)}
        >
          {/* the dark box, it slides over to the picked one */}
          {value === item.type && (
            <motion.span
              layoutId="link-pill"
              className="absolute inset-0 bg-ink"
              transition={{ type: "spring", visualDuration: 0.3, bounce: 0.15 }}
            />
          )}
          <span className="relative">
            {item.name}
            <span
              className={
                "ml-2 " +
                (value === item.type
                  ? "text-paper"
                  : counts[item.type] > 0
                    ? "text-red"
                    : "text-grey")
              }
            >
              {counts[item.type]}
            </span>
            <span className="sr-only"> shared</span>
          </span>
        </button>
      ))}
    </div>
  );
}

export default LinkTypePicker;
