import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, MapPin } from "lucide-react";
import { formatEventTime, isUpcoming } from "@/lib/event-date";
import { useLanguage } from "@/lib/i18n/language-context";
import { DateTile } from "./date-tile";

interface EventLinkCardProps {
	event: {
		id: string;
		date: string;
		location?: string | null;
		isOnline: boolean;
	};
	title: string;
	surface?: "light" | "dark";
	/** Sits above the card's link, e.g. a heart. */
	action?: React.ReactNode;
}

/** Compact open day: the whole card leads to that event on the Open Days page. */
export function EventLinkCard({
	event,
	title,
	surface = "light",
	action,
}: EventLinkCardProps) {
	const { lang, t } = useLanguage();
	const dark = surface === "dark";
	const past = !isUpcoming(event.date);
	return (
		<article
			className={`group relative flex items-center gap-5 rounded-2xl border p-5 transition-[border-color,box-shadow,translate] duration-250 hover:-translate-y-0.5 hover:shadow-lift ${
				dark
					? "border-white/10 bg-forest-raised hover:border-gold/50"
					: "border-cream-line bg-white hover:border-green/40"
			}`}
		>
			<DateTile date={event.date} muted={past} />
			<div className="min-w-0 flex-1">
				<h3
					className={`font-display text-card font-bold ${dark ? "text-cream" : "text-ink"}`}
				>
					<Link
						to="/open-houses"
						hash={event.id}
						className="after:absolute after:inset-0 after:rounded-2xl"
					>
						{title}
					</Link>
				</h3>
				<p
					className={`mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm ${dark ? "text-sage" : "text-ink-muted"}`}
				>
					<span className="flex items-center gap-1.5">
						<Clock size={14} aria-hidden="true" />
						{past ? t("openHouses.past") : formatEventTime(event.date, lang)}
					</span>
					<span className="flex items-center gap-1.5">
						<MapPin size={14} aria-hidden="true" className="flex-shrink-0" />
						{event.isOnline
							? t("openHouses.online")
							: event.location || t("schools.defaultLocation")}
					</span>
				</p>
			</div>
			{action ? (
				<div className="relative z-10">{action}</div>
			) : (
				<ArrowRight
					size={20}
					aria-hidden="true"
					className={`flex-shrink-0 transition-transform duration-250 group-hover:translate-x-1 ${dark ? "text-gold" : "text-green"}`}
				/>
			)}
		</article>
	);
}
