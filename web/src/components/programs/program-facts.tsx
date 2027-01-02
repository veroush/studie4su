import { Link } from "@tanstack/react-router";
import { Clock, MapPin, Wallet } from "lucide-react";
import { buttonClass } from "@/components/common/button";
import { SchoolImage } from "@/components/common/school-image";
import { useLanguage } from "@/lib/i18n/language-context";

interface ProgramFactsProps {
	duration: string | null;
	tuitionCost: string | null;
	school: {
		id: string;
		name: string;
		shortName: string | null;
		location: string | null;
		imageUrl?: string | null;
	} | null;
}

/** The numbers and the school, next to the text. */
export function ProgramFacts({
	duration,
	tuitionCost,
	school,
}: ProgramFactsProps) {
	const { t } = useLanguage();
	return (
		<aside className="surface-white overflow-hidden rounded-2xl border border-cream-line lg:sticky lg:top-[100px]">
			{school && (
				<SchoolImage
					src={school.imageUrl}
					name={school.shortName ?? school.name}
					className="hidden h-44 border-b border-cream-line lg:block"
				/>
			)}
			<div className="p-6 md:p-7">
				<h2 className="font-display text-card font-bold">
					{t("program.facts")}
				</h2>
				<dl className="mt-5 grid gap-5 sm:max-lg:grid-cols-3">
					<Fact icon={<Clock size={18} />} label={t("program.duration")}>
						{duration || t("program.unknown")}
					</Fact>
					<Fact icon={<Wallet size={18} />} label={t("program.tuition")}>
						{tuitionCost || t("program.unknown")}
						{tuitionCost && /\d/.test(tuitionCost) && (
							<span className="mt-1 block text-sm font-normal text-ink-muted">
								{t("program.tuitionNote")}
							</span>
						)}
					</Fact>
					{school && (
						<Fact icon={<MapPin size={18} />} label={t("program.school")}>
							{school.name}
							{school.location && (
								<span className="mt-1 block text-sm font-normal text-ink-muted">
									{school.location}
								</span>
							)}
						</Fact>
					)}
				</dl>
				{school && (
					<Link
						to="/schools/$schoolId"
						params={{ schoolId: school.id }}
						className={buttonClass({
							variant: "green",
							className: "mt-7 w-full",
						})}
					>
						{t("program.viewSchool")}
					</Link>
				)}
			</div>
		</aside>
	);
}

function Fact({
	icon,
	label,
	children,
}: {
	icon: React.ReactNode;
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex gap-3.5">
			<span aria-hidden="true" className="mt-0.5 text-green">
				{icon}
			</span>
			<div className="min-w-0">
				<dt className="text-sm text-ink-muted">{label}</dt>
				<dd className="font-semibold">{children}</dd>
			</div>
		</div>
	);
}
