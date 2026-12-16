"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "accent";
type ButtonSize = "sm" | "md" | "lg";

type BaseProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children?: ReactNode;
};

export type ButtonProps = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof BaseProps> &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof BaseProps> & {
    href?: string;
  };

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#126AC8] text-white border border-[#126AC8] shadow-xs hover:bg-[#0E56A3] hover:border-[#0E56A3] hover:text-white active:bg-[#0B4685] active:text-white focus:text-white focus-visible:text-white",
  accent:
    "bg-[#126AC8] text-white border border-[#126AC8] shadow-xs hover:bg-[#0E56A3] hover:border-[#0E56A3] hover:text-white active:bg-[#0B4685] active:text-white focus:text-white focus-visible:text-white",
  secondary:
    "bg-[#EAF3FD] text-[#126AC8] border border-[#126AC8]/20 hover:bg-[#126AC8] hover:text-white hover:border-[#126AC8] active:bg-[#0B4685] active:text-white focus-visible:text-white",
  ghost:
    "bg-transparent text-[#126AC8] border border-transparent hover:bg-[#126AC8] hover:text-white active:bg-[#0B4685] active:text-white focus-visible:text-white",
  danger:
    "bg-danger/10 text-danger border border-danger/20 hover:bg-danger hover:text-white active:bg-danger active:text-white focus-visible:text-white",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  href,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const classes = `inline-flex cursor-pointer items-center justify-center rounded-xl font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#126AC8] disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={classes} {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      {...(props as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  );
}
