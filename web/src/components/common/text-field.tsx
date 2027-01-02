import type { LucideIcon } from "lucide-react";
import { type InputHTMLAttributes, useId, useState } from "react";
import { PasswordVisibilityToggle } from "@/components/auth/password-visibility-toggle";

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
	label: string;
	icon?: LucideIcon;
	error?: string;
	variant?: "light" | "dark";
}

const INPUT = {
	light:
		"border-ink-muted/70 bg-white text-ink hover:border-ink-muted focus-visible:border-green",
	dark: "border-white/35 bg-white/[0.06] text-cream hover:border-white/55 focus-visible:border-gold",
};

/** Label, input and error message. Password fields get their own show/hide button. */
export function TextField({
	label,
	icon: Icon,
	error,
	variant = "light",
	type = "text",
	id,
	className = "",
	...rest
}: TextFieldProps) {
	const autoId = useId();
	const inputId = id ?? autoId;
	const [visible, setVisible] = useState(false);
	const isPassword = type === "password";
	const dark = variant === "dark";

	return (
		<div className={className}>
			<label
				htmlFor={inputId}
				className={`mb-1.5 block text-sm font-semibold ${dark ? "text-cream" : "text-ink"}`}
			>
				{label}
			</label>
			<div className="relative">
				{Icon && (
					<Icon
						size={18}
						aria-hidden="true"
						className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 ${dark ? "text-sage" : "text-ink-muted"}`}
					/>
				)}
				<input
					id={inputId}
					type={isPassword && visible ? "text" : type}
					aria-invalid={error ? true : undefined}
					aria-describedby={error ? `${inputId}-error` : undefined}
					className={`min-h-12 w-full rounded-lg border py-2.5 text-base transition-colors duration-150 focus-visible:outline-offset-0 ${INPUT[variant]} ${Icon ? "pl-11" : "pl-3.5"} ${isPassword ? "pr-12" : "pr-3.5"}`}
					{...rest}
				/>
				{isPassword && (
					<PasswordVisibilityToggle
						visible={visible}
						onToggle={() => setVisible(!visible)}
					/>
				)}
			</div>
			{error && (
				<p
					id={`${inputId}-error`}
					role="alert"
					className={`mt-1.5 text-sm font-medium ${dark ? "text-danger-soft" : "text-danger"}`}
				>
					{error}
				</p>
			)}
		</div>
	);
}
