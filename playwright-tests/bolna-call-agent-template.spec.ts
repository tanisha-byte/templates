import { expect, test } from "./fixtures";

test.describe("Bolna Phone Call Agent Template", () => {
	test("renders the status page without exposing secrets", async ({
		page,
		templateUrl,
	}) => {
		const response = await page.goto(templateUrl);

		expect(response?.status()).toBe(200);
		await expect(
			page.getByRole("heading", { name: "Bolna Phone Call Agent" }),
		).toBeVisible();
		await expect(page.getByText("Ready to place calls.")).toBeVisible();
		await expect(page.locator("body")).not.toContainText("e2e-bolna-key");
	});

	test("reports a healthy configuration", async ({ request, templateUrl }) => {
		const response = await request.get(`${templateUrl}/health`);

		expect(response.status()).toBe(200);
		await expect(response.json()).resolves.toEqual({
			status: "ok",
			missing: [],
		});
	});

	test("rejects calls and webhooks without the app token", async ({
		request,
		templateUrl,
	}) => {
		const calls = await request.post(`${templateUrl}/calls?agent=e2e`, {
			data: { to: "+919876543210" },
		});
		expect(calls.status()).toBe(401);

		const webhook = await request.post(
			`${templateUrl}/bolna/webhook?token=wrong`,
			{ data: { id: "exec-1", status: "completed" } },
		);
		expect(webhook.status()).toBe(401);
	});
});
