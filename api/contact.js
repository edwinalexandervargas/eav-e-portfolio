// POST /api/contact: checks the contact form, then emails it to me through Resend.
// Vercel turns every file in /api into a server function.

const TO = "edwin@edwinvargas.dev";
const FROM = "Portfolio contact form <contact@edwinvargas.dev>";
const LIMITS = { name: 100, email: 254, message: 5000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value) => (typeof value === "string" ? value.trim() : "");
const fail = (status, error) => Response.json({ error }, { status });

export async function POST(request) {
  // 1. Read the form data
  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Invalid request.");
  }

  // 2. Honeypot: people can't see this field, so only bots fill it in.
  //    Pretend it worked, so the bot has no reason to try again.
  if (clean(body?.leave_blank)) return Response.json({ ok: true });

  // 3. Validate. The browser checks too, but anyone can skip the browser.
  const name = clean(body?.name).replace(/\s+/g, " ");
  const email = clean(body?.email);
  const message = clean(body?.message);

  if (!name || !message || !EMAIL_PATTERN.test(email)) {
    return fail(400, "Please fill in your name, a valid email and a message.");
  }
  if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) {
    return fail(400, "That message is too long.");
  }

  // 4. Send it
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY is not set");
    return fail(500, "Something went wrong.");
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email, // hitting Reply answers the visitor
        subject: `Portfolio message from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Resend ${response.status}: ${await response.text()}`);
  } catch (error) {
    console.error("Contact email failed:", error);
    return fail(502, "Something went wrong.");
  }

  return Response.json({ ok: true });
}
