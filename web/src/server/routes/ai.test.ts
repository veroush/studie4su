import { describe, it, expect, vi, beforeEach } from "vitest";

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class { models = { generateContent }; },
}));
vi.mock("../../db", () => ({
  prisma: { studyProgram: { findMany: vi.fn().mockResolvedValue([
    { name: "Informatica", cluster: "TECH", duration: "4 jaar", tuitionCost: "SRD 5000", levelRequired: "VWO", careers: "Developer", school: { name: "Anton de Kom Universiteit" } },
  ]) } },
}));

import aiRoutes from "./ai";

const post = (body: unknown) =>
  aiRoutes.request("/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

beforeEach(() => { generateContent.mockReset(); generateContent.mockResolvedValue({ text: "Hoi, ik ben Studi!" }); });

describe("POST /ai/chat (Gemini)", () => {
  it("400 bij lege of ongeldige body", async () => {
    expect((await post({})).status).toBe(400);
    expect((await post({ messages: [{ role: "assistant", content: "hoi" }] })).status).toBe(400);
    expect((await post({ messages: [{ role: "hacker", content: "x" }] })).status).toBe(400);
    expect(generateContent).not.toHaveBeenCalled();
  });
  it("antwoordt; zet assistant om naar model; persona + opleidingen in systemInstruction", async () => {
    const res = await post({ lang: "nl", messages: [
      { role: "assistant", content: "welkom" },
      { role: "user", content: "Wat past bij IT?" },
      { role: "assistant", content: "Vertel eens meer" },
      { role: "user", content: "Ik hou van computers" },
    ] });
    expect(res.status).toBe(200);
    expect((await res.json()).reply).toBe("Hoi, ik ben Studi!");
    const arg = generateContent.mock.calls[0][0];
    expect(arg.contents.map((c: any) => c.role)).toEqual(["user", "model", "user"]);
    expect(arg.contents[0].parts[0].text).toBe("Wat past bij IT?");
    expect(arg.config.systemInstruction).toContain("Studi");
    expect(arg.config.systemInstruction).toContain("Informatica @ Anton de Kom Universiteit");
    expect(arg.config.systemInstruction).toContain("Nederlands");
    expect(arg.config.maxOutputTokens).toBeGreaterThanOrEqual(1024);
  });
  it("Engels als lang=en", async () => {
    await post({ lang: "en", messages: [{ role: "user", content: "hi" }] });
    expect(generateContent.mock.calls[0][0].config.systemInstruction).toContain("Engels");
  });
  it("kapt te lange berichten af (2000) en houdt max 20 berichten", async () => {
    const msgs = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x".repeat(5000) }));
    msgs.push({ role: "user", content: "laatste" });
    await post({ messages: msgs });
    const sent = generateContent.mock.calls[0][0].contents;
    expect(sent.length).toBeLessThanOrEqual(20);
    expect(sent[0].role).toBe("user");
    expect(sent.every((m: any) => m.parts[0].text.length <= 2000)).toBe(true);
  });
  it("eigen site heeft GEEN limiet: 60 verzoeken lukken", async () => {
    for (let i = 0; i < 60; i++) expect((await post({ messages: [{ role: "user", content: `vraag ${i}` }] })).status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(60);
  });
  it("429 als Google's gratis limiet bereikt is", async () => {
    generateContent.mockRejectedValueOnce(Object.assign(new Error("quota"), { status: 429 }));
    const res = await post({ messages: [{ role: "user", content: "hoi" }] });
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("busy");
  });
  it("502 bij andere fout of leeg antwoord", async () => {
    generateContent.mockRejectedValueOnce(new Error("boom"));
    expect((await post({ messages: [{ role: "user", content: "hoi" }] })).status).toBe(502);
    generateContent.mockResolvedValueOnce({ text: "" });
    expect((await post({ messages: [{ role: "user", content: "hoi" }] })).status).toBe(502);
  });
});
