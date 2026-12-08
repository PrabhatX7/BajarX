import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline";
  icon?: ReactNode;
};

export default function Button({
  variant = "primary",
  icon,
  className = "",
  children,
  ...props
}: Props) {
  const styles =
    variant === "primary"
      ? "bg-ink text-gold shadow-glow hover:bg-neutral-800"
      : "border-2 border-gold bg-white text-ink hover:bg-amber-50";

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${styles} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}