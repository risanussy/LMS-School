import Link from "next/link";

type Props = {
  href?: string;
  subtitle?: string;
  onDarkSurface?: boolean;
  className?: string;
};

export function BrandLogo({
  href,
  subtitle,
  onDarkSurface = false,
  className = "",
}: Props) {
  const content = (
    <>
      <span
        className={`lms-brand-logo flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] p-[2px] ${
          onDarkSurface ? "bg-white shadow-sm" : ""
        }`}
      >
        <img
          src="/ion%20edu.png"
          alt="ION EDU"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="min-w-0 leading-tight">
        <span
          className={`block font-display text-xl font-bold tracking-tight ${
            onDarkSurface ? "text-white" : "lms-brand-title text-[#0F2942]"
          }`}
        >
          ION EDU
        </span>
        {subtitle ? (
          <span
            className={`block text-xs ${
              onDarkSurface
                ? "text-white/75"
                : "lms-brand-subtitle text-[#5A7188]"
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </>
  );

  const wrapperClass = `inline-flex items-center gap-3 ${className}`.trim();

  if (href) {
    return (
      <Link href={href} className={wrapperClass}>
        {content}
      </Link>
    );
  }
  return <div className={wrapperClass}>{content}</div>;
}
