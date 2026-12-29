import { getCluster } from "@/lib/clusters";
import { useLanguage } from "@/lib/i18n/language-context";

interface ClusterBadgeProps {
	cluster: string;
	surface?: "light" | "dark";
}

/** Study field label with its icon and color. */
export function ClusterBadge({
	cluster,
	surface = "light",
}: ClusterBadgeProps) {
	const { lang } = useLanguage();
	const info = getCluster(cluster, lang);
	const Icon = info.icon;
	return (
		<span
			className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${info[surface]}`}
		>
			<Icon size={13} aria-hidden="true" />
			{info.label}
		</span>
	);
}
