import contract from '../../lib/pricing-contract.json';

export default function SeriesOffer() {
  const monthly = contract.tiers.find(t => t.id === 'series')!;
  const annual = contract.tiers.find(t => t.id === 'series-year')!;
  return <article className="panel plan">
    <small className="eyebrow">For recurring releases · Coming soon</small><h3>Series</h3>
    <p>Series checkout is not available right now. Account access and payments are not connected yet.</p>
    <fieldset disabled><legend>Billing cycle</legend>
      {[monthly, annual].map(tier => {
        const yearly = tier.id === 'series-year';
        return <div key={tier.id}>
          <label><input type="radio" name="cycle" value={tier.id} /> {yearly ? 'Yearly' : 'Monthly'}</label>
          <p className="plan-price">{!yearly && <><s>${tier.price_usd}</s> </>}${tier.intro_offer?.price_usd ?? tier.price_usd}{yearly ? ' for the first year' : ' for the eligible first month'}</p>
          <p>{yearly ? `Renews at $${tier.price_usd} yearly.` : `Renews at $${tier.price_usd}/month. Returning customers pay $${tier.price_usd} from the first month.`}</p>
          {yearly && <p>Equivalent to ${tier.price_usd / 12}/month.</p>}
        </div>;
      })}
    </fieldset>
    <ul>{monthly.entitlements.map(item => <li key={item}>{item}</li>)}</ul>
  </article>;
}
