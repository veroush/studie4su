import type { ReactNode } from "react";
import { Studi } from "@/components/common/studi";
import type { Move, SceneMove } from "./studi-moves";
import { BTN, NECK } from "./studi-placement";
import { ARM, HIP_Y, LEG, POSE_CSS, SHOULDER_Y } from "./studi-poses";

// Same colours as the logo artwork.
export const INK = "#0a4d19";
export const EDGE = "#faf6ee";
export const GOLD = "#fbb70f";

export const GROW_MS = 450;

export const FIGURE_CSS = `
.sf-root, .sf-head { transform-origin: ${NECK.x}px ${NECK.y}px; }
.sf-svg { transform-origin: 0 0; transform: scale(.4, 0); opacity: 0;
  transition: transform .22s ease-in .05s, opacity .1s linear .2s; }
.sf-arms, .sf-legs { transition: transform .18s ease-in; }
.sf-arms { transform: scale(0); }
.sf-legs { transform: scale(.5, 0); }
.sf-grown .sf-svg { transform: none; opacity: 1;
  transition: transform .4s cubic-bezier(.3,1.35,.5,1), opacity .05s linear; }
.sf-grown .sf-legs { transform: none; transition: transform .32s cubic-bezier(.3,1.3,.5,1) .12s; }
.sf-grown .sf-arms { transform: none; transition: transform .3s cubic-bezier(.3,1.6,.5,1) .26s; }
.sf-prop { animation: sf-pop .25s ease-out .1s backwards; }
@keyframes sf-pop { from { transform: scale(0); } to { transform: none; } }
.sf-page { transform-origin: 0 0; animation: sf-page 3.2s ease-in-out infinite; }
@keyframes sf-page { 0%, 55% { transform: scaleX(1); } 75%, 100% { transform: scaleX(-1); } }
.sf-float { animation: sf-float 1.6s ease-in-out infinite; }
@keyframes sf-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
.sf-spark { animation: sf-spark .7s ease-out infinite; }
@keyframes sf-spark { from { transform: scale(.4); opacity: 1; } to { transform: scale(1.25); opacity: 0; } }
`;

/** Things he holds in his left or right hand; (0, 0) is the hand, the arm points down. */
export function HandProp({
	move,
	side,
}: {
	move: Move | SceneMove;
	side: "l" | "r";
}) {
	if (move === "search" && side === "l")
		return (
			<g className="sf-prop">
				<path d="M0 0V9" stroke={EDGE} strokeWidth={8} />
				<circle cy={17} r={8.5} fill={EDGE} stroke={EDGE} strokeWidth={7} />
				<path d="M0 0V9" stroke={INK} strokeWidth={4} />
				<circle cy={17} r={8.5} fill="#dff0e4" stroke={INK} strokeWidth={3} />
				<path d="M-4 16a4.5 4.5 0 0 1 4-4" stroke="#fff" strokeWidth={2} />
			</g>
		);
	return null;
}

/** Things in front of his chest or around him; (0, 0) is the neck. */
export function BodyProp({ move }: { move: Move | SceneMove }) {
	switch (move) {
		case "read":
			return (
				<g className="sf-prop">
					<g transform="translate(0 19)" strokeLinejoin="round">
						<path
							d="M0 3L-19 -1V15L0 19L19 15V-1Z"
							fill={GOLD}
							stroke={EDGE}
							strokeWidth={6}
						/>
						<path
							d="M0 3L-19 -1V15L0 19L19 15V-1Z"
							fill={GOLD}
							stroke={INK}
							strokeWidth={2.5}
						/>
						<path
							className="sf-page"
							d="M0 5L15 2V12L0 16Z"
							fill={EDGE}
							stroke={INK}
							strokeWidth={1.2}
						/>
						<path d="M0 3V19" stroke={INK} strokeWidth={2} />
					</g>
				</g>
			);
		case "write":
			return (
				<g className="sf-prop">
					<g transform="translate(-3 27) rotate(-8)">
						<rect
							x={-14}
							y={-11}
							width={24}
							height={26}
							rx={2}
							fill="#fff"
							stroke={EDGE}
							strokeWidth={6}
						/>
						<rect
							x={-14}
							y={-11}
							width={24}
							height={26}
							rx={2}
							fill="#fff"
							stroke={INK}
							strokeWidth={2.2}
						/>
						<path
							d="M-9 -5H4M-9 0H5M-9 5H0"
							stroke="#8aab96"
							strokeWidth={1.8}
						/>
					</g>
				</g>
			);
		case "type":
			return (
				<g className="sf-prop">
					<g strokeLinejoin="round">
						<path
							d="M-14 17H14L16 35H-16Z"
							fill={EDGE}
							stroke={EDGE}
							strokeWidth={7}
						/>
						<path
							d="M-14 17H14L16 35H-16Z"
							fill="#2d7a4f"
							stroke={INK}
							strokeWidth={2.5}
						/>
						<path d="M-20 37H20" stroke={INK} strokeWidth={3.5} />
						<circle cy={26} r={3.5} fill={GOLD} />
					</g>
				</g>
			);
		case "scratch":
			return (
				<g className="sf-float">
					<g transform="translate(-41 -44)">
						<path
							d="M-5 -5a5 5 0 1 1 7 4.6q-2 1 -2 4.4M0 10v.1"
							stroke={INK}
							strokeWidth={8}
						/>
						<path
							d="M-5 -5a5 5 0 1 1 7 4.6q-2 1 -2 4.4M0 10v.1"
							stroke={GOLD}
							strokeWidth={4}
						/>
					</g>
				</g>
			);
		case "juggle":
			return [GOLD, "#2d7a4f", "#e5533d"].map((fill, i) => (
				<g key={fill} className={`sf-ball${i}`}>
					<circle r={7.5} fill={EDGE} />
					<circle r={5.5} fill={fill} stroke={INK} strokeWidth={1.5} />
				</g>
			));
		case "cheer":
			return (
				<g transform="translate(0 -28)">
					<path
						className="sf-spark"
						d="M-38 -20l-7 -6M38 -20l7 -6M-20 -38l-4 -8M20 -38l4 -8M-44 -2h-8M44 -2h8"
						stroke={GOLD}
						strokeWidth={4}
					/>
				</g>
			);
		default:
			return null;
	}
}

/** In his writing hand; tilted against the angle of his forearm. */
export function Pencil() {
	return (
		<g className="sf-prop">
			<g strokeLinejoin="round">
				<path d="M-2 7L9 -12" stroke={EDGE} strokeWidth={9} />
				<path d="M-2 7L9 -12" stroke={INK} strokeWidth={5.5} />
				<path d="M0 3.6L8.2 -10.6" stroke={GOLD} strokeWidth={3} />
			</g>
		</g>
	);
}

export type LimbEnds = Partial<Record<"lh" | "rh" | "lf" | "rf", ReactNode>>;

/** The skeleton. Drawn once per layer, so an outline never crosses the line of another limb. */
export function Rig({
	bones,
	ends = {},
	children,
}: {
	bones: boolean;
	ends?: LimbEnds;
	children?: ReactNode;
}) {
	const limb = (a: string, b: string, length: number, end: ReactNode) => (
		<g className={`sf-${a}`}>
			{bones && <path d={`M0 0V${length}`} />}
			<g transform={`translate(0 ${length})`}>
				<g className={`sf-${b}`}>
					{bones && <path d={`M0 0V${length}`} />}
					<g transform={`translate(0 ${length})`}>{end}</g>
				</g>
			</g>
		</g>
	);
	return (
		<>
			{bones && <path d={`M0 -4V${HIP_Y}`} />}
			<g transform={`translate(0 ${HIP_Y})`}>
				<g className="sf-legs">
					{limb("lt", "ls", LEG, ends.lf)}
					{limb("rt", "rs", LEG, ends.rf)}
				</g>
			</g>
			{children}
			<g transform={`translate(0 ${SHOULDER_Y})`}>
				<g className="sf-arms">
					{limb("la", "lb", ARM, ends.lh)}
					{limb("ra", "rb", ARM, ends.rh)}
				</g>
			</g>
		</>
	);
}

/** His hands and shoes. Running or walking, both shoes point the way he is going. */
export function limbEnds(sideways: boolean): LimbEnds {
	const toe = (dir: number) => <path d={`M0 0H${dir * 6}`} />;
	return {
		lf: toe(-1),
		rf: toe(sideways ? -1 : 1),
		lh: <path d="M0 0v.1" strokeWidth="1.5em" />,
		rh: <path d="M0 0v.1" strokeWidth="1.5em" />,
	};
}

/**
 * Studi with a stickman body that grows out of his head. The box is as big as his head
 * (times `scale`); the body hangs below it. Decorative: the chat itself has the text.
 */
export function StudiFigure({
	move,
	grown,
	scale,
	animate,
}: {
	move: Move;
	grown: boolean;
	scale: number;
	animate: boolean;
}) {
	const ends = limbEnds(move === "run");
	return (
		<span
			aria-hidden="true"
			data-move={move}
			data-testid="studi-figure"
			className={`pointer-events-none absolute left-0 top-0 block ${grown ? "sf-grown" : ""}`}
			style={{
				width: BTN,
				height: BTN,
				transform: `scale(${scale})`,
				transformOrigin: "0 0",
				transition: animate ? `transform ${GROW_MS}ms ease` : "none",
			}}
		>
			<style>{FIGURE_CSS}</style>
			<style>{POSE_CSS}</style>
			<span className="sf-root absolute inset-0 block">
				<svg
					className="sf-svg absolute overflow-visible"
					style={{ left: NECK.x, top: NECK.y }}
					width={1}
					height={1}
					fill="none"
					strokeLinecap="round"
					aria-hidden="true"
				>
					<g stroke={EDGE} strokeWidth={8} fontSize={7}>
						<Rig bones ends={ends} />
					</g>
					<g stroke={INK} strokeWidth={3.8} fontSize={4.4}>
						<Rig bones ends={ends} />
					</g>
				</svg>
				<span className="sf-head absolute inset-0 block">
					<Studi className="h-full w-full drop-shadow-[0_3px_6px_rgba(0,0,0,0.35)]" />
				</span>
				{/* What he holds goes in front of his face and body. */}
				<svg
					className="sf-svg absolute overflow-visible"
					style={{ left: NECK.x, top: NECK.y }}
					width={1}
					height={1}
					fill="none"
					strokeLinecap="round"
					aria-hidden="true"
				>
					<Rig
						key={move}
						bones={false}
						ends={{
							lh: <HandProp move={move} side="l" />,
							rh: move === "write" && <Pencil />,
						}}
					>
						<BodyProp move={move} />
					</Rig>
				</svg>
			</span>
		</span>
	);
}
