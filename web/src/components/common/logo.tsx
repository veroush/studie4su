import { Link } from "@tanstack/react-router";
import { Studi } from "./studi";

/** Studi and the wordmark, for dark surfaces. Leads home. */
export function Logo({ className = "" }: { className?: string }) {
	return (
		<Link
			to="/"
			className={`inline-flex items-center gap-1.5 whitespace-nowrap font-display text-2xl font-bold text-gold no-underline max-[359px]:text-xl sm:gap-2 ${className}`}
		>
			<Studi className="h-9 w-10 max-[359px]:h-7 max-[359px]:w-8 sm:h-11 sm:w-12" />
			<span>
				Studie<span className="text-white">4SU</span>
			</span>
		</Link>
	);
}
