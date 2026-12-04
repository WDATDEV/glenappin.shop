"use server";

type NewsletterState = { ok: true } | { ok: false; code: "INVALID_EMAIL"; message: string };

export async function subscribeNewsletter(
  _previous: NewsletterState | null,
  formData: FormData,
): Promise<NewsletterState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email.includes("@")) {
    return { ok: false, code: "INVALID_EMAIL", message: "Enter an email address." };
  }
  console.info({ newsletter: email });
  return { ok: true };
}
