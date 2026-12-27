"use client";
import { useEffect, useState } from 'react';

type Plan = { signed_in: boolean; plan: string; paid_until: string | null; cancel_at_period_end: boolean; limits: { batch_images_per_month: number; saved_layouts: number } };

export default function AccountBilling() {
  const [plan, setPlan] = useState<Plan>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/pay/plan', {signal: controller.signal}).then(response => {
      if (!response.ok) throw new Error();
      return response.json();
    }).then(setPlan).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  return <div className="panel account-panel">
    <div role="status">{failed ? 'Account details are temporarily unavailable.' : !plan ? 'Checking your plan…' : !plan.signed_in ? 'You’re not signed in. Single-cover export is free without an account.' : <>
      <strong>{plan.plan === 'series-year' ? 'Series annual' : plan.plan === 'series' ? 'Series monthly' : 'Free'} plan</strong>
      {plan.paid_until && <p>{plan.limits.saved_layouts} saved layouts · {plan.limits.batch_images_per_month} batch images per month</p>}
      {plan.paid_until && <p>Paid through <time dateTime={plan.paid_until}>{new Intl.DateTimeFormat('en-US', {dateStyle:'long', timeZone:'UTC'}).format(new Date(plan.paid_until))}</time>. {plan.cancel_at_period_end ? 'Renewal canceled; access continues through this date.' : 'No cancellation is recorded.'}</p>}
    </>}</div>
    <p><a data-shipsite-billing-portal href="/api/pay/portal">Manage or cancel subscription</a></p>
  </div>;
}
