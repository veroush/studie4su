import { GitCompareArrows } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/common/button";
import {
	ProgramCard,
	type ProgramSummary,
} from "@/components/programs/program-card";
import { useProgramCompare } from "@/hooks/use-program-compare";
import { getCluster } from "@/lib/clusters";
import { useLanguage } from "@/lib/i18n/language-context";

const FIRST_COUNT = 9;

interface ProgramsSectionProps {
	programs: ProgramSummary[];
	selectMode?: boolean;
	onCancelSelect?: () => void;
}

/** All programs of a school, with a filter per field of study. */
export function ProgramsSection({
	programs,
	selectMode = false,
	onCancelSelect,
}: ProgramsSectionProps) {
	const { t, lang } = useLanguage();
	const { addProgram } = useProgramCompare();
	const [field, setField] = useState("");
	const [showAll, setShowAll] = useState(false);

	const fields = useMemo(() => {
		const counts = new Map<string, number>();
		for (const p of programs)
			counts.set(p.cluster, (counts.get(p.cluster) ?? 0) + 1);
		return [...counts].sort((a, b) => b[1] - a[1]);
	}, [programs]);

	const filtered = field
		? programs.filter((p) => p.cluster === field)
		: programs;
	const visible = showAll ? filtered : filtered.slice(0, FIRST_COUNT);

	return (
		<section
			id="programs-section"
			className="surface-dark section-y scroll-mt-[68px]"
		>
			{selectMode && (
				<div className="sticky top-[69px] z-50 -mt-16 mb-10 bg-gold text-forest md:-mt-24 md:mb-14">
					<div className="container-page flex flex-wrap items-center justify-between gap-3 py-3 font-semibold">
						<output className="flex items-center gap-2.5">
							<GitCompareArrows size={18} aria-hidden="true" />
							{t("schoolDetail.clickToCompare")}
						</output>
						<Button variant="forest" size="sm" onClick={onCancelSelect}>
							{t("schoolDetail.cancel")}
						</Button>
					</div>
				</div>
			)}

			<div className="container-page">
				<h2 className="font-display text-section font-bold text-cream">
					{t("schoolDetail.offeredPrograms")}
				</h2>

				{programs.length === 0 && (
					<p className="mt-3 text-sage">{t("schoolDetail.noPrograms")}</p>
				)}

				{fields.length > 1 && (
					<fieldset
						aria-label={t("schoolDetail.fieldFilter")}
						className="m-0 mt-6 flex flex-wrap gap-2 border-0 p-0"
					>
						{[["", programs.length] as const, ...fields].map(
							([code, count]) => {
								const active = field === code;
								return (
									<button
										key={code || "all"}
										type="button"
										aria-pressed={active}
										onClick={() => {
											setField(code);
											setShowAll(false);
										}}
										className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-150 pointer-coarse:min-h-11 ${
											active
												? "border-gold bg-gold text-forest"
												: "border-white/20 text-cream hover:border-gold hover:text-gold"
										}`}
									>
										{code && (
											<span
												aria-hidden="true"
												className="h-2.5 w-2.5 rounded-full ring-1 ring-black/20"
												style={{ background: getCluster(code, lang).accent }}
											/>
										)}
										{code
											? getCluster(code, lang).label
											: t("schoolDetail.allFields")}
										<span className={active ? "" : "text-sage"}>{count}</span>
									</button>
								);
							},
						)}
					</fieldset>
				)}

				{visible.length > 0 && (
					<div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
						{visible.map((program) => (
							<ProgramCard
								key={program.id}
								program={program}
								onCompare={addProgram}
								selectMode={selectMode}
							/>
						))}
					</div>
				)}

				{filtered.length > FIRST_COUNT && (
					<div className="mt-10 text-center">
						<Button
							variant="outline-dark"
							size="lg"
							onClick={() => setShowAll((all) => !all)}
						>
							{showAll
								? t("schoolDetail.showLess")
								: t("schoolDetail.showAll", { count: filtered.length })}
						</Button>
					</div>
				)}
			</div>
		</section>
	);
}
