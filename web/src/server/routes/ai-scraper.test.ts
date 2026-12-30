import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Alleen school.findMany bestaat in deze mock: zou de route iets opslaan, dan faalt de test.
const { generateContent, schoolsMany } = vi.hoisted(() => ({
	generateContent: vi.fn(),
	schoolsMany: vi.fn(),
}));
vi.mock("@google/genai", () => ({
	GoogleGenAI: class {
		models = { generateContent };
	},
}));
vi.mock("../../db", () => ({ prisma: { school: { findMany: schoolsMany } } }));

import { resetLimits } from "../ai-quiz/limits";
import { parseFields, publicUrl, sameSiteUrl } from "../ai-scraper/prompts";
import aiScraperRoutes, { matchSchool } from "./ai-scraper";

const SCHOOLS = [
	{ id: "s_ptc", name: "Polytechnic College Suriname", shortName: "PTC", website: "https://www.ptc.edu.sr/" },
	{ id: "s_natin", name: "Natuurtechnisch Instituut", shortName: "NATIN", website: null },
];
const URL_PTC = "https://www.ptc.edu.sr/";

const answer = (data: unknown, status = "URL_RETRIEVAL_STATUS_SUCCESS") => ({
	text: typeof data === "string" ? data : JSON.stringify(data),
	candidates: [
		{ urlContextMetadata: { urlMetadata: [{ retrievedUrl: URL_PTC, urlRetrievalStatus: status }] } },
	],
});
const app = new Hono();
app.use("*", async (c, next) => {
	// biome-ignore lint/suspicious/noExplicitAny: testcontext
	(c as any).set("user", { id: "admin_1", role: "admin" });
	await next();
});
app.route("/", aiScraperRoutes);
const post = async (body: unknown) => {
	const res = await app.request("/", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	// biome-ignore lint/suspicious/noExplicitAny: JSON-antwoorden
	return { status: res.status, data: (await res.json()) as any };
};

beforeEach(() => {
	vi.clearAllMocks();
	generateContent.mockReset();
	schoolsMany.mockResolvedValue(SCHOOLS);
	resetLimits();
	vi.spyOn(console, "error").mockImplementation(() => {});
	vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("invoer", () => {
	it("weigert ongeldige types en links zonder Gemini aan te roepen", async () => {
		expect((await post({ type: "user", url: URL_PTC })).status).toBe(400);
		for (const url of ["", "geen url", "http://localhost:3000", "http://192.168.1.1", "file:///etc/passwd", "javascript:alert(1)", "https://a:b@x.sr"])
			expect((await post({ type: "school", url })).status, url).toBe(400);
		expect(generateContent).not.toHaveBeenCalled();
	});
	it("accepteert een adres zonder https", () => {
		expect(publicUrl("ptc.edu.sr")).toBe("https://ptc.edu.sr/");
	});
	it("heeft een daglimiet", async () => {
		generateContent.mockResolvedValue(answer({ name: "PTC", notes: [] }));
		for (let i = 0; i < 100; i++) await post({ type: "school", url: URL_PTC });
		expect((await post({ type: "school", url: URL_PTC })).status).toBe(429);
	});
});

describe("school", () => {
	it("geeft alleen gevonden en geldige velden terug", async () => {
		generateContent.mockResolvedValue(
			answer({
				name: " Polytechnic  College Suriname ",
				shortName: "",
				type: "hbo",
				location: "Slangenhoutstraat 99a",
				website: "https://www.ptc.edu.sr",
				email: "geen e-mail",
				phone: "+597 402509",
				facebookUrl: "https://evil.example/facebook.com",
				instagramUrl: "https://www.instagram.com/ptc",
				descriptionNl: "Een school.",
				descriptionEn: "A school.",
				onbekend: "x",
				notes: ["Two phone numbers found"],
			}),
		);
		const { status, data } = await post({ type: "school", url: URL_PTC });
		expect(status).toBe(200);
		expect(data).toEqual({
			status: "done",
			fields: {
				name: "Polytechnic College Suriname",
				type: "HBO",
				location: "Slangenhoutstraat 99a",
				website: "https://www.ptc.edu.sr/",
				phone: "+597 402509",
				instagramUrl: "https://www.instagram.com/ptc",
				description: "Een school.",
				descriptionEn: "A school.",
			},
			notes: ["Two phone numbers found", expect.stringContaining("Not found: Facebook, LinkedIn, YouTube.")],
		});
	});
	it("meldt social links die Gemini niet kan zien (UNASAT)", async () => {
		// Zo antwoordde Gemini echt: de Facebook-link staat op de site, maar alleen achter een icoon.
		generateContent.mockResolvedValue(
			answer({ name: "UNASAT", website: "https://www.unasat.sr/", facebookUrl: "", instagramUrl: "", linkedinUrl: "", youtubeUrl: "", notes: [] }),
		);
		const { status, data } = await post({ type: "school", url: "https://www.unasat.sr/" });
		expect(status).toBe(200);
		expect(data.fields).toEqual({ name: "UNASAT", website: "https://www.unasat.sr/" });
		expect(data.notes).toEqual([expect.stringContaining("Not found: Facebook, Instagram, LinkedIn, YouTube.")]);
	});
	it("geeft geen melding als alle social links gevonden zijn", async () => {
		const links = {
			facebookUrl: "https://www.facebook.com/unasat/",
			instagramUrl: "https://www.instagram.com/unasat",
			linkedinUrl: "https://www.linkedin.com/company/unasat",
			youtubeUrl: "https://www.youtube.com/@unasat",
		};
		generateContent.mockResolvedValue(answer({ name: "UNASAT", ...links, notes: [] }));
		const { data } = await post({ type: "school", url: "https://www.unasat.sr/" });
		expect(data.fields).toEqual({ name: "UNASAT", ...links });
		expect(data.notes).toEqual([]);
	});
	it("gebruikt het antwoord niet als de website niet geopend kon worden", async () => {
		generateContent.mockResolvedValue(answer({ name: "Verzonnen" }, "URL_RETRIEVAL_STATUS_ERROR"));
		const { status, data } = await post({ type: "school", url: URL_PTC });
		expect(status).toBe(422);
		expect(data.fields).toBeUndefined();
	});
	it("meldt een leeg of onleesbaar antwoord", async () => {
		generateContent.mockResolvedValueOnce(answer({ name: "", notes: [] }));
		expect((await post({ type: "school", url: URL_PTC })).status).toBe(422);
		generateContent.mockResolvedValueOnce(answer("geen json"));
		expect((await post({ type: "school", url: URL_PTC })).status).toBe(502);
	});
	it("meldt dat de AI druk is", async () => {
		for (const status of [503, 404]) {
			generateContent.mockRejectedValue(Object.assign(new Error("druk"), { status }));
			const res = await post({ type: "school", url: URL_PTC });
			expect(res.status).toBe(503);
			expect(res.data.error).toContain("busy");
		}
	});
});

describe("opleidingen en open dagen", () => {
	const program = {
		name: "ICT",
		schoolName: "PTC",
		cluster: "tech",
		levelRequired: "HAVO",
		duration: "4 jaar",
		tuitionCost: "",
		descriptionNl: "Over ICT.",
		descriptionEn: "About ICT.",
		requirementsNl: "Havo met wiskunde.",
		requirementsEn: "Havo with maths.",
		careersNl: "Programmeur",
		careersEn: "Programmer",
		notes: [],
	};
	it("laat de beheerder kiezen bij meerdere resultaten", async () => {
		generateContent.mockResolvedValue(
			answer({
				items: [
					{ name: "ICT", detail: "HBO", url: "https://ptc.edu.sr/ict" },
					{ name: "Bouw", detail: "", url: "https://andere-site.com/" },
					{ name: "ICT", detail: "HBO", url: "" },
				],
			}),
		);
		const { data } = await post({ type: "program", url: URL_PTC });
		expect(data).toEqual({
			status: "choose",
			options: [
				{ name: "ICT", detail: "HBO", url: "https://ptc.edu.sr/ict" },
				{ name: "Bouw", detail: "", url: null },
			],
		});
		expect(generateContent).toHaveBeenCalledTimes(1);
	});
	it("vult de gekozen opleiding in en leest ook de detailpagina", async () => {
		generateContent.mockResolvedValue(answer(program));
		const { data } = await post({
			type: "program",
			url: URL_PTC,
			choice: { name: "ICT", detail: "HBO", url: "https://ptc.edu.sr/ict" },
		});
		expect(data.fields).toEqual({
			name: "ICT",
			cluster: "TECH",
			levelRequired: "HAVO",
			duration: "4 jaar",
			description: "Over ICT.\n\nToelatingseisen: Havo met wiskunde.",
			descriptionEn: "About ICT.\n\nAdmission requirements: Havo with maths.",
			careers: "Programmeur",
			careersEn: "Programmer",
			schoolId: "s_ptc",
		});
		expect(generateContent.mock.calls[0][0].contents[0].parts[0].text).toContain("https://ptc.edu.sr/ict");
	});
	it("gaat bij precies een resultaat direct door", async () => {
		generateContent
			.mockResolvedValueOnce(answer({ items: [{ name: "ICT", detail: "", url: "" }] }))
			.mockResolvedValueOnce(answer({ ...program, schoolName: "Onbekend" }));
		const { data } = await post({ type: "program", url: "https://elders.sr/ict" });
		expect(data.status).toBe("done");
		expect(data.fields.schoolId).toBeUndefined();
		expect(data.notes[0]).toContain("Onbekend");
	});
	it("meldt dat er niets gevonden is", async () => {
		generateContent.mockResolvedValue(answer({ items: [] }));
		const { status, data } = await post({ type: "openhouse", url: URL_PTC });
		expect(status).toBe(422);
		expect(data.error).toContain("No open houses");
	});
	it("negeert een detailpagina op een andere website", () => {
		expect(sameSiteUrl("https://evil.example/x", URL_PTC)).toBeNull();
	});

	const event = { title: "Open Dag", date: "2027-03-14", startTime: "10:00", endTime: "14:00", online: "no", descriptionNl: "Kom langs.", descriptionEn: "Visit us.", notes: [] };
	const parse = (over = {}) => parseFields("openhouse", JSON.stringify({ ...event, ...over }), "2026-12-26");
	it("zet datum en eindtijd goed", () => {
		expect(parse()?.fields).toEqual({
			title: "Open Dag",
			date: "2027-03-14T10:00",
			isOnline: false,
			description: "Kom langs.\n\nEindtijd: 14:00",
			descriptionEn: "Visit us.\n\nEnd time: 14:00",
		});
	});
	it("verzint geen starttijd en weigert onmogelijke datums", () => {
		const noTime = parse({ startTime: "" });
		expect(noTime?.fields.date).toBeUndefined();
		expect(noTime?.notes[0]).toContain("2027-03-14");
		expect(parse({ date: "2027-02-31" })?.fields.date).toBeUndefined();
		expect(parse({ date: "2025-03-14" })?.notes[0]).toContain("past");
	});
});

describe("matchSchool", () => {
	it("zoekt op naam, afkorting en website, maar gokt niet", () => {
		expect(matchSchool(SCHOOLS, "natin", "https://x.sr")?.id).toBe("s_natin");
		expect(matchSchool(SCHOOLS, "", "https://ptc.edu.sr/opleidingen")?.id).toBe("s_ptc");
		expect(matchSchool(SCHOOLS, "College", "https://x.sr")).toBeNull();
	});
});
