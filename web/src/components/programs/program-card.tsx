import { Link } from "@tanstack/react-router";
import { Clock, GitCompareArrows, Wallet } from "lucide-react";
import { Button } from "@/components/common/button";
import { ClusterBadge } from "@/components/common/cluster-badge";
import { getCluster } from "@/lib/clusters";
import { useLanguage } from "@/lib/i18n/language-context";

export interface ProgramSummary {
	id: string;
	name: string;
	description: string | null;
	descriptionEn: string | null;
	cluster: string;
	duration: string | null;
	tuitionCost: string | null;
}

interface ProgramCardProps {
	program: ProgramSummary;
	onCompare: (programId: string) => void;
	/** While picking a program to compare, the whole card is the choice. */
	selectMode?: boolean;
}

export function ProgramCard({
	program,
	onCompare,
	selectMode = false,
}: ProgramCardProps) {
	const { t, lang } = useLanguage();
	const description =
		lang === "en"
			? program.descriptionEn || program.description
			: program.description;
	const paid =
		program.tuitionCost &&
		program.tuitionCost !== "0" &&
		program.tuitionCost.toLowerCase() !== "free";
	const cover = "after:absolute after:inset-0 after:rounded-2xl text-left";

	return (
		<article
			className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-forest-raised transition-[border-color,box-shadow,translate] duration-250 hover:-translate-y-1 hover:shadow-overlay ${
				selectMode ? "border-gold/50" : "border-white/10"
			} hover:border-gold`}
		>
			<div
				className="h-1.5"
				style={{ background: getCluster(program.cluster, lang).accent }}
			/>
			<div className="flex flex-1 flex-col p-6">
				<ClusterBadge cluster={program.cluster} surface="dark" />
				<h3 className="mt-3.5 font-display text-card font-bold text-cream">
					{selectMode ? (
						<button
							type="button"
							onClick={() => onCompare(program.id)}
							className={cover}
						>
							{program.name}
						</button>
					) : (
						<Link
							to="/programs/$programId"
							params={{ programId: program.id }}
							className={cover}
						>
							{program.name}
						</Link>
					)}
				</h3>
				{description && (
					<p className="mt-2.5 line-clamp-3 text-wrap text-sm leading-relaxed text-[#b9cdc0]">
						{description}
					</p>
				)}
				<ul className="mt-auto flex flex-col gap-2 pt-5 text-sm text-cream">
					{program.duration && (
						<li className="flex items-start gap-2.5">
							<Clock
								size={16}
								className="mt-0.5 flex-shrink-0 text-gold"
								aria-hidden="true"
							/>
							{program.duration}
						</li>
					)}
					<li className="flex items-start gap-2.5">
						<Wallet
							size={16}
							className="mt-0.5 flex-shrink-0 text-gold"
							aria-hidden="true"
						/>
						<span className="line-clamp-2 text-wrap">
							{paid ? program.tuitionCost : t("schoolDetail.freeGovFunded")}
						</span>
					</li>
				</ul>
				{!selectMode && (
					<Button
						variant="outline-dark"
						size="sm"
						onClick={() => onCompare(program.id)}
						aria-label={`${t("schoolDetail.compareCard")}: ${program.name}`}
						className="relative z-10 mt-5 w-fit hover:border-gold! hover:text-gold"
					>
						<GitCompareArrows size={16} aria-hidden="true" />
						{t("schoolDetail.compareCard")}
					</Button>
				)}
			</div>
		</article>
	);
}
