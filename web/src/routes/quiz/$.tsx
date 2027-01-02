import { createFileRoute, redirect } from "@tanstack/react-router";

// Oude adressen van de quiz (/quiz/ai en /quiz/traditional) blijven werken.
export const Route = createFileRoute("/quiz/$")({
	beforeLoad: () => {
		throw redirect({ to: "/quiz", replace: true });
	},
});
