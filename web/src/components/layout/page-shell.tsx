import { Footer } from "./footer";
import { Navbar } from "./navbar";

interface PageShellProps {
	children: React.ReactNode;
	surface?: "light" | "dark";
}

/** Navbar, page surface and footer. Studi reads whatever is inside <main>. */
export function PageShell({ children, surface = "light" }: PageShellProps) {
	return (
		<div className="flex min-h-svh flex-col">
			<Navbar />
			<main
				id="content"
				className={`flex-1 ${surface === "light" ? "surface-light" : "surface-dark"}`}
			>
				{children}
			</main>
			<Footer />
		</div>
	);
}
