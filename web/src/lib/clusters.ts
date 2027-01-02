import {
	BookOpen,
	FlaskConical,
	GraduationCap,
	Handshake,
	Laptop,
	type LucideIcon,
	Scale,
	Stethoscope,
	TrendingUp,
} from "lucide-react";
import type { Language } from "@/lib/i18n/language-context";

export interface ClusterInfo {
	label: string;
	icon: LucideIcon;
	/** Strong color, for bars and dots. Same hues as the admin statistics. */
	accent: string;
	/** Badge classes on light and on dark surfaces. */
	light: string;
	dark: string;
}

interface ClusterEntry extends Omit<ClusterInfo, "label"> {
	label: Record<Language, string>;
}

// The one place that decides what a study field is called and which color it has.
const CLUSTERS: Record<string, ClusterEntry> = {
	TECH: {
		label: { nl: "Technologie", en: "Technology" },
		icon: Laptop,
		accent: "#3b82f6",
		light: "bg-[#dbeafe] text-[#1d4ed8]",
		dark: "bg-[#3b82f6]/20 text-[#93c5fd]",
	},
	MED: {
		label: { nl: "Gezondheidszorg", en: "Healthcare" },
		icon: Stethoscope,
		accent: "#ec4899",
		light: "bg-[#fce7f3] text-[#be185d]",
		dark: "bg-[#ec4899]/20 text-[#f9a8d4]",
	},
	BUS: {
		label: { nl: "Economie & Business", en: "Economics & Business" },
		icon: TrendingUp,
		accent: "#f59e0b",
		light: "bg-[#fef3c7] text-[#92400e]",
		dark: "bg-[#f59e0b]/20 text-[#fcd34d]",
	},
	SOC: {
		label: { nl: "Sociale Wetenschappen", en: "Social Sciences" },
		icon: Handshake,
		accent: "#8b5cf6",
		light: "bg-[#ede9fe] text-[#6d28d9]",
		dark: "bg-[#8b5cf6]/20 text-[#c4b5fd]",
	},
	EDU: {
		label: { nl: "Onderwijs", en: "Education" },
		icon: BookOpen,
		accent: "#22c55e",
		light: "bg-[#dcfce7] text-[#166534]",
		dark: "bg-[#22c55e]/20 text-[#86efac]",
	},
	SCI: {
		label: { nl: "Wetenschap", en: "Science" },
		icon: FlaskConical,
		accent: "#06b6d4",
		light: "bg-[#cffafe] text-[#155e75]",
		dark: "bg-[#06b6d4]/20 text-[#67e8f9]",
	},
	LAW: {
		label: { nl: "Rechten", en: "Law" },
		icon: Scale,
		accent: "#ef4444",
		light: "bg-[#fee2e2] text-[#b91c1c]",
		dark: "bg-[#ef4444]/20 text-[#fca5a5]",
	},
};

export function getCluster(code: string, lang: Language): ClusterInfo {
	const entry = CLUSTERS[code];
	if (entry) return { ...entry, label: entry.label[lang] };
	return {
		label: code,
		icon: GraduationCap,
		accent: "#8aab96",
		light: "bg-green-tint text-green-deep",
		dark: "bg-white/10 text-white/85",
	};
}
