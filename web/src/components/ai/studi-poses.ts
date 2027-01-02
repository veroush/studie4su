import type { Move, SceneMove } from "./studi-moves";

// The skeleton, in pixels at scale 1. (0, 0) is where the neck meets the chin.
export const SHOULDER_Y = 10;
export const HIP_Y = 42;
export const ARM = 23; // upper arm and forearm
export const LEG = 24; // thigh and shin
const GROUND = 88;

type Point = [x: number, y: number];

/**
 * One key pose. Hands are placed relative to the neck, feet relative to the ground he
 * stands on, so his feet stay put while the rest moves. Elbows and knees are calculated.
 */
interface Pose {
	dx?: number;
	dy?: number;
	tilt?: number; // whole figure, degrees
	head?: number; // only the head, degrees
	lh?: Point;
	rh?: Point;
	lf?: Point;
	rf?: Point;
}

interface Sequence {
	seconds: number;
	/** The first pose is also the still one for visitors who prefer reduced motion. */
	poses: Pose[];
	/** How often it plays; forever when left out. */
	times?: number;
	linear?: boolean;
	/** Seen from the side: knees bend the way he is going, elbows hang behind him. */
	sideways?: boolean;
}

const STAND: Required<Pose> = {
	dx: 0,
	dy: 0,
	tilt: 0,
	head: 0,
	lh: [-17, 50],
	rh: [17, 50],
	lf: [-11, GROUND],
	rf: [11, GROUND],
};

const SIT = {
	dy: 36,
	lf: [-25, GROUND] as Point,
	rf: [25, GROUND] as Point,
};

const SEQUENCES: Record<Exclude<Move, "rest">, Sequence> = {
	hop: {
		seconds: 0.9,
		times: 2,
		poses: [{}, { dy: -12, head: -6 }, {}, { dy: -5, head: 5 }, {}],
	},
	idle: {
		seconds: 3.2,
		poses: [{ head: -2 }, { dy: 1.5, head: 2, lh: [-19, 48], rh: [19, 48] }],
	},
	wave: {
		seconds: 0.6,
		poses: [
			{ head: 5, rh: [40, -9] },
			{ head: 3, rh: [29, -22] },
		],
	},
	read: {
		seconds: 3.2,
		poses: [
			{ head: -7, lh: [-15, 31], rh: [15, 31] },
			{ head: 7, dy: 1, lh: [-15, 30], rh: [15, 30] },
		],
	},
	write: {
		seconds: 1.1,
		poses: [
			{ head: -6, lh: [-15, 36], rh: [-4, 22] },
			{ head: -5, lh: [-15, 36], rh: [5, 23] },
			{ head: -4, lh: [-15, 36], rh: [-3, 28] },
			{ head: -5, lh: [-15, 36], rh: [6, 30] },
		],
	},
	search: {
		seconds: 2.6,
		poses: [
			{ dx: -4, tilt: -7, head: -6, lh: [-24, 8], rh: [13, 40] },
			{ dx: 0, dy: 3, tilt: -2, head: 0, lh: [-28, 16], rh: [13, 40] },
			{ dx: 4, tilt: 5, head: 7, lh: [-27, 20], rh: [13, 40] },
			{ dx: 0, dy: 3, tilt: -2, head: 0, lh: [-26, 13], rh: [13, 40] },
		],
	},
	type: {
		seconds: 0.5,
		poses: [
			{ ...SIT, head: -3, lh: [-15, 33], rh: [15, 29] },
			{ ...SIT, head: 2, lh: [-15, 29], rh: [15, 33] },
		],
	},
	scratch: {
		seconds: 1.6,
		poses: [
			{ head: 8, lh: [-12, 40], rh: [25, -12] },
			{ head: 9, lh: [-12, 40], rh: [27, -20] },
			{ head: 10, lh: [-12, 40], rh: [25, -12] },
			{ head: 9, lh: [-12, 40], rh: [27, -20] },
		],
	},
	juggle: {
		seconds: 0.6,
		poses: [
			{ head: -5, lh: [-34, 24], rh: [34, 14] },
			{ head: 5, dy: 2, lh: [-34, 14], rh: [34, 24] },
		],
	},
	dance: {
		seconds: 1.3,
		poses: [
			{ dx: -6, dy: 2, tilt: -7, head: -8, lh: [-34, -14], rh: [17, 47] },
			{ dy: 8, lh: [-30, 14], rh: [30, 14] },
			{ dx: 6, dy: 2, tilt: 7, head: 8, lh: [-17, 47], rh: [34, -14] },
			{ dy: 8, lh: [-30, 14], rh: [30, 14] },
		],
	},
	run: {
		seconds: 0.6,
		linear: true,
		sideways: true,
		poses: [
			{
				dy: -4,
				tilt: -8,
				lh: [18, 30],
				rh: [-20, 22],
				lf: [-24, 76],
				rf: [22, 74],
			},
			{
				tilt: -8,
				head: 3,
				lh: [4, 34],
				rh: [-4, 34],
				lf: [-3, GROUND],
				rf: [14, 68],
			},
			{
				dy: -4,
				tilt: -8,
				lh: [-20, 22],
				rh: [18, 30],
				lf: [22, 74],
				rf: [-24, 76],
			},
			{
				tilt: -8,
				head: -3,
				lh: [-4, 34],
				rh: [4, 34],
				lf: [14, 68],
				rf: [-3, GROUND],
			},
		],
	},
	cheer: {
		seconds: 0.7,
		poses: [
			{
				dy: -13,
				head: 5,
				lh: [-35, -18],
				rh: [35, -18],
				lf: [-17, 74],
				rf: [17, 74],
			},
			{ lh: [-33, -8], rh: [33, -8] },
			{ dy: 7, head: -5, lh: [-30, 16], rh: [30, 16] },
			{ lh: [-33, -8], rh: [33, -8] },
		],
	},
	shrug: {
		seconds: 1.6,
		poses: [
			{ dy: -1, head: 9, lh: [-32, 12], rh: [32, 12] },
			{ dy: 1, head: 6, lh: [-30, 20], rh: [30, 20] },
		],
	},
};

/** Studi in the scenes on the pages. */
const SCENE_SEQUENCES: Record<SceneMove, Sequence> = {
	point: {
		seconds: 4,
		poses: [
			{ head: -7, lh: [-39, -9], rh: [12, 40] },
			{ head: -5, dy: 1, lh: [-43, 3], rh: [12, 40] },
			{ head: -9, lh: [-38, 21], rh: [12, 40] },
			{ head: -5, dy: 1, lh: [-43, 3], rh: [12, 40] },
		],
	},
	idea: {
		seconds: 1.4,
		poses: [
			{ dy: -2, head: -5, lh: [-33, -20], rh: [12, 40] },
			{ dy: 1, head: -1, lh: [-34, -12], rh: [12, 40] },
		],
	},
	telescope: {
		seconds: 4,
		poses: [
			{ tilt: 3, lh: [-31, -14], rh: [12, 40] },
			{ tilt: -7, lh: [-31, -14], rh: [12, 40] },
		],
	},
	walk: {
		seconds: 1.1,
		linear: true,
		sideways: true,
		poses: [
			{
				dy: 3,
				tilt: -3,
				lh: [-9, 25],
				rh: [-6, 27],
				lf: [-20, GROUND],
				rf: [21, 85],
			},
			{
				dy: -1,
				tilt: -3,
				head: 2,
				lh: [-9, 25],
				rh: [-6, 27],
				lf: [0, GROUND],
				rf: [8, 76],
			},
			{
				dy: 3,
				tilt: -3,
				lh: [-9, 25],
				rh: [-6, 27],
				lf: [21, 85],
				rf: [-20, GROUND],
			},
			{
				dy: -1,
				tilt: -3,
				head: -2,
				lh: [-9, 25],
				rh: [-6, 27],
				lf: [8, 76],
				rf: [0, GROUND],
			},
		],
	},
	weigh: {
		seconds: 2.4,
		poses: [
			{ head: -8, lh: [-38, 25], rh: [38, 6] },
			{ head: 8, lh: [-38, 6], rh: [38, 25] },
		],
	},
	puzzle: {
		seconds: 3.2,
		poses: [
			{ head: -6, lh: [-42, 4], rh: [12, 40] },
			{ head: -6, lh: [-42, 4], rh: [12, 40] },
			{ head: 4, dx: 3, lh: [-26, 18], rh: [12, 40] },
			{ head: -2, lh: [-32, -2], rh: [12, 40] },
		],
	},
	// His feet go down with the stairs: one step (22 x 14) in half a turn.
	climb: {
		seconds: 1.6,
		linear: true,
		sideways: true,
		poses: [
			{
				tilt: -5,
				lh: [16, 34],
				rh: [-20, 28],
				lf: [-12, 74],
				rf: [10, GROUND],
			},
			{ dy: -2, tilt: -5, lh: [0, 40], rh: [0, 40], lf: [-1, 81], rf: [3, 66] },
			{
				tilt: -5,
				lh: [-20, 28],
				rh: [16, 34],
				lf: [10, GROUND],
				rf: [-12, 74],
			},
			{ dy: -2, tilt: -5, lh: [0, 40], rh: [0, 40], lf: [3, 66], rf: [-1, 81] },
		],
	},
	celebrate: {
		seconds: 0.9,
		poses: [
			{ head: -6, lh: [-33, -16], rh: [40, 14] },
			{ head: 5, lh: [-26, -24], rh: [40, 14], lf: [-14, 80] },
		],
	},
	paint: {
		seconds: 1.8,
		poses: [
			{ head: -5, lh: [-40, -5], rh: [26, 30] },
			{ head: -3, lh: [-43, 6], rh: [26, 30] },
			{ head: -6, lh: [-37, 14], rh: [26, 30] },
			{ head: -4, lh: [-42, 2], rh: [26, 30] },
		],
	},
	unplugged: {
		seconds: 2.4,
		poses: [
			{ head: -9, lh: [-34, 8], rh: [31, 13] },
			{ dy: 1.5, head: -5, lh: [-33, 13], rh: [30, 21] },
		],
	},
};

const deg = (rad: number) => (rad * 180) / Math.PI;
// CSS angle of a bone that hangs straight down at 0 degrees.
const angleTo = (from: Point, to: Point) =>
	Math.atan2(from[0] - to[0], to[1] - from[1]);

/** Two equal bones from `from` to `to`; `score` picks which way the joint bends. */
function bend(
	from: Point,
	to: Point,
	bone: number,
	score: (joint: Point) => number,
): [number, number] {
	const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
	const reach = Math.max(1, Math.min(dist, bone * 2 - 0.1));
	const straight = angleTo(from, to);
	const inner = Math.acos(reach / 2 / bone);
	const [best] = [straight + inner, straight - inner]
		.map((upper) => {
			const joint: Point = [
				from[0] - Math.sin(upper) * bone,
				from[1] + Math.cos(upper) * bone,
			];
			return { upper, lower: angleTo(joint, to) - upper, score: score(joint) };
		})
		.sort((a, b) => b.score - a.score);
	return [deg(best.upper), deg(best.lower)];
}

const JOINTS = ["la", "lb", "ra", "rb", "lt", "ls", "rt", "rs"] as const;
type Joint = (typeof JOINTS)[number];

function solve(pose: Pose, sideways: boolean) {
	const p = { ...STAND, ...pose };
	const shoulder: Point = [0, SHOULDER_Y];
	const hip: Point = [0, HIP_Y];
	// The figure moves and tilts around the neck; undo that for the feet.
	const t = (-p.tilt * Math.PI) / 180;
	const local = ([x, y]: Point): Point => {
		const [ox, oy] = [x - p.dx, y - p.dy];
		return [
			ox * Math.cos(t) - oy * Math.sin(t),
			ox * Math.sin(t) + oy * Math.cos(t),
		];
	};
	const elbow = (side: number) => (j: Point) =>
		sideways ? j[1] + 0.3 * j[0] : j[0] * side + 0.6 * j[1];
	const knee = (side: number) => (j: Point) =>
		sideways ? -j[0] : j[0] * side - 0.3 * j[1];
	const [la, lb] = bend(shoulder, p.lh, ARM, elbow(-1));
	const [ra, rb] = bend(shoulder, p.rh, ARM, elbow(1));
	const [lt, ls] = bend(hip, local(p.lf), LEG, knee(-1));
	const [rt, rs] = bend(hip, local(p.rf), LEG, knee(1));
	const joints: Record<Joint, number> = { la, lb, ra, rb, lt, ls, rt, rs };
	return { root: p, joints };
}

const n = (v: number) => Number(v.toFixed(1));

function sequenceCss(move: string, seq: Sequence, wrists = false) {
	const loop = [...seq.poses, seq.poses[0]];
	const solved = loop.map((pose) => solve(pose, !!seq.sideways));
	// Turn the short way round between two poses.
	for (let i = 1; i < solved.length; i++) {
		for (const j of JOINTS) {
			const before = solved[i - 1].joints[j];
			const turn = solved[i].joints[j] - before;
			solved[i].joints[j] = before + (((turn % 360) + 540) % 360) - 180;
		}
	}
	const parts: Record<string, string[]> = {
		root: solved.map(
			({ root }) =>
				`translate(${n(root.dx)}px, ${n(root.dy)}px) rotate(${n(root.tilt)}deg)`,
		),
		head: solved.map(({ root }) => `rotate(${n(root.head)}deg)`),
	};
	for (const j of JOINTS)
		parts[j] = solved.map(({ joints }) => `rotate(${n(joints[j])}deg)`);
	if (wrists) {
		// Turns back what the arm turned, so what he holds stays upright.
		parts.lw = solved.map(
			({ joints }) => `rotate(${n(-joints.la - joints.lb)}deg)`,
		);
		parts.rw = solved.map(
			({ joints }) => `rotate(${n(-joints.ra - joints.rb)}deg)`,
		);
	}

	const timing = `${seq.seconds}s ${seq.linear ? "linear" : "ease-in-out"} ${seq.times ?? "infinite"}`;
	return Object.entries(parts)
		.map(([part, frames]) => {
			const still = `[data-move="${move}"] .sf-${part} { transform: ${frames[0]};`;
			if (frames.every((f) => f === frames[0])) return `${still} }`;
			const name = `sf-${move}-${part}`;
			const steps = frames
				.map(
					(f, i) =>
						`${n((i / (frames.length - 1)) * 100)}% { transform: ${f}; }`,
				)
				.join(" ");
			return `${still} animation: ${name} ${timing}; }\n@keyframes ${name} { ${steps} }`;
		})
		.join("\n");
}

// The balls go round over his cap and back from hand to hand.
const BALL_SECONDS = 1.5;
const BALLS = 3;
function ballAt(t: number): Point {
	const a = t * 2 * Math.PI;
	const y = -30 - 54 * Math.cos(a);
	return [n(40 * Math.sin(a)), n(Math.min(y, 16))];
}
function ballCss() {
	const steps = Array.from({ length: 25 }, (_, i) => {
		const [x, y] = ballAt(i / 24);
		return `${n((i / 24) * 100)}% { transform: translate(${x}px, ${y}px); }`;
	}).join(" ");
	const balls = Array.from({ length: BALLS }, (_, i) => {
		const [x, y] = ballAt(i / BALLS);
		return `.sf-ball${i} { transform: translate(${x}px, ${y}px); animation: sf-ball ${BALL_SECONDS}s linear ${n((-i / BALLS) * BALL_SECONDS)}s infinite; }`;
	});
	return `${balls.join("\n")}\n@keyframes sf-ball { ${steps} }`;
}

/** Keyframes for every move, built once from the poses above. */
export const POSE_CSS = [
	...Object.entries(SEQUENCES).map(([move, seq]) => sequenceCss(move, seq)),
	ballCss(),
].join("\n");

/** Keyframes for one move in a scene, so a page only loads what it shows. */
export function sceneCss(move: Exclude<Move, "rest"> | SceneMove) {
	const seq = { ...SEQUENCES, ...SCENE_SEQUENCES }[move];
	const css = sequenceCss(move, seq, true);
	return move === "juggle" ? `${css}\n${ballCss()}` : css;
}
