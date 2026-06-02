/** @type {import('@vercel/node').VercelRequest} */
// Catch-all serverless function: adapts Vercel Node.js req/res to the
// TanStack Start WinterCG fetch handler built at dist/server/server.js.

export default async function handler(req, res) {
  const { default: app } = await import("../dist/server/server.js");

  const protocol = String(req.headers["x-forwarded-proto"] || "https")
    .split(",")[0]
    .trim();
  const host = req.headers.host;
  const url = new URL(req.url, `${protocol}://${host}`);

  const headers = {};
  for (const [key, val] of Object.entries(req.headers)) {
    if (val !== undefined) headers[key] = Array.isArray(val) ? val.join(", ") : val;
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const request = new Request(url.toString(), {
    method: req.method,
    headers,
    ...(hasBody ? { body: req, duplex: "half" } : {}),
  });

  const response = await app.fetch(request, {}, {});

  res.status(response.status);
  for (const [key, value] of response.headers) {
    res.setHeader(key, value);
  }
  res.end(Buffer.from(await response.arrayBuffer()));
}
