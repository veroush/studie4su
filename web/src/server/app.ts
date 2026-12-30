import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { auth } from "#/lib/auth";
import { adminOnly, attachSession, optionalAuth, requireAuth } from "./middleware/session";
import type { AuthVariables } from "./middleware/session";
import aboutRoutes from "./routes/about";
import aiRoutes from "./routes/ai";
import aiQuizRoutes from "./routes/ai-quiz";
import aiScraperRoutes from "./routes/ai-scraper";
import adminRoutes from "./routes/admin";
import adminSettingsRoutes from "./routes/admin-settings";
import favoritesRoutes from "./routes/favorites";
import openHouseRoutes, { openHouseAdminRoutes } from "./routes/open-houses";
import programRoutes from "./routes/programs";
import quizRoutes from "./routes/quiz";
import schoolRoutes from "./routes/schools";
import quizQuestionRoutes from "./routes/quiz-questions";
import statisticsRoutes from "./routes/statistics";
import trackingRoutes from "./routes/tracking";

const app = new Hono<{ Variables: AuthVariables }>().basePath('/api')

// Before attachSession: Better Auth looks up the session itself, and these public
// routes never read c.get("user"). That saves two queries on each request.
app.on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw));
app.route("/schools", schoolRoutes);
app.route("/programs", programRoutes);
app.route("/about", aboutRoutes);
app.route("/track", trackingRoutes);

// Everything below can read c.get("user").
app.use("*", attachSession);

app.route("/quiz", quizRoutes);
app.use("/ai/quiz/*", requireAuth);
app.route("/ai/quiz", aiQuizRoutes);
app.route("/ai", aiRoutes);

app.use("/admin/*", requireAuth, adminOnly);
app.route("/admin", adminRoutes);
app.route("/admin/settings", adminSettingsRoutes);
app.route("/admin/ai-scraper", aiScraperRoutes);
app.route("/admin/quiz-questions", quizQuestionRoutes);
app.route("/admin/statistics", statisticsRoutes); 

app.use("/openhouses", optionalAuth);
app.use("/openhouses/:id", optionalAuth);
app.use("/openhouses/:id/register", requireAuth);
app.route("/openhouses", openHouseRoutes);
app.route("/admin/openhouses", openHouseAdminRoutes);

app.route("/favorites", favoritesRoutes);

app.use("/*", serveStatic({ root: "./public" }));

app.onError((error, c) => {
	console.error(error);
	return c.json({ error: "Internal server error" }, 500);
});

export default app;