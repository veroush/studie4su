import type { SceneName } from "@/components/studi/studi-scene";

interface HeroCareer {
	/** Fills in "Later word ik …" and "One day I'll be …". */
	nl: string;
	en: string;
	/** How Studi acts it out. */
	scene: SceneName;
	/** A program with this career in its `careers` (hero.test.tsx checks it). */
	programId: string;
}

export const HERO_CAREERS: readonly HeroCareer[] = [
	{ nl: "bioloog", en: "a biologist", scene: "search", programId: "prog_aa3" },
	{ nl: "arts", en: "a doctor", scene: "doctor", programId: "prog_aa8" },
	{ nl: "rechter", en: "a judge", scene: "judge", programId: "prog_ab13" },
	{
		nl: "illustrator",
		en: "an illustrator",
		scene: "paint",
		programId: "prog_ahkco_kunsten",
	},
	{
		nl: "data-analist",
		en: "a data analyst",
		scene: "type",
		programId: "prog_ba8",
	},
	{
		nl: "leraar",
		en: "a teacher",
		scene: "sort",
		programId: "prog_iol_pedagogiek",
	},
	{
		nl: "journalist",
		en: "a journalist",
		scene: "write",
		programId: "prog_ahkco_journalistiek",
	},
	{
		nl: "ondernemer",
		en: "an entrepreneur",
		scene: "idea",
		programId: "prog_ca11",
	},
];
