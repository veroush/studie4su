import type { ReactNode } from "react";
import {
	BodyProp,
	EDGE,
	FIGURE_CSS,
	GOLD,
	HandProp,
	INK,
	limbEnds,
	Pencil,
	Rig,
} from "@/components/ai/studi-figure";
import type { Move, SceneMove } from "@/components/ai/studi-moves";
import { BTN, NECK } from "@/components/ai/studi-placement";
import { sceneCss } from "@/components/ai/studi-poses";
import { useLanguage } from "@/lib/i18n/language-context";
import {
	Backpack,
	Brush,
	Bulb,
	Cards,
	Confetti,
	Diploma,
	DoctorsBag,
	Easel,
	Flag,
	GoodChoice,
	HeldBook,
	Homework,
	type Label,
	OpenDoor,
	Palette,
	Plug,
	PROPS_CSS,
	PuzzleBoard,
	PuzzlePiece,
	RunLines,
	Scales,
	School,
	Signpost,
	Socket,
	Stairs,
	Stars,
	Stethoscope,
	Telescope,
} from "./scene-props";

interface Scene {
	move: Exclude<Move, "rest"> | SceneMove;
	/** The part that is drawn: x, y, width and height around his neck. */
	box: string;
	/** Mirrored, so he goes to the right. */
	flip?: boolean;
	/** His own smile when left out. */
	mouth?: "unsure" | "oh";
	/** Behind him. */
	back?: (label: Label) => ReactNode;
	/** Behind him too, but it moves along with his body (and mirrors with him). */
	onBack?: ReactNode;
	/** Under his feet, mirrored with him. */
	floor?: ReactNode;
	/** In his hands, always upright. */
	left?: ReactNode;
	right?: ReactNode;
	/** In front of his body and face. */
	front?: ReactNode;
}

const BOX = "-58 -80 116 174";

export const SCENES = {
	hello: { move: "wave", box: BOX },
	confused: { move: "scratch", box: BOX, mouth: "unsure" },
	search: { move: "search", box: BOX },
	write: { move: "write", box: BOX },
	read: { move: "read", box: BOX },
	type: { move: "type", box: BOX },
	juggle: { move: "juggle", box: "-62 -96 124 190" },
	dance: { move: "dance", box: BOX },
	shrug: { move: "shrug", box: BOX, mouth: "unsure" },
	signpost: {
		move: "point",
		box: "-130 -90 178 184",
		back: (label) => <Signpost label={label} />,
	},
	idea: { move: "idea", box: "-72 -98 126 192", front: <Bulb /> },
	telescope: {
		move: "telescope",
		box: "-108 -88 160 182",
		back: () => <Stars />,
		front: <Telescope />,
	},
	walk: {
		move: "walk",
		box: "-48 -80 174 174",
		flip: true,
		back: (label) => <GoodChoice label={label} />,
		onBack: <Backpack />,
	},
	weigh: {
		move: "weigh",
		box: "-62 -80 124 174",
		left: <HeldBook fill="gold" />,
		right: <HeldBook fill="green" />,
	},
	puzzle: {
		move: "puzzle",
		box: "-106 -80 154 174",
		back: () => <PuzzleBoard />,
		left: <PuzzlePiece />,
	},
	climb: {
		move: "climb",
		box: "-62 -80 124 190",
		flip: true,
		floor: <Stairs />,
	},
	celebrate: {
		move: "celebrate",
		box: "-56 -100 190 194",
		back: () => <Confetti />,
		left: <Diploma />,
		front: <Flag />,
	},
	run: {
		move: "run",
		box: "-72 -82 122 176",
		flip: true,
		back: () => <RunLines />,
	},
	homework: {
		move: "run",
		box: "-124 -82 174 176",
		flip: true,
		mouth: "oh",
		back: (label) => <Homework label={label} />,
	},
	paint: {
		move: "paint",
		box: "-112 -80 162 174",
		back: () => <Easel />,
		left: <Brush />,
		right: <Palette />,
	},
	school: {
		move: "wave",
		box: "-136 -92 190 186",
		back: (label) => <School label={label} />,
	},
	door: {
		move: "wave",
		box: "-94 -106 190 206",
		back: (label) => <OpenDoor label={label} />,
	},
	unplugged: {
		move: "unplugged",
		box: "-106 -80 166 174",
		mouth: "unsure",
		back: () => <Socket />,
		left: <Plug />,
	},
	judge: {
		move: "point",
		box: "-80 -80 138 174",
		left: <Scales />,
	},
	doctor: {
		move: "wave",
		box: BOX,
		left: <DoctorsBag />,
		front: <Stethoscope />,
	},
	sort: {
		move: "point",
		box: "-118 -80 168 174",
		back: () => <Cards />,
	},
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;

/** Covers his smile with the colour of his face and draws another mouth on it. */
function Mouth({ shape }: { shape: "unsure" | "oh" }) {
	return (
		<>
			<path d="M-15.5 -18H10L11 -12L7 -4.5H-9L-15.5 -12Z" fill={GOLD} />
			{shape === "oh" ? (
				<ellipse cx={-2} cy={-11} rx={4} ry={5} fill="#1a1d19" />
			) : (
				<path
					d="M-11 -9.5q4 -5 8.5 -1.5t8.5 -1.5"
					stroke="#1a1d19"
					strokeWidth={2.4}
				/>
			)}
		</>
	);
}

/**
 * Studi doing something, as large as `className` makes it. Decorative: the text next to
 * it says what is going on.
 */
export function StudiScene({
	scene,
	className = "",
}: {
	scene: SceneName;
	className?: string;
}) {
	const { t } = useLanguage();
	const s: Scene = SCENES[scene];
	const { move } = s;
	const label: Label = (key) => t(`studiScenes.labels.${key}`);
	const ends = limbEnds(!!s.flip);
	return (
		<>
			<style href="studi-scene" precedence="default">
				{FIGURE_CSS + PROPS_CSS}
			</style>
			<style href={`studi-scene-${move}`} precedence="default">
				{sceneCss(move)}
			</style>
			<svg
				// A new scene starts from the beginning.
				key={scene}
				viewBox={s.box}
				className={`sf-grown flex-shrink-0 ${className}`}
				fill="none"
				strokeLinecap="round"
				aria-hidden="true"
				data-scene={scene}
			>
				{s.back?.(label)}
				<g transform={s.flip ? "scale(-1 1)" : undefined} data-move={move}>
					{s.floor}
					{/* The drawing starts at his neck here, not at the corner of a button. */}
					<g className="sf-root" style={{ transformOrigin: "0 0" }}>
						{s.onBack}
						<g stroke={EDGE} strokeWidth={8} fontSize={7}>
							<Rig bones ends={ends} />
						</g>
						<g stroke={INK} strokeWidth={3.8} fontSize={4.4}>
							<Rig bones ends={ends} />
						</g>
						<g className="sf-head" style={{ transformOrigin: "0 0" }}>
							<image
								href="/img/studi.svg"
								x={-NECK.x}
								y={-NECK.y}
								width={BTN}
								height={BTN}
							/>
							{s.mouth && <Mouth shape={s.mouth} />}
						</g>
						<Rig
							bones={false}
							ends={{
								lh: s.left ? (
									<g className="sf-lw">{s.left}</g>
								) : (
									<HandProp move={move} side="l" />
								),
								rh: s.right ? (
									<g className="sf-rw">{s.right}</g>
								) : (
									move === "write" && <Pencil />
								),
							}}
						>
							<BodyProp move={move} />
							{s.front}
						</Rig>
					</g>
				</g>
			</svg>
		</>
	);
}
