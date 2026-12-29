import { IllustrationTile } from "@/components/common/illustration-tile";

interface QuizHeaderProps {
	title: string;
	subtitle?: string;
	/** Current frame of the stickman animation. */
	frameSrc?: string;
	/** Progress bar. */
	children?: React.ReactNode;
}

/** Compact band above the questions, so the question itself is visible right away. */
export function QuizHeader({
	title,
	subtitle,
	frameSrc,
	children,
}: QuizHeaderProps) {
	return (
		<header className="surface-dark">
			<div className="mx-auto flex max-w-[56rem] items-center gap-5 px-5 pb-16 pt-6 md:gap-10 md:px-8 md:pb-20 md:pt-9">
				<div className="min-w-0 flex-1">
					<h1 className="font-display text-2xl font-bold text-cream md:text-[2.25rem] md:leading-tight">
						{title}
					</h1>
					{subtitle && (
						<p className="mt-1.5 text-sage max-md:hidden">{subtitle}</p>
					)}
					{children && <div className="mt-4 md:mt-6">{children}</div>}
				</div>
				<IllustrationTile className="h-[5.5rem] w-[5.5rem] flex-shrink-0 px-2! py-2! md:h-36 md:w-36">
					{frameSrc && (
						<img
							src={frameSrc}
							alt=""
							className="h-full w-full object-contain"
						/>
					)}
				</IllustrationTile>
			</div>
		</header>
	);
}
