import { Link } from "@tanstack/react-router";
import { Clock, School } from "lucide-react";
import { ClusterBadge } from "@/components/common/cluster-badge";
import { FavoriteButton } from "@/components/common/favorite-button";
import { getCluster } from "@/lib/clusters";
import { useLanguage } from "@/lib/i18n/language-context";

interface FavProgramCardProps {
	program: {
		id: string;
		name: string;
		cluster?: string | null;
		duration?: string | null;
		school?: { name: string } | null;
	};
}

export function FavProgramCard({ program }: FavProgramCardProps) {
	const { lang } = useLanguage();
	return (
		<article className="group relative flex flex-col overflow-hidden rounded-2xl border border-cream-line bg-white transition-[border-color,box-shadow,translate] duration-250 hover:-translate-y-1 hover:border-green/40 hover:shadow-lift">
			<div
				className="h-1.5"
				style={{ background: getCluster(program.cluster ?? "", lang).accent }}
			/>
			<div className="flex flex-1 flex-col p-6">
				<div className="flex min-h-11 items-center justify-between gap-3">
					{program.cluster ? (
						<ClusterBadge cluster={program.cluster} />
					) : (
						<span />
					)}
					<FavoriteButton
						type="program"
						itemId={program.id}
						variant="inline"
						className="relative z-10 -mr-1.5"
					/>
				</div>
				<h3 className="mt-3 font-display text-card font-bold">
					<Link
						to="/programs/$programId"
						params={{ programId: program.id }}
						className="after:absolute after:inset-0 after:rounded-2xl"
					>
						{program.name}
					</Link>
				</h3>
				<ul className="mt-auto flex flex-col gap-2 pt-4 text-sm text-ink-muted">
					{program.school && (
						<li className="flex items-start gap-2">
							<School
								size={16}
								className="mt-0.5 flex-shrink-0 text-green"
								aria-hidden="true"
							/>
							{program.school.name}
						</li>
					)}
					{program.duration && (
						<li className="flex items-start gap-2">
							<Clock
								size={16}
								className="mt-0.5 flex-shrink-0 text-green"
								aria-hidden="true"
							/>
							{program.duration}
						</li>
					)}
				</ul>
			</div>
		</article>
	);
}
