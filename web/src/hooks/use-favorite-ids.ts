import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

export type FavoriteType = "school" | "program" | "openhouse";

interface FavoriteIds {
	schools: string[];
	programs: string[];
	openhouses: string[];
}

const QUERY_KEY = ["favorites", "me"];
const LIST: Record<FavoriteType, keyof FavoriteIds> = {
	school: "schools",
	program: "programs",
	openhouse: "openhouses",
};

/** The visitor's saved items. Every heart on the site reads from this one list. */
export function useFavoriteIds() {
	const queryClient = useQueryClient();
	const { data } = useQuery({
		queryKey: QUERY_KEY,
		queryFn: async (): Promise<FavoriteIds | null> => {
			const res = await fetch("/api/favorites/me");
			if (!res.ok) return null; // logged out
			return res.json();
		},
	});

	const isFavorited = useCallback(
		(type: FavoriteType, id: string) =>
			data?.[LIST[type]].includes(id) ?? false,
		[data],
	);

	const setFavorited = useCallback(
		(type: FavoriteType, id: string, favorited: boolean) => {
			queryClient.setQueryData<FavoriteIds | null>(QUERY_KEY, (current) => {
				if (!current) return current;
				const key = LIST[type];
				const rest = current[key].filter((item) => item !== id);
				return { ...current, [key]: favorited ? [...rest, id] : rest };
			});
		},
		[queryClient],
	);

	return { isFavorited, setFavorited };
}
