import { ScriptOnce } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { GraduateLoader } from "@/components/common/graduate-loader";
import { prefersReducedMotion } from "@/lib/reduced-motion";

const SHOWN_KEY = "studie4su-splash-shown";
const FINISH_MS = 250;
const FADE_MS = 250;
// Never keep visitors waiting: the page has its own loading states.
const MAX_WAIT_MS = 3500;
// Coming back to the homepage from another page never replays it.
let played = false;

// Runs while the HTML loads, so returning visitors never see a flash of it.
const HIDE_IF_SHOWN = `try{if(sessionStorage.getItem("${SHOWN_KEY}"))document.getElementById("splash").style.display="none"}catch(e){}`;

/**
 * Opening screen, once per browser session. The graduate fills up while the
 * page data loads and disappears as soon as that data is there.
 */
export function Splash({ ready }: { ready: boolean }) {
	const [mounted, setMounted] = useState(true);
	const [fading, setFading] = useState(false);
	const [progress, setProgress] = useState(0);
	const readyRef = useRef(ready);
	readyRef.current = ready;

	useLayoutEffect(() => {
		// In dev it plays on every reload, so it stays easy to work on.
		const seen =
			played ||
			(!import.meta.env.DEV && sessionStorage.getItem(SHOWN_KEY) !== null);
		if (seen || prefersReducedMotion()) setMounted(false);
	}, []);

	useEffect(() => {
		if (!mounted) return;
		let frame = 0;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let finishStart = 0;
		let finishFrom = 0;
		const start = performance.now();

		const tick = (now: number) => {
			if (!finishStart) {
				// Creep towards 90% while waiting; it never completes on its own.
				const wait = Math.min((now - start) / MAX_WAIT_MS, 1);
				const waiting = 90 * (1 - (1 - wait) ** 3);
				setProgress(waiting);
				if (readyRef.current || wait === 1) {
					finishStart = now;
					finishFrom = waiting;
				}
				frame = requestAnimationFrame(tick);
				return;
			}
			const done = Math.min((now - finishStart) / FINISH_MS, 1);
			setProgress(finishFrom + (100 - finishFrom) * done);
			if (done < 1) {
				frame = requestAnimationFrame(tick);
				return;
			}
			played = true;
			sessionStorage.setItem(SHOWN_KEY, "1");
			setFading(true);
			timer = setTimeout(() => setMounted(false), FADE_MS);
		};

		frame = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(frame);
			clearTimeout(timer);
		};
	}, [mounted]);

	if (!mounted) return null;

	return (
		<>
			<div
				id="splash"
				suppressHydrationWarning
				className={`fixed inset-0 z-[1000] flex items-center justify-center bg-forest text-cream transition-opacity duration-250 ${
					fading ? "pointer-events-none opacity-0" : "opacity-100"
				}`}
			>
				<GraduateLoader progress={progress} size={320} showLabel={false} />
			</div>
			{!import.meta.env.DEV && <ScriptOnce>{HIDE_IF_SHOWN}</ScriptOnce>}
		</>
	);
}
