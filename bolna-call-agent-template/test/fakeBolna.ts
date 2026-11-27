// A fake Bolna API used as the Worker's outbound fetch handler in tests.
// The `/__test/*` routes let tests inspect and control it.
const placedCalls: unknown[] = [];
const executions = new Map<string, unknown>();
let failNextCall = false;

export async function fakeBolna(request: Request): Promise<Response> {
	const url = new URL(request.url);
	if (url.hostname !== "api.bolna.test") {
		return new Response("unexpected outbound request", { status: 500 });
	}

	if (url.pathname === "/__test/calls") return Response.json(placedCalls);
	if (url.pathname === "/__test/fail-next-call") {
		failNextCall = true;
		return Response.json({ ok: true });
	}
	const seed = url.pathname.match(/^\/__test\/executions\/(.+)$/);
	if (seed) {
		executions.set(seed[1], await request.json());
		return Response.json({ ok: true });
	}

	if (request.headers.get("Authorization") !== "Bearer test-bolna-key") {
		return Response.json({ message: "Access denied" }, { status: 401 });
	}
	if (url.pathname === "/call" && request.method === "POST") {
		if (failNextCall) {
			failNextCall = false;
			return Response.json(
				{
					message:
						"Trial accounts can only make calls to verified phone numbers.",
				},
				{ status: 400 },
			);
		}
		placedCalls.push(await request.json());
		return Response.json({
			message: "done",
			status: "queued",
			execution_id: `exec-${placedCalls.length}`,
		});
	}
	const execution = url.pathname.match(/^\/executions\/(.+)$/);
	if (execution && executions.has(execution[1])) {
		return Response.json(executions.get(execution[1]));
	}
	return Response.json({ message: "not found" }, { status: 404 });
}
