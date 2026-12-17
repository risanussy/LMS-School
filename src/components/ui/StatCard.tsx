import type { StatItem } from "@/lib/types";
import { Icon } from "./Icon";

const tones = {
  sea: "from-sea/15 to-sea/5 text-sea",
  accent: "from-accent/20 to-accent/5 text-accent-deep",
  success: "from-success/15 to-success/5 text-success",
  ink: "from-ink/10 to-ink/5 text-ink",
};

function getValueSizeClass(val: string): string {
  const len = val.trim().length;
  if (len >= 19) return "text-base sm:text-lg 2xl:text-base";
  if (len >= 15) return "text-lg sm:text-xl 2xl:text-[17px]";
  if (len >= 11) return "text-xl sm:text-2xl 2xl:text-xl";
  if (len >= 8) return "text-2xl";
  return "text-3xl";
}

export function StatCard({ label, value, hint, icon, tone = "sea" }: StatItem) {
  const textValue = String(value ?? "");
  const valueSize = getValueSizeClass(textValue);

  return (
    <div className="soft-panel h-full min-w-0 overflow-hidden rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">{label}</p>
          <p
            title={textValue}
            className={`mt-2 break-words font-display font-semibold leading-tight tracking-tight text-ink tabular-nums ${valueSize}`}
          >
            {textValue}
          </p>
          {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
        </div>
        <div className={`shrink-0 rounded-2xl bg-gradient-to-br p-3 ${tones[tone]}`}>
          <Icon icon={icon} width={24} height={24} />
        </div>
      </div>
    </div>
  );
}
