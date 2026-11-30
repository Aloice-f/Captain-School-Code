// Vercel Serverless Function: secure same-origin proxy to Judge0 CE.
// The browser never calls Judge0 directly, avoiding browser-side CORS issues.
const JUDGE0_URL = "https://ce.judge0.com";
const ALLOWED_LANGUAGE_IDS = new Set([71, 62, 54, 50, 51, 68, 60, 73, 72, 74, 78, 46]);
const MAX_SOURCE_LENGTH = 20000;
const MAX_STDIN_LENGTH = 5000;

// Lightweight best-effort per-instance throttling. For large public deployments,
// use a shared rate limiter (e.g. Vercel KV/Redis) and your own authenticated Judge0.
const recentRequests = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const cutoff = now - 60_000;
  const times = (recentRequests.get(ip) || []).filter(t => t > cutoff);
  if (times.length >= 12) return true;
  times.push(now);
  recentRequests.set(ip, times);
  return false;
}
function send(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.json(body);
}

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return res.status(204).end();
  }

  if (req.method === "GET" && !req.query.token) {
    return send(res, 200, { ok: true, service: "Captain School Code runner API" });
  }

  if (req.method === "POST") {
    const origin = req.headers.origin;
    const host = req.headers.host;
    // Reject cross-site browser submissions. Non-browser clients without Origin are
    // also rejected; this endpoint is intended to be called by the website itself.
    if (!origin || !host || new URL(origin).host !== host) {
      return send(res, 403, { error: "Request origin not allowed." });
    }

    const ip = (req.headers["x-forwarded-for"] || "unknown").split(",")[0].trim();
    if (rateLimited(ip)) {
      return send(res, 429, { error: "Too many runs. Please wait one minute and try again." });
    }

    const body = req.body || {};
    const language_id = Number(body.language_id);
    const source_code = body.source_code;
    const stdin = body.stdin == null ? "" : String(body.stdin);

    if (!ALLOWED_LANGUAGE_IDS.has(language_id)) {
      return send(res, 400, { error: "Unsupported language selection." });
    }
    if (typeof source_code !== "string" || !source_code.trim()) {
      return send(res, 400, { error: "Please enter some code before running it." });
    }
    if (source_code.length > MAX_SOURCE_LENGTH || stdin.length > MAX_STDIN_LENGTH) {
      return send(res, 413, { error: "Code or program input is too long. Please shorten it and try again." });
    }

    try {
      const upstream = await fetch(
        JUDGE0_URL + "/submissions?base64_encoded=false&wait=false",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language_id,
            source_code,
            stdin,
            cpu_time_limit: 2,
            wall_time_limit: 5,
            memory_limit: 128000
          }),
          signal: AbortSignal.timeout(15000)
        }
      );
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return send(res, upstream.status, {
          error: data.error || data.message || "The code execution service rejected the submission."
        });
      }
      if (!data.token) return send(res, 502, { error: "The execution service did not return a job token." });
      return send(res, 200, { token: data.token });
    } catch (error) {
      console.error("Judge0 submission error:", error);
      return send(res, 502, { error: "Could not reach the code execution service. Please try again shortly." });
    }
  }

  if (req.method === "GET" && req.query.token) {
    const token = String(req.query.token);
    if (!/^[a-f0-9-]{20,80}$/i.test(token)) {
      return send(res, 400, { error: "Invalid execution token." });
    }
    try {
      const upstream = await fetch(
        JUDGE0_URL + "/submissions/" + encodeURIComponent(token) +
          "?base64_encoded=false&fields=stdout,stderr,compile_output,message,status,time,memory",
        { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(10000) }
      );
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return send(res, upstream.status, {
          error: data.error || data.message || "Could not retrieve the execution result."
        });
      }
      return send(res, 200, data);
    } catch (error) {
      console.error("Judge0 result error:", error);
      return send(res, 502, { error: "Could not retrieve the execution result. Please try again." });
    }
  }

  res.setHeader("Allow", "GET, POST, OPTIONS");
  return send(res, 405, { error: "Method not allowed." });
};
