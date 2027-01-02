import { useState } from "react";

interface SchoolImageProps {
	src?: string | null;
	/** Short name, shown in gold when there is no usable photo. */
	name: string;
	/** Classes for the frame: size, radius. */
	className?: string;
	/** Slow zoom when a parent with `group` is hovered. */
	zoom?: boolean;
	priority?: boolean;
}

// These files are logos, not photos: show them whole on white instead of cropped.
const LOGOS = new Set(["/img/school/ptc.png", "/img/school/iol.png"]);
const PLACEHOLDER = "/img/school/placeholder.svg";

/** A school's own photo, its logo, or a brand tile with its short name. */
export function SchoolImage({
	src,
	name,
	className = "",
	zoom = false,
	priority = false,
}: SchoolImageProps) {
	const [failedSrc, setFailedSrc] = useState<string | null>(null);
	const usable = !!src && src !== PLACEHOLDER && src !== failedSrc;
	const isLogo = usable && LOGOS.has(src);

	return (
		<div
			className={`relative overflow-hidden ${isLogo ? "bg-white" : "bg-forest-raised"} ${className}`}
		>
			{usable ? (
				<img
					src={src}
					alt=""
					loading={priority ? "eager" : "lazy"}
					decoding="async"
					onError={() => setFailedSrc(src)}
					className={`absolute inset-0 h-full w-full ${
						isLogo
							? "object-contain p-[12%]"
							: `object-cover ${zoom ? "transition-transform duration-500 ease-out group-hover:scale-[1.04]" : ""}`
					}`}
				/>
			) : (
				<span
					aria-hidden="true"
					className="absolute inset-0 flex items-center justify-center px-4 text-center font-display text-3xl font-bold leading-tight text-gold"
				>
					{name}
				</span>
			)}
		</div>
	);
}
