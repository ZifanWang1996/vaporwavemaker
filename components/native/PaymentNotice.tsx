"use client";

import { useEffect, useState } from "react";

const notices = {
  unavailable: "Waffo test checkout is available only on the preview site.",
  api_key_missing: "Waffo test checkout is not connected: the preview is missing sandbox merchant credentials.",
  sandbox_product_missing: "The selected Series plan is not linked to a Waffo sandbox product on this preview.",
  invalid_plan: "Choose a valid Series plan to open test checkout.",
  retry: "We could not open checkout. No payment was taken here. Please try again.",
  returned: "Back from sandbox checkout. Access changes only after we receive confirmation from Waffo. Refresh your account to check your plan.",
  login: "Sign in to connect the selected Series plan to your account.",
  google: "Google sign-in is not connected yet. You can return to pricing or make a free cover without an account.",
};

export default function PaymentNotice({ page }: { page: "pricing" | "login" | "account" }) {
  const [query, setQuery] = useState({ status: "", plan: "" });
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery({ status: params.get("status") ?? "", plan: params.get("plan") ?? "" });
  }, []);
  const plan = query.plan === "series" || query.plan === "series-year" ? query.plan : "";
  const status = query.status;
  const key = page === "pricing" && (status === "retry" || status === "unavailable" || status === "api_key_missing" || status === "sandbox_product_missing" || status === "invalid_plan") ? status
    : page === "account" && query.status === "returned" ? "returned"
    : page === "login" && query.status === "unavailable" ? "google"
    : page === "login" && plan ? "login" : null;
  if (!key) return null;
  return <aside className="panel account-panel">
    <p role="status">{notices[key]}{plan && page === "login" ? ` Selected: ${plan === "series-year" ? "annual Series" : "monthly Series"}.` : ""}</p>
    {page === "login" && <a href="/pricing/">Back to pricing</a>}
    {page === "account" && <a href="/#tool">Back to the editor</a>}
  </aside>;
}
