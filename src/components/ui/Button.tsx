import Link from "next/link";

type Variant = "primary" | "secondary" | "ghost" | "accent" | "danger";

type Props = {
  children: React.ReactNode;
  href?: string;
  type?: "button" | "submit";
  variant?: Variant;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
};

const variants: Record<Variant, string> = {
  primary: "bg-[#126AC8] text-white hover:bg-[#0E55A1] shadow-xs",
  secondary: "bg-foam text-ink hover:bg-sand",
  ghost: "bg-transparent text-ink hover:bg-foam",
  accent: "bg-accent text-white hover:bg-accent-deep shadow-xs",
  danger: "bg-danger/10 text-danger hover:bg-danger/20",
};

export function Button({
  children,
  href,
  type = "button",
  variant = "primary",
  className = "",
  onClick,
  disabled = false,
}: Props) {
  const hasLightBg = /\bbg-(?:white|surface|foam)(?![/\w-])/.test(className);
  const baseVariant = hasLightBg
    ? variants[variant].replace(/\btext-white\b/g, "text-[#126AC8]")
    : variants[variant];
  const classes = `inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${baseVariant} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {children}
    </button>
  );
}
