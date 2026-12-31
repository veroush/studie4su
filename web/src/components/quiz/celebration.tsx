import { SpeechBubble } from "@/components/studi/speech-bubble";
import { StudiScene } from "@/components/studi/studi-scene";
import { useLanguage } from "@/lib/i18n/language-context";

/**
 * Studi with his flag, for the results. In the header on larger screens; that illustration
 * is hidden on phones, so there he stands above the results.
 */
export function Celebration({ className = "" }: { className?: string }) {
	const { t } = useLanguage();
	return (
		<div className={`flex flex-col items-center ${className}`}>
			<SpeechBubble tail="down" className="bg-gold-light">
				{t("studiScenes.lines.celebrate")}
			</SpeechBubble>
			<StudiScene scene="celebrate" className="mt-3 h-36 w-40" />
		</div>
	);
}
