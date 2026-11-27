const REQUIRED_SECRETS = [
	"BOLNA_API_KEY",
	"BOLNA_AGENT_ID",
	"APP_TOKEN",
] as const;

export function missingConfig(env: Env): string[] {
	return REQUIRED_SECRETS.filter((name) => !env[name]);
}

// Shows whether the Worker is configured without ever printing secret values.
export function statusPage(env: Env): Response {
	const missing = missingConfig(env);
	const rows = REQUIRED_SECRETS.map(
		(name) =>
			`<li><code>${name}</code> <span class="${missing.includes(name) ? "missing" : "ok"}">${missing.includes(name) ? "missing" : "set"}</span></li>`,
	).join("");
	const summary =
		missing.length === 0
			? "Ready to place calls."
			: "Set the missing secrets with <code>npx wrangler secret put &lt;NAME&gt;</code> and redeploy.";

	return new Response(
		`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Bolna Phone Call Agent</title>
  <style>
    :root { font-family: ui-sans-serif, system-ui, sans-serif; color: #1f2328; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f6f7f9; }
    main { width: min(44rem, calc(100% - 2rem)); padding: 2.5rem; border-radius: 1rem; background: #fff; box-shadow: 0 1rem 3rem rgb(0 0 0 / 8%); }
    h1 { margin-top: 0; }
    code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    pre { padding: 1rem; overflow-x: auto; border-radius: .5rem; background: #f3f4f6; }
    ul { padding-left: 1.2rem; }
    .ok { color: #1a7f37; font-weight: 600; }
    .missing { color: #cf222e; font-weight: 600; }
  </style>
</head>
<body>
  <main>
    <h1>Bolna Phone Call Agent</h1>
    <p>A Durable Object Agent that places phone calls through Bolna and stores each call's status, transcript, summary and recording from Bolna webhooks.</p>
    <h2>Configuration</h2>
    <ul>${rows}</ul>
    <p>${summary}</p>
    <h2>Place a call</h2>
    <pre>curl -X POST "$WORKER_URL/calls?agent=demo" \\
  -H "Authorization: Bearer $APP_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"to": "+919876543210"}'</pre>
    <p>Set your Bolna agent's webhook URL to <code>/bolna/webhook?token=&lt;APP_TOKEN&gt;</code> on this Worker.</p>
  </main>
</body>
</html>`,
		{
			headers: {
				"cache-control": "no-store",
				"content-type": "text/html; charset=utf-8",
			},
		},
	);
}
