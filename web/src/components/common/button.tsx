import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant =
	| "gold" // primary action on dark surfaces
	| "green" // primary action on light surfaces
	| "forest" // primary action on the gold band
	| "outline" // secondary on light
	| "outline-dark" // secondary on dark
	| "quiet" // tertiary on light
	| "danger";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
	"inline-flex items-center justify-center gap-2 font-semibold text-center no-underline cursor-pointer select-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0";

const VARIANTS: Record<ButtonVariant, string> = {
	gold: "bg-gold text-forest enabled:hover:bg-gold-light [a&]:hover:bg-gold-light",
	green:
		"bg-green text-white enabled:hover:bg-green-deep [a&]:hover:bg-green-deep",
	forest:
		"bg-forest text-cream enabled:hover:bg-forest-raised [a&]:hover:bg-forest-raised",
	outline:
		"border border-green/40 bg-white text-green-deep enabled:hover:border-green enabled:hover:bg-green-tint [a&]:hover:border-green [a&]:hover:bg-green-tint",
	"outline-dark":
		"border border-white/25 text-cream enabled:hover:border-white/55 enabled:hover:bg-white/[0.06] [a&]:hover:border-white/55 [a&]:hover:bg-white/[0.06]",
	quiet:
		"text-green-deep underline-offset-4 enabled:hover:underline [a&]:hover:underline",
	danger: "bg-danger text-white enabled:hover:bg-[#93190f]",
};

const SIZES: Record<ButtonSize, string> = {
	sm: "min-h-9 rounded-lg px-3.5 py-1.5 text-sm pointer-coarse:min-h-11",
	md: "min-h-11 rounded-lg px-5 py-2.5 text-sm",
	lg: "min-h-12 rounded-lg px-7 py-3 text-base",
};

interface ButtonStyle {
	variant?: ButtonVariant;
	size?: ButtonSize;
	className?: string;
}

/** The look of a button. Use it on a <Link> or <a>; use <Button> for actions. */
export function buttonClass({
	variant = "green",
	size = "md",
	className = "",
}: ButtonStyle = {}) {
	return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
	ButtonStyle & { loading?: boolean };

export function Button({
	variant,
	size,
	className,
	loading = false,
	disabled,
	children,
	type = "button",
	...rest
}: ButtonProps) {
	return (
		<button
			type={type}
			disabled={disabled || loading}
			aria-busy={loading || undefined}
			className={buttonClass({ variant, size, className })}
			{...rest}
		>
			{loading && (
				<Loader2 size={16} className="animate-spin" aria-hidden="true" />
			)}
			{children}
		</button>
	);
}
