[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cloudflare/templates/tree/main/bolna-call-agent-template)

# Bolna Phone Call Agent

<!-- dash-content-start -->

Place outbound phone calls from a Cloudflare Agent. [Bolna](https://www.bolna.ai) runs the voice side of the call (telephony, speech to text, LLM, text to speech), and a Durable Object Agent built with the [Agents SDK](https://developers.cloudflare.com/agents/) handles the rest:

- `POST /calls` places a call through Bolna's [`POST /call`](https://www.bolna.ai/docs/api-reference/calls/make) API.
- Bolna's webhook sends status, transcript, summary, extracted data, and the recording URL back to the Worker. Each result is routed to the Agent instance that placed the call.
- Each Agent instance keeps its call history in [Agent state](https://developers.cloudflare.com/agents/api-reference/store-and-sync-state/), synced to connected clients over WebSockets.
- A [scheduled task](https://developers.cloudflare.com/agents/api-reference/schedule-tasks/) polls Bolna's execution API every minute if a webhook is missed.

<!-- dash-content-end -->

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local secrets file and fill in your values:

   ```bash
   cp .dev.vars.example .dev.vars
   ```

   | Secret           | Where to find it                                                                                                |
   | ---------------- | --------------------------------------------------------------------------------------------------------------- |
   | `BOLNA_API_KEY`  | [Bolna dashboard → Developers → API Keys](https://platform.bolna.ai/developers)                                 |
   | `BOLNA_AGENT_ID` | The ID of a Bolna voice agent that can make outbound calls, from [platform.bolna.ai](https://platform.bolna.ai) |
   | `APP_TOKEN`      | Any strong random value, for example `openssl rand -hex 32`. It protects `/calls` and the webhook               |

3. Start the Worker:

   ```bash
   npm run dev
   ```

   The status page at `http://localhost:8787` shows which secrets are missing.

4. Bolna must be able to reach the webhook. For local development, expose the Worker with a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/):

   ```bash
   cloudflared tunnel --url http://localhost:8787
   ```

5. In your Bolna agent's settings, set the webhook URL to:

   ```text
   https://<your-worker-or-tunnel>/bolna/webhook?token=<APP_TOKEN>
   ```

## Deploy

```bash
npx wrangler secret put BOLNA_API_KEY
npx wrangler secret put BOLNA_AGENT_ID
npx wrangler secret put APP_TOKEN
npm run deploy
```

Then point your Bolna agent's webhook at the deployed `workers.dev` URL as in step 5.

## Usage

Place a call. The `agent` query parameter names the Agent instance (for example one per customer or campaign), and `user_data` is passed to the Bolna agent's prompt:

```bash
curl -X POST "$WORKER_URL/calls?agent=demo" \
  -H "Authorization: Bearer $APP_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to": "+919876543210", "user_data": {"customer_name": "Asha"}}'
```

List the calls of an Agent instance, with their status, transcript, summary, and recording:

```bash
curl "$WORKER_URL/calls?agent=demo" -H "Authorization: Bearer $APP_TOKEN"
```

Put your follow-up logic (update a CRM, send a message, start a workflow) in `onCallCompleted` in [`src/agent.ts`](src/agent.ts).

Notes:

- `completed` is the final post-call event and carries the full result. A late `call-disconnected` event never overwrites it.
- If Bolna's `POST /call` response is lost (for example a gateway timeout), the call may still have been placed. The first webhook then creates the call record, so check the call list before retrying to avoid calling the same person twice.

## Testing

```bash
npm test
```

The tests run in the Workers runtime against a fake Bolna API.

## Learn more

- [Agents SDK](https://developers.cloudflare.com/agents/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Bolna API reference](https://www.bolna.ai/docs/api-reference/introduction)
