import { getAgentByName, routeAgentRequest } from "agents";
import type { BolnaExecution } from "./agent";
import { missingConfig, statusPage } from "./statusPage";

export { BolnaCallAgent } from "./agent";

function unauthorized() {
	return Response.json({ error: "unauthorized" }, { status: 401 });
}

export default {
	async fetch(request, env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === "/") {
			return statusPage(env);
		}

		if (url.pathname === "/health") {
			const missing = missingConfig(env);
			return Response.json({
				status: missing.length === 0 ? "ok" : "missing_config",
				missing,
			});
		}

		// Bolna posts the execution payload here as the call progresses. Set the
		// Bolna agent's Webhook URL to https://<worker>/bolna/webhook?token=<APP_TOKEN>.
		if (url.pathname === "/bolna/webhook" && request.method === "POST") {
			if (!env.APP_TOKEN || url.searchParams.get("token") !== env.APP_TOKEN)
				return unauthorized();
			const execution = (await request.json()) as BolnaExecution;
			const agentName =
				execution.context_details?.recipient_data?.cf_agent_name;
			if (typeof agentName !== "string") {
				return Response.json({ ignored: true }, { status: 202 });
			}
			const agent = await getAgentByName(env.BolnaCallAgent, agentName);
			await agent.handleBolnaEvent(execution);
			return Response.json({ ok: true });
		}

		if (url.pathname === "/calls") {
			if (
				!env.APP_TOKEN ||
				request.headers.get("Authorization") !== `Bearer ${env.APP_TOKEN}`
			) {
				return unauthorized();
			}
			// Each Agent name is its own Durable Object with its own call history.
			const agent = await getAgentByName(
				env.BolnaCallAgent,
				url.searchParams.get("agent") ?? "default",
			);
			if (request.method === "POST") {
				const { to, user_data } = (await request.json()) as {
					to?: string;
					user_data?: Record<string, unknown>;
				};
				if (typeof to !== "string" || !to.startsWith("+")) {
					return Response.json(
						{ error: "`to` must be an E.164 phone number, e.g. +919876543210" },
						{ status: 400 },
					);
				}
				try {
					return Response.json(await agent.placeCall(to, user_data));
				} catch (error) {
					return Response.json(
						{ error: error instanceof Error ? error.message : String(error) },
						{ status: 502 },
					);
				}
			}
			return Response.json(await agent.listCalls());
		}

		return (
			(await routeAgentRequest(request, env)) ??
			Response.json({ error: "Not found." }, { status: 404 })
		);
	},
} satisfies ExportedHandler<Env>;
