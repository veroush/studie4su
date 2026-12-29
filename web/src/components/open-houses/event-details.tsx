import { Check, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/common/button";
import { formatEventDay, formatEventTime, isUpcoming } from "@/lib/event-date";
import { useLanguage } from "@/lib/i18n/language-context";
import type { OpenHouseEvent } from "./types";

/** Day, time and place. */
export function EventMeta({ event }: { event: OpenHouseEvent }) {
	const { lang, t } = useLanguage();
	return (
		<ul className="flex flex-col gap-1.5 text-ink-muted">
			<li className="flex items-start gap-2">
				<Clock
					size={16}
					className="mt-1 flex-shrink-0 text-green"
					aria-hidden="true"
				/>
				<span>
					<span className="inline-block first-letter:uppercase">
						{formatEventDay(event.date, lang)}
					</span>
					, {formatEventTime(event.date, lang)}
				</span>
			</li>
			<li className="flex items-start gap-2">
				<MapPin
					size={16}
					className="mt-1 flex-shrink-0 text-green"
					aria-hidden="true"
				/>
				{event.isOnline
					? t("openHouses.online")
					: event.location || t("schools.defaultLocation")}
			</li>
		</ul>
	);
}

export function PastLabel() {
	const { t } = useLanguage();
	return (
		<span className="inline-flex w-fit rounded-full bg-ink-muted px-3 py-1 text-xs font-semibold text-white">
			{t("openHouses.past")}
		</span>
	);
}

interface EventRegistrationProps {
	event: OpenHouseEvent;
	onToggle: () => void;
	pending?: boolean;
	className?: string;
}

/** Register button, or the confirmation with a quiet way out. */
export function EventRegistration({
	event,
	onToggle,
	pending = false,
	className = "",
}: EventRegistrationProps) {
	const { t } = useLanguage();
	if (!isUpcoming(event.date)) return null;

	if (event.registered) {
		return (
			<div
				className={`flex flex-wrap items-center justify-between gap-x-4 rounded-lg bg-green-tint py-0.5 pl-4 pr-1 ${className}`}
			>
				<span className="flex items-center gap-2 text-sm font-semibold text-green-deep">
					<Check size={18} aria-hidden="true" />
					{t("openHouses.registered")}
				</span>
				<Button
					variant="quiet"
					loading={pending}
					onClick={onToggle}
					className="px-3 font-medium"
				>
					{t("openHouses.unregister")}
				</Button>
			</div>
		);
	}

	return (
		<Button loading={pending} onClick={onToggle} className={className}>
			{t("openHouses.register")}
		</Button>
	);
}
