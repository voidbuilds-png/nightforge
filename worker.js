export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        return Response.json({ ok: true, database: "connected" });
      } catch {
        return Response.json(
          { ok: false, error: "Database connection failed" },
          { status: 503 }
        );
      }
    }

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return Response.json({ error: "API endpoint not found" }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  }
};
