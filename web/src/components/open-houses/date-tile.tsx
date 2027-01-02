import { useLanguage } from "@/lib/i18n/language-context";
import { translations } from "@/lib/i18n/translations";

interface DateTileProps {
	date: string;
	muted?: boolean;
	className?: string;
}

/** Small calendar page with the day and month. */
export function DateTile({
	date,
	muted = false,
	className = "",
}: DateTileProps) {
	const { lang } = useLanguage();
	const day = new Date(date);
	return (
		<div
			className={`flex h-[68px] w-16 flex-shrink-0 flex-col overflow-hidden rounded-xl border border-cream-line bg-white text-center ${className}`}
		>
			<div
				className={`py-0.5 text-xs font-semibold uppercase tracking-wider ${
					muted ? "bg-ink-muted text-white" : "bg-gold text-forest"
				}`}
			>
				{translations[lang].openHouses.monthsShort[day.getMonth()]}
			</div>
			<div className="flex flex-1 items-center justify-center font-display text-[1.75rem] font-bold lining-nums leading-none text-ink">
				{day.getDate()}
			</div>
		</div>
	);
}
