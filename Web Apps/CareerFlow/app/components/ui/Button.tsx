import { forwardRef } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
type ButtonSize = "sm" | "md";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-50 disabled:pointer-events-none",
  secondary:
    "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50 disabled:pointer-events-none",
  danger:
    "inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 text-white shadow-sm transition-colors hover:bg-red-700 disabled:opacity-50 disabled:pointer-events-none",
  ghost:
    "inline-flex items-center justify-center gap-2 rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 disabled:pointer-events-none",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-11 px-3 py-1.5 text-sm font-medium",
  md: "min-h-11 px-4 py-2 text-sm font-medium",
};

/** The same look for a link, so a button never has to sit inside one */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md") {
  return `${variantClasses[variant]} ${sizeClasses[size]}`;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className, type = "button", ...props }, ref) => {
    const classes = [buttonClasses(variant, size), className].filter(Boolean).join(" ");
    return <button ref={ref} type={type} className={classes} {...props} />;
  },
);

Button.displayName = "Button";