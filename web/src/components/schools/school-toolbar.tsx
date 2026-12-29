import { MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/common/button";
import { SegmentedControl } from "@/components/common/segmented-control";
import { useLanguage } from "@/lib/i18n/language-context";

export interface SchoolFiltersValue {
	search: string;
	type: string;
	place: string;
}

export const NO_FILTERS: SchoolFiltersValue = {
	search: "",
	type: "",
	place: "",
};

interface SchoolToolbarProps {
	value: SchoolFiltersValue;
	onChange: (value: SchoolFiltersValue) => void;
	types: { value: string; label: string }[];
	places: string[];
}

const FIELD =
	"h-12 w-full rounded-lg border border-cream-line bg-white text-base text-ink transition-colors duration-150 hover:border-green/40";

/** Search and filters in one bar that overlaps the title band. */
export function SchoolToolbar({
	value,
	onChange,
	types,
	places,
}: SchoolToolbarProps) {
	const { t } = useLanguage();
	const active = value.search !== "" || value.type !== "" || value.place !== "";

	return (
		<search className="grid gap-3 rounded-2xl border border-cream-line bg-white p-4 shadow-lift md:grid-cols-2 md:p-5 lg:grid-cols-[minmax(0,1fr)_auto_13rem_auto] lg:items-center">
			<div className="relative md:col-span-2 lg:col-span-1">
				<label htmlFor="school-search" className="sr-only">
					{t("schools.searchLabel")}
				</label>
				<Search
					size={20}
					aria-hidden="true"
					className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-green"
				/>
				<input
					id="school-search"
					type="search"
					value={value.search}
					onChange={(e) => onChange({ ...value, search: e.target.value })}
					placeholder={t("schools.searchPlaceholder")}
					autoComplete="off"
					className={`${FIELD} pl-12 pr-4 placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden`}
				/>
			</div>

			{types.length > 1 && (
				<SegmentedControl
					ariaLabel={t("schools.filterType")}
					value={value.type}
					onChange={(type) => onChange({ ...value, type })}
					options={[
						{ value: "", label: t("schools.filterAllTypes") },
						...types,
					]}
					className="h-12"
				/>
			)}

			<div className="relative">
				<label htmlFor="school-place" className="sr-only">
					{t("schools.filterLocation")}
				</label>
				<MapPin
					size={18}
					aria-hidden="true"
					className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-green"
				/>
				<select
					id="school-place"
					value={value.place}
					onChange={(e) => onChange({ ...value, place: e.target.value })}
					className={`${FIELD} cursor-pointer pl-11 pr-3 text-sm font-medium`}
				>
					<option value="">{t("schools.filterAllLocations")}</option>
					{places.map((place) => (
						<option key={place} value={place}>
							{place}
						</option>
					))}
				</select>
			</div>

			{active && (
				<Button
					variant="quiet"
					onClick={() => onChange(NO_FILTERS)}
					className="px-3 md:col-span-2 lg:col-span-1"
				>
					<X size={16} aria-hidden="true" />
					{t("schools.clearFilters")}
				</Button>
			)}
		</search>
	);
}
