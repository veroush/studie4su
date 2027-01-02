interface SegmentedOption<T extends string> {
	value: T;
	label: string;
	icon?: React.ReactNode;
	count?: number;
}

interface SegmentedControlProps<T extends string> {
	value: T;
	options: SegmentedOption<T>[];
	onChange: (value: T) => void;
	ariaLabel: string;
	className?: string;
}

// aria-pressed also tells Studi which option is chosen (see chat-widget.tsx).
export function SegmentedControl<T extends string>({
	value,
	options,
	onChange,
	ariaLabel,
	className = "",
}: SegmentedControlProps<T>) {
	return (
		<fieldset
			aria-label={ariaLabel}
			className={`m-0 flex min-w-0 max-w-full gap-1 overflow-x-auto rounded-xl border-0 bg-green-tint p-1 [scrollbar-width:none] ${className}`}
		>
			{options.map((option) => {
				const active = option.value === value;
				return (
					<button
						key={option.value}
						type="button"
						aria-pressed={active}
						onClick={() => onChange(option.value)}
						className={`flex min-h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-sm font-semibold sm:px-3.5 transition-colors duration-150 pointer-coarse:min-h-11 ${
							active
								? "bg-green text-white"
								: "text-green-deep hover:bg-white/70"
						}`}
					>
						{option.icon}
						{option.label}
						{option.count !== undefined && (
							<span
								className={`rounded-full px-1.5 text-xs tabular-nums leading-5 max-sm:hidden ${
									active ? "bg-forest/40" : "bg-green/15"
								}`}
							>
								{option.count}
							</span>
						)}
					</button>
				);
			})}
		</fieldset>
	);
}
