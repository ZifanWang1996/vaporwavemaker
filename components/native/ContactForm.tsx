"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";

export default function ContactForm() {
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    submitting.current = true;
    setBusy(true);
    setStatus("Sending message…");
    try {
      const response = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      const result = await response.json();
      if (!response.ok || !result.id) throw new Error(result.error || "Your message couldn’t be sent. Try again shortly.");
      form.reset();
      setStatus("Message sent. We’ll reply to the email address you entered.");
    } catch (error) {
      setStatus(error instanceof Error && error.message.startsWith("Your message") ? error.message : "Your message couldn’t be sent. Try again shortly.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return <form className="panel contact-form" data-shipsite-contact action="/api/_site/contact" method="post" onSubmit={submit} aria-label="Support message">
    <label>Name <small>(optional)</small><input name="name" autoComplete="name" maxLength={120} /></label>
    <label>Reply email<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
    <label>Message<textarea name="message" rows={6} maxLength={4000} required /></label>
    <button className="button primary" disabled={busy} type="submit">{busy ? "Sending…" : "Send message"}</button>
    <div role="status">{status}</div>
  </form>;
}
