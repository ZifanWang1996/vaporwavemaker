"use client";
import { useEffect, useState } from 'react';
import contract from '../../lib/pricing-contract.json';

export default function SeriesOffer() {
  const [yearly, setYearly] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  const id = yearly ? 'series-year' : 'series';
  const tier = contract.tiers.find(t => t.id === id)!;
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/pay/status', { signal: controller.signal, cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(status => setReady(status?.checkoutReady === true))
      .catch(() => { if (!controller.signal.aborted) setReady(false); });
    return () => controller.abort();
  }, []);
  return <article className="panel plan">
    <small className="eyebrow">For recurring releases</small><h3>Series</h3>
    <label className="billing-cycle">Billing cycle
      <select value={yearly ? 'year' : 'month'} onChange={e => setYearly(e.target.value === 'year')}>
        <option value="month">Monthly</option><option value="year">Yearly</option>
      </select>
    </label>
    <div aria-live="polite">
      <p className="plan-price">${tier.intro_offer?.price_usd ?? tier.price_usd}{yearly ? ' for the first year' : ' for the eligible first month'}</p>
      <p>{yearly ? `Renews at $${tier.price_usd} yearly.` : `Renews at $${tier.price_usd}/month. Returning customers pay $${tier.price_usd} from the first month.`}</p>
      {yearly && <p>Equivalent to ${tier.price_usd / 12}/month.</p>}
    </div>
    <ul>{tier.entitlements.map(item => <li key={item}>{item}</li>)}</ul>
    {ready ? <a className="button primary" href={`/api/pay/checkout?plan=${id}`} data-shipsite-checkout data-product={id}>Get {yearly ? 'yearly' : 'monthly'} Series</a> :
      <p role="status">{ready === null ? 'Checking checkout availability…' : 'Series checkout is not available right now.'}</p>}
  </article>;
}
