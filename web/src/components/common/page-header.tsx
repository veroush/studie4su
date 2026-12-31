import { Breadcrumb, type BreadcrumbItem } from "./breadcrumb";
import { IllustrationTile } from "./illustration-tile";

interface PageHeaderProps {
	title: React.ReactNode;
	/** Shown in gold after the title, like the homepage headline. */
	highlight?: string;
	subtitle?: React.ReactNode;
	breadcrumb?: BreadcrumbItem[];
	/** A scene with Studi; hidden on small screens where the title needs the room. */
	illustration?: React.ReactNode;
	/** Buttons or status under the subtitle. */
	children?: React.ReactNode;
	/** Extra room at the bottom, for a toolbar that overlaps the band's edge. */
	overlap?: boolean;
}

/** Dark title band that opens every light page. */
export function PageHeader({
	title,
	highlight,
	subtitle,
	breadcrumb,
	illustration,
	children,
	overlap = false,
}: PageHeaderProps) {
	return (
		<header className="surface-dark">
			<div
				className={`container-page flex items-center justify-between gap-10 pt-9 md:pt-12 ${
					overlap ? "pb-20 md:pb-24" : "pb-10 md:pb-14"
				}`}
			>
				<div className="min-w-0 max-w-[42rem]">
					{breadcrumb && <Breadcrumb items={breadcrumb} className="mb-4" />}
					<h1 className="font-display text-title font-bold text-cream">
						{title}
						{highlight && (
							<>
								{" "}
								<span className="text-gold">{highlight}</span>
							</>
						)}
					</h1>
					{subtitle && (
						<p className="mt-3 text-base leading-relaxed text-sage md:text-lg">
							{subtitle}
						</p>
					)}
					{children && <div className="mt-6">{children}</div>}
				</div>
				{illustration && (
					<IllustrationTile className="hidden flex-shrink-0 md:flex">
						{illustration}
					</IllustrationTile>
				)}
			</div>
		</header>
	);
}
