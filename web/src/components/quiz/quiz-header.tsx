import { IllustrationTile } from "@/components/common/illustration-tile";
import { SpeechBubble } from "@/components/studi/speech-bubble";
import { type SceneName, StudiScene } from "@/components/studi/studi-scene";

interface QuizHeaderProps {
	title: string;
	subtitle?: string;
	/** What Studi is doing. */
	scene: SceneName;
	/** What he says about it; takes the place of the subtitle. */
	line?: string;
	/** Progress bar. */
	children?: React.ReactNode;
}

/** Compact band above the questions, so the question itself is visible right away. */
export function QuizHeader({
	title,
	subtitle,
	scene,
	line,
	children,
}: QuizHeaderProps) {
	return (
		<header className="surface-dark">
			<div className="mx-auto grid max-w-[56rem] grid-cols-[1fr_auto] items-center gap-x-5 px-5 pb-16 pt-6 md:gap-x-10 md:px-8 md:pb-20 md:pt-9">
				<div className={`min-w-0 ${children ? "md:self-end" : ""}`}>
					<h1 className="font-display text-2xl font-bold text-cream md:text-[2.25rem] md:leading-tight">
						{title}
					</h1>
					{line ? (
						<div className="mt-3 flex min-h-[3.75rem] items-center md:min-h-12 md:justify-end">
							<SpeechBubble key={scene}>{line}</SpeechBubble>
						</div>
					) : (
						subtitle && (
							<p className="mt-1.5 text-sage max-md:hidden">{subtitle}</p>
						)
					)}
				</div>
				<IllustrationTile
					className={`h-28 w-28 px-1.5! py-1.5! md:h-44 md:w-48 md:px-3! md:py-2! ${
						children ? "md:row-span-2" : ""
					}`}
				>
					<StudiScene scene={scene} className="h-full w-full" />
				</IllustrationTile>
				{/* On phones the progress needs the full width. */}
				{children && (
					<div className="col-span-2 mt-4 md:col-span-1 md:mt-5 md:self-start">
						{children}
					</div>
				)}
			</div>
		</header>
	);
}
