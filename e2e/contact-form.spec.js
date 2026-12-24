import { expect, test } from "@playwright/test";

// The real /api/contact only runs on Vercel, so these tests stand in for it.
// No emails are sent.
async function openForm(page, { status = 200, body = { ok: true } } = {}) {
  const sent = [];
  await page.route("**/api/contact", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status, json: body });
  });
  await page.goto("/#contact");
  return sent;
}

const nameBox = (page) => page.getByLabel("Name", { exact: true });
const emailBox = (page) => page.getByLabel("Email", { exact: true });
const messageBox = (page) => page.getByLabel("Message", { exact: true });
const sendButton = (page) => page.getByRole("button", { name: "Send message" });

async function fillForm(page, { email = "maria@example.com" } = {}) {
  await nameBox(page).fill("Maria Lopez");
  await emailBox(page).fill(email);
  await messageBox(page).fill("Are you open to a frontend role?");
}

const FIELD_ERROR = "Please fill in your name, a valid email and a message.";

test("an empty form shows an error and sends nothing", async ({ page }) => {
  const sent = await openForm(page);
  await sendButton(page).click();

  await expect(page.getByText(FIELD_ERROR)).toBeVisible();
  await expect(nameBox(page)).toBeFocused();
  expect(sent).toHaveLength(0);
});

test("an invalid email shows an error and sends nothing", async ({ page }) => {
  const sent = await openForm(page);
  await fillForm(page, { email: "maria@" });
  await sendButton(page).click();

  await expect(page.getByText(FIELD_ERROR)).toBeVisible();
  await expect(emailBox(page)).toBeFocused();
  expect(sent).toHaveLength(0);
});

test("a good message is sent once, says so and clears the form", async ({ page }) => {
  const sent = await openForm(page);
  await fillForm(page);
  await sendButton(page).click();

  await expect(page.getByRole("button", { name: "Message Sent!" })).toBeVisible();
  await expect(nameBox(page)).toHaveValue("");
  await expect(messageBox(page)).toHaveValue("");
  expect(sent).toEqual([
    {
      name: "Maria Lopez",
      email: "maria@example.com",
      message: "Are you open to a frontend role?",
      leave_blank: "",
    },
  ]);
});

test("if sending fails, it shows my email and keeps what they typed", async ({ page }) => {
  await openForm(page, { status: 502, body: { error: "Something went wrong." } });
  await fillForm(page);
  await sendButton(page).click();

  await expect(page.getByText(/email me directly at edwin@edwinvargas\.dev/)).toBeVisible();
  await expect(nameBox(page)).toHaveValue("Maria Lopez");
  await expect(emailBox(page)).toHaveValue("maria@example.com");
  await expect(messageBox(page)).toHaveValue("Are you open to a frontend role?");
  await expect(sendButton(page)).toBeEnabled();
});
