import type { ReactNode } from "react";
import { EDGE, GOLD, INK } from "@/components/ai/studi-figure";

// Everything around Studi in the scenes. (0, 0) is his neck, the ground is at y = 90.
// Things he holds are drawn around his hand instead, and always stay upright.

const GREEN = "#2d7a4f";
const TINT = "#dff0e4";
const RED = "#e5533d";
const FLOOR = 90;

/** Texts on signs, in the language of the visitor. */
export type Label = (key: string) => string;

export const PROPS_CSS = `
.studi-says { animation: studi-says .35s cubic-bezier(.3,1.5,.5,1); transform-origin: 100% 50%; }
@keyframes studi-says { from { opacity: 0; transform: scale(.8); } }
.ss-float { animation: ss-float 1.8s ease-in-out infinite; }
@keyframes ss-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
.ss-glow { animation: ss-glow 1.4s ease-in-out infinite; }
@keyframes ss-glow { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
.ss-sway { transform-origin: 54px -64px; animation: ss-sway 1.3s ease-in-out infinite; }
@keyframes ss-sway { 0%, 100% { transform: skewY(-5deg); } 50% { transform: skewY(6deg) scaleX(.95); } }
.ss-fall { animation: ss-fall 2.6s linear infinite; }
@keyframes ss-fall { 0% { transform: translateY(-40px); opacity: 0; } 15% { opacity: 1; } 80% { opacity: 1; }
  100% { transform: translateY(110px); opacity: 0; } }
.ss-hop { transform-origin: -88px 88px; animation: ss-hop .6s ease-in-out infinite; }
@keyframes ss-hop { 0%, 100% { transform: scale(1.06, .92); } 50% { transform: translate(5px, -13px) rotate(5deg); } }
.ss-dash { animation: ss-dash .5s linear infinite; }
@keyframes ss-dash { from { transform: translateX(10px); opacity: 0; } 40% { opacity: 1; }
  to { transform: translateX(-14px); opacity: 0; } }
.ss-heart { stroke-dasharray: 1; animation: ss-heart 5.4s linear infinite; }
@keyframes ss-heart { 0% { stroke-dashoffset: 1; } 55%, 100% { stroke-dashoffset: 0; } }
.ss-fill { animation: ss-fill 5.4s linear infinite; }
@keyframes ss-fill { 0%, 50% { opacity: 0; } 68%, 94% { opacity: 1; } 100% { opacity: 0; } }
.ss-stairs { animation: ss-stairs .8s linear infinite; }
@keyframes ss-stairs { to { transform: translate(22px, 14px); } }
.ss-card { animation: ss-card 4.8s ease-in-out infinite; }
@keyframes ss-card { 0%, 25% { transform: translate(0, 0); } 33%, 58% { transform: translate(0, 30px); }
  66%, 91% { transform: translate(0, 60px); } 95% { transform: translate(-14px, 30px); } 100% { transform: translate(0, 0); } }
`;

function Sign({
	children,
	x,
	y,
	size = 9,
	fill = INK,
}: {
	children: ReactNode;
	x: number;
	y: number;
	size?: number;
	fill?: string;
}) {
	return (
		<text
			x={x}
			y={y}
			fontSize={size}
			fill={fill}
			stroke="none"
			textAnchor="middle"
			dominantBaseline="central"
			className="font-sans font-bold"
		>
			{children}
		</text>
	);
}

function Ground({ from, to }: { from: number; to: number }) {
	return (
		<path
			d={`M${from} ${FLOOR + 1}H${to}`}
			stroke={INK}
			strokeWidth={2}
			opacity={0.25}
		/>
	);
}

export function Signpost({ label }: { label: Label }) {
	const signs = [
		{ key: "signIt", fill: EDGE, left: true },
		{ key: "signDoctor", fill: GOLD, left: false },
		{ key: "signTeacher", fill: TINT, left: true },
		{ key: "signBusiness", fill: EDGE, left: false },
	];
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<Ground from={-122} to={44} />
			<path d="M-91 -84H-85V90H-91Z" fill="#fff" />
			{signs.map(({ key, fill, left }, i) => (
				<g key={key} transform={`translate(-88 ${-65 + i * 28})`}>
					<g transform={`rotate(${[-2, 3, -4, 1][i]})`}>
						<path
							d="M-38 0L-27 -11.5H36V11.5H-27Z"
							transform={left ? undefined : "scale(-1 1)"}
							fill={fill}
						/>
						<Sign x={left ? 4 : -4} y={0.5} size={9.5}>
							{label(key)}
						</Sign>
					</g>
				</g>
			))}
			<path d="M-98 90l-4 -6M-94 90l-1 -8M-80 90l3 -7" strokeWidth={2} />
		</g>
	);
}

export function GoodChoice({ label }: { label: Label }) {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<Ground from={-44} to={124} />
			<path d="M82 30H88V90H82Z" fill="#fff" />
			<path d="M54 -6H106L122 14L106 34H54Z" fill={GOLD} />
			<Sign x={82} y={5} size={12}>
				{label("goodChoice1")}
			</Sign>
			<Sign x={82} y={22} size={12}>
				{label("goodChoice2")}
			</Sign>
		</g>
	);
}

/** On his back; he looks to the left before the scene is mirrored. */
export function Backpack() {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<path
				d="M2 10H15Q25 11 25 22V36Q25 41 19 41H3Z"
				fill={RED}
				strokeWidth={2.8}
			/>
			<path d="M10 27H25M17 27V32" />
		</g>
	);
}

/** The flag of the site, on a pole that he holds at (40, 14). */
export function Flag() {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<g className="ss-sway">
				<path
					d="M57 -84Q76 -92 94 -84T130 -84L127 -44Q109 -38 91 -45T51 -44Z"
					fill={GREEN}
				/>
				<Sign x={91} y={-64} size={10.5} fill={EDGE}>
					STUDIE4SU
				</Sign>
			</g>
			<path d="M59 -92L27 88" stroke={INK} strokeWidth={5.5} />
			<path d="M59 -92L27 88" stroke={GOLD} strokeWidth={2} />
			<circle cx={40} cy={14} r={3.6} fill={INK} stroke="none" />
		</g>
	);
}

export function Diploma() {
	return (
		<g
			transform="rotate(-32) translate(0 -5)"
			stroke={INK}
			strokeWidth={2.2}
			strokeLinejoin="round"
		>
			<path d="M-5 -15H5V13H-5Z" fill="#fff" />
			<path d="M-5 -1H5" stroke={RED} strokeWidth={4} />
		</g>
	);
}

export function Confetti() {
	const bits = [
		[-46, GOLD, 0],
		[-30, RED, -1.1],
		[-12, GREEN, -1.9],
		[62, RED, -0.5],
		[80, GOLD, -1.5],
		[104, GREEN, -2.2],
	] as const;
	return bits.map(([x, fill, delay], i) => (
		<g key={x} transform={`translate(${x} ${-30 + (i % 3) * 14})`}>
			<rect
				className="ss-fall"
				style={{ animationDelay: `${delay}s` }}
				width={5}
				height={5}
				rx={1}
				fill={fill}
			/>
		</g>
	));
}

function SpeedLines({ x }: { x: number }) {
	return (
		<g transform={`translate(${x} 0)`} stroke={INK} strokeWidth={2}>
			{[-34, -8, 22, 48].map((y, i) => (
				<path
					key={y}
					className="ss-dash"
					style={{ animationDelay: `${-0.13 * i}s` }}
					d={`M${i % 2 ? -4 : 0} ${y}h-15`}
				/>
			))}
		</g>
	);
}

export function RunLines() {
	return (
		<>
			<Ground from={-68} to={46} />
			<SpeedLines x={-46} />
		</>
	);
}

/** The homework that comes after him. */
export function Homework({ label }: { label: Label }) {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<Ground from={-122} to={46} />
			<SpeedLines x={-42} />
			<g className="ss-hop">
				<path d="M-99 74L-103 88H-109M-77 74L-73 88H-67" />
				<path d="M-112 8H-65L-61 12V74H-112Z" fill="#fff" />
				<path d="M-116 6H-66V72H-116Z" fill={RED} />
				<path d="M-109 6V72" strokeWidth={1.8} />
				<Sign x={-87} y={18} size={6.8} fill="#fff">
					{label("homework")}
				</Sign>
				<path d="M-102 29L-91 34M-72 29L-83 34" strokeWidth={3} />
				<circle cx={-95} cy={39} r={3} fill={INK} stroke="none" />
				<circle cx={-79} cy={39} r={3} fill={INK} stroke="none" />
				<path d="M-101 50H-73L-76 63H-98Z" fill="#fff" strokeWidth={2} />
				<path d="M-101 50l5 6l5 -6l4 6l5 -6l4 6l5 -6" strokeWidth={1.8} />
			</g>
		</g>
	);
}

const HEART = "M-72 20C-46 4 -52 -20 -72 -8C-92 -20 -98 4 -72 20Z";

export function Easel() {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<Ground from={-112} to={44} />
			<path d="M-72 -46V-38M-92 40L-102 90M-54 40L-46 90M-72 40V78" />
			<path d="M-104 -36H-42V40H-104Z" fill="#fff" />
			<path className="ss-fill" d={HEART} fill={RED} stroke="none" />
			<path
				className="ss-heart"
				d={HEART}
				pathLength={1}
				stroke={RED}
				strokeWidth={4.5}
			/>
			<path d="M-108 40H-38" strokeWidth={4} />
		</g>
	);
}

export function Brush() {
	return (
		<g>
			<path d="M9 5L-9 -3" stroke={INK} strokeWidth={4} />
			<path d="M-9 -3L-15 -6" stroke={INK} strokeWidth={7} />
			<path d="M-10 -3.5L-15 -6" stroke={RED} strokeWidth={4.5} />
		</g>
	);
}

export function Palette() {
	return (
		<g stroke={INK} strokeWidth={2.2}>
			<path
				d="M-12 -2C-10 -13 16 -13 19 -2C21 6 8 3 7 7C4 13 -14 8 -12 -2Z"
				fill="#fff"
			/>
			<g stroke="none">
				<circle cx={-4} cy={-5} r={2.8} fill={RED} />
				<circle cx={5} cy={-6.5} r={2.8} fill={GOLD} />
				<circle cx={13} cy={-3} r={2.8} fill={GREEN} />
			</g>
		</g>
	);
}

export function School({ label }: { label: Label }) {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<Ground from={-134} to={52} />
			<path d="M-84 -56V-86" />
			<path className="ss-float" d="M-84 -86L-64 -79L-84 -72Z" fill={GOLD} />
			<path d="M-130 4H-38V90H-130Z" fill="#fff" />
			<path d="M-108 -18H-60V90H-108Z" fill={EDGE} />
			<path d="M-116 -18L-84 -56L-52 -18Z" fill={GREEN} />
			<circle cx={-84} cy={-31} r={7} fill="#fff" />
			<path d="M-84 -35V-31H-81" strokeWidth={1.8} />
			<path d="M-108 -10H-60V8H-108Z" fill={GOLD} />
			<Sign x={-84} y={-0.5} size={10}>
				{label("school")}
			</Sign>
			<path d="M-96 90V54Q-84 38 -72 54V90Z" fill={GREEN} />
			<path d="M-84 47V90M-88 70v4M-80 70v4" strokeWidth={2} />
			<path
				d="M-125 18H-114V34H-125ZM-125 50H-114V66H-125ZM-54 18H-43V34H-54ZM-54 50H-43V66H-54ZM-101 16H-90V30H-101ZM-78 16H-67V30H-78Z"
				fill={TINT}
				strokeWidth={2}
			/>
		</g>
	);
}

export function OpenDoor({ label }: { label: Label }) {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<Ground from={-92} to={92} />
			<path d="M-46 90V-72H50V90Z" fill={TINT} strokeWidth={4} />
			<path d="M-46 -72L-86 -60V96L-46 90Z" fill={GREEN} />
			<path
				d="M-78 -48L-55 -54V-4L-78 -1ZM-78 14L-55 11V72L-78 77Z"
				strokeWidth={2}
			/>
			<circle cx={-80} cy={7} r={2.8} fill={GOLD} strokeWidth={1.5} />
			<path d="M-40 -102H44V-78H-40Z" fill={GOLD} />
			<Sign x={2} y={-89.5} size={14}>
				{label("openDay")}
			</Sign>
			<g className="ss-float">
				<path d="M68 -22Q62 6 70 34M82 -40Q88 0 71 34" strokeWidth={1.5} />
				<ellipse cx={82} cy={-54} rx={11} ry={14} fill={GOLD} />
				<ellipse cx={67} cy={-36} rx={11} ry={14} fill={RED} />
			</g>
		</g>
	);
}

export function Socket() {
	return (
		<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
			<Ground from={-104} to={60} />
			<rect x={-100} y={-6} width={26} height={30} rx={5} fill="#fff" />
			<circle cx={-87} cy={9} r={8} fill={TINT} strokeWidth={2} />
			<path d="M-90 9v.1M-84 9v.1" strokeWidth={3.5} />
		</g>
	);
}

/** In his left hand, with the loose cable down to the floor. */
export function Plug() {
	return (
		<g strokeLinejoin="round">
			<path
				d="M2 1C16 24 -18 40 -6 62S30 78 90 77"
				stroke={EDGE}
				strokeWidth={6}
			/>
			<path
				d="M2 1C16 24 -18 40 -6 62S30 78 90 77"
				stroke={INK}
				strokeWidth={2.8}
			/>
			<path d="M-13 -4H-21M-13 4H-21" stroke={INK} strokeWidth={2.8} />
			<path
				d="M-13 -8H-4L3 -3V3L-4 8H-13Z"
				fill={GOLD}
				stroke={INK}
				strokeWidth={2.4}
			/>
		</g>
	);
}

export function Bulb() {
	return (
		<g transform="translate(-44 -60)">
			<g className="ss-float">
				<path
					className="ss-glow"
					d="M-17 -8l-6 -3M-12 -20l-4 -5M0 -25v-6M12 -20l4 -5M17 -8l6 -3"
					stroke={GOLD}
					strokeWidth={3.5}
				/>
				<g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
					<path
						d="M-5 7C-5 1 -12 -1 -12 -9A12 12 0 0 1 12 -9C12 -1 5 1 5 7Z"
						fill="#ffd95e"
					/>
					<path d="M-5 7H5V13H-5Z" fill="#fff" />
					<path d="M-3 7V-3L0 -6L3 -3V7" strokeWidth={1.6} />
				</g>
			</g>
		</g>
	);
}

/** Around his neck. */
export function Stethoscope() {
	const tube = "M-10 3C-11 16 -6 21 0 22C6 21 11 16 10 3M0 22V31";
	return (
		<g strokeLinejoin="round">
			<path d={tube} stroke={EDGE} strokeWidth={8} />
			<circle cy={35} r={8} fill={EDGE} />
			<path d={tube} stroke={GREEN} strokeWidth={3.6} />
			<circle cy={35} r={5} fill={GOLD} stroke={INK} strokeWidth={2.3} />
		</g>
	);
}

/** Hangs from his hand. */
export function Scales() {
	const frame =
		"M0 0V34M-20 10H20M-20 10L-28 27M-20 10L-12 27M20 10L12 27M20 10L28 27";
	const pans = "M-30 27H-10A10 8 0 0 1 -30 27ZM10 27H30A10 8 0 0 1 10 27Z";
	return (
		<g strokeLinejoin="round">
			<path d={frame + pans} stroke={EDGE} strokeWidth={7.5} />
			<path d={frame} stroke={INK} strokeWidth={2.4} />
			<path d={pans} fill={GOLD} stroke={INK} strokeWidth={2.3} />
			<circle cy={10} r={3.6} fill={GOLD} stroke={INK} strokeWidth={2} />
		</g>
	);
}

export function DoctorsBag() {
	return (
		<g stroke={INK} strokeWidth={2.3} strokeLinejoin="round">
			<path d="M-6 8V1H6V8" />
			<path d="M-15 8H15V28H-15Z" fill="#fff" />
			<path d="M0 12.5V23.5M-5.5 18H5.5" stroke={RED} strokeWidth={4} />
		</g>
	);
}

export function Telescope() {
	return (
		<g
			transform="translate(-9 -23) rotate(24)"
			stroke={INK}
			strokeWidth={2.5}
			strokeLinejoin="round"
		>
			<path d="M-28 -8.5H-52V8.5H-28Z" fill={GREEN} />
			<path d="M-10 -6.5H-30V6.5H-10Z" fill={GOLD} />
			<path d="M2 -4.5H-11V4.5H2Z" fill="#fff" />
			<path d="M-52 -10.5V10.5" strokeWidth={4} />
			<circle cx={-24} cy={6} r={3.6} fill={INK} stroke="none" />
		</g>
	);
}

export function Stars() {
	return (
		<g>
			<Ground from={-104} to={48} />
			{[
				[-88, -72, 8],
				[-98, -34, 5],
				[-58, -78, 4.5],
			].map(([x, y, r], i) => (
				<g key={x} transform={`translate(${x} ${y})`}>
					<path
						className="ss-glow"
						style={{ animationDelay: `${-0.5 * i}s` }}
						d={`M0 ${-r}L${r * 0.3} ${-r * 0.3}L${r} 0L${r * 0.3} ${r * 0.3}L0 ${r}L${-r * 0.3} ${r * 0.3}L${-r} 0L${-r * 0.3} ${-r * 0.3}Z`}
						fill={GOLD}
						stroke={INK}
						strokeWidth={1.8}
						strokeLinejoin="round"
					/>
				</g>
			))}
		</g>
	);
}

export function HeldBook({ fill }: { fill: "gold" | "green" }) {
	return (
		<g stroke={INK} strokeWidth={2.3} strokeLinejoin="round">
			<path d="M-14 -4H14V-15H-14Z" fill="#fff" />
			<path
				d="M14 -4H-14Q-18 -9.5 -14 -15H14"
				fill={fill === "gold" ? GOLD : GREEN}
			/>
			<path d="M-9 -4V-15" strokeWidth={1.6} />
		</g>
	);
}

/** A tile of 26 x 26 around (0, 0) with a knob on the left. */
const PIECE = "M-13 -13H13V13H-13V4A4.5 4.5 0 1 1 -13 -4Z";

export function PuzzleBoard() {
	const tiles = [
		[-82, -22, TINT],
		[-56, -22, GOLD],
		[-82, 4, GREEN],
		[-82, 30, GOLD],
		[-56, 30, TINT],
	] as const;
	return (
		<g stroke={INK} strokeWidth={2.3} strokeLinejoin="round">
			<Ground from={-104} to={44} />
			<path d="M-88 44L-96 90M-50 44L-42 90" />
			<path d="M-100 -40H-38V48H-100Z" fill="#fff" strokeWidth={3} />
			{tiles.map(([x, y, fill]) => (
				<rect
					key={`${x} ${y}`}
					x={x - 13}
					y={y - 13}
					width={26}
					height={26}
					fill={fill}
				/>
			))}
			<circle cx={-72} cy={4} r={4.8} fill="#fff" stroke="none" />
		</g>
	);
}

export function PuzzlePiece() {
	return (
		<path
			d={PIECE}
			transform="translate(-14 0)"
			fill={RED}
			stroke={INK}
			strokeWidth={2.3}
			strokeLinejoin="round"
		/>
	);
}

/** Goes down and back under his feet; fades out on both sides. */
export function Stairs() {
	const steps = Array.from({ length: 8 }, (_, i) => i - 5);
	return (
		<>
			<linearGradient id="ss-stairs-fade">
				<stop offset="0" stopColor="#000" />
				<stop offset=".2" stopColor="#fff" />
				<stop offset=".8" stopColor="#fff" />
				<stop offset="1" stopColor="#000" />
			</linearGradient>
			<mask
				id="ss-stairs-mask"
				maskUnits="userSpaceOnUse"
				x={-62}
				y={20}
				width={124}
				height={90}
			>
				<rect
					x={-62}
					y={20}
					width={124}
					height={90}
					fill="url(#ss-stairs-fade)"
				/>
			</mask>
			<g mask="url(#ss-stairs-mask)">
				<g
					className="ss-stairs"
					stroke={INK}
					strokeWidth={2.5}
					strokeLinejoin="round"
				>
					{steps.map((k) => (
						<path
							key={k}
							d={`M${22 * k} 130V${76 + 14 * k}H${22 * k + 22}V130`}
							fill={k % 2 ? GOLD : TINT}
							stroke="none"
						/>
					))}
					<path
						d={`M${22 * steps[0]} 130${steps
							.map((k) => `V${76 + 14 * k}H${22 * k + 22}`)
							.join("")}`}
					/>
				</g>
			</g>
		</>
	);
}

export function Cards() {
	return (
		<g stroke={INK} strokeWidth={2.4} strokeLinejoin="round">
			<Ground from={-116} to={44} />
			{[GOLD, GREEN, RED].map((fill, i) => (
				<g
					key={fill}
					className="ss-card"
					style={{
						animationDelay: `${-1.6 * i}s`,
						transform: `translateY(${i * 30}px)`,
					}}
				>
					<rect x={-112} y={-36} width={62} height={24} rx={4} fill="#fff" />
					<circle cx={-100} cy={-24} r={6} fill={fill} strokeWidth={2} />
					<path
						d="M-88 -28H-60M-88 -20H-70"
						stroke="#8aab96"
						strokeWidth={2.5}
					/>
				</g>
			))}
		</g>
	);
}
