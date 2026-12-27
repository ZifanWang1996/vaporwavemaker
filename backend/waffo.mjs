import contract from '../lib/pricing-contract.json';
import { Environment, WaffoPancake, verifyWebhook } from '@waffo/pancake-ts';
import { json, session } from './plan.mjs';
import { isNavigation, redirect, unavailable } from './payment-response.mjs';

const isPreview = env => env.SHIPSITE_ENVIRONMENT === 'preview';
const productFor = (env, tier) => tier === 'series' ? env.WAFFO_TEST_SERIES_PRODUCT : tier === 'series-year' ? env.WAFFO_TEST_ANNUAL_PRODUCT : undefined;

export async function paymentStatus(request, env) {
  const preview = isPreview(env);
  const keysBound = preview && Boolean(env.PAYMENT_TEST_MERCHANT_ID && env.PAYMENT_TEST_PRIVATE_KEY);
  const connected = keysBound && Boolean(productFor(env, 'series') && productFor(env, 'series-year'));
  const checkoutReady = connected && Boolean(await session(request, env).catch(() => null));
  return Response.json({ keysBound, mode: preview ? 'test' : 'live', checkoutReady }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function portal(request, env) {
  if (!['GET', 'HEAD'].includes(request.method)) return json({ error: 'method_not_allowed' }, 405);
  const unavailablePortal = () => unavailable(request, 'billing_portal_unavailable', '/account/?status=billing-unavailable');
  try {
    const user = await session(request, env);
    if (!user) return unavailable(request, 'sign_in_required', '/login/', 401);
    if (!isPreview(env) || !env.WAFFO_TEST_STORE_ID || !env.PAYMENT_TEST_MERCHANT_ID || !env.PAYMENT_TEST_PRIVATE_KEY) return unavailablePortal();
    const subscription = await env.DB.prepare('SELECT 1 FROM waffo_checkouts WHERE user_id = ? AND subscription_id IS NOT NULL LIMIT 1').bind(user).first();
    if (!subscription) return unavailable(request, 'subscription_not_found', '/account/?status=no-subscription', 404);
    const client = new WaffoPancake({ merchantId: env.PAYMENT_TEST_MERCHANT_ID, privateKey: env.PAYMENT_TEST_PRIVATE_KEY, environment: Environment.Test, baseUrl: env.WAFFO_BASE_URL || 'https://api.waffo.ai' });
    const { portalUrl } = await client.auth.createCustomerPortalLink({ storeId: env.WAFFO_TEST_STORE_ID, buyerIdentity: user });
    const target = new URL(portalUrl);
    if (target.protocol !== 'https:' || target.host !== 'pancake.waffo.ai' || target.username || target.password) return unavailablePortal();
    return redirect(target.href);
  } catch {
    return unavailablePortal();
  }
}

export async function checkout(request, env) {
  if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
  const url = new URL(request.url);
  const tier = url.searchParams.get('plan');
  if (tier !== 'series' && tier !== 'series-year') return unavailable(request, 'invalid_plan', '/pricing/?status=invalid_plan', 400);
  const failure = (reason, status = reason) => unavailable(request, reason, `/pricing/?status=${status}&plan=${tier}`);
  const blocked = () => failure('checkout_unavailable', 'retry');
  if (!isPreview(env)) return failure('checkout_unavailable', 'unavailable');
  if (!env.PAYMENT_TEST_MERCHANT_ID || !env.PAYMENT_TEST_PRIVATE_KEY) return failure('api_key_missing');
  const productId = productFor(env, tier);
  if (!productId) return failure('sandbox_product_missing');
  try {
    const user = await session(request, env);
    if (!user) return unavailable(request, 'sign_in_required', `/login/?plan=${tier}`, 401);
    const order = crypto.randomUUID();
    const client = new WaffoPancake({ merchantId: env.PAYMENT_TEST_MERCHANT_ID, privateKey: env.PAYMENT_TEST_PRIVATE_KEY, environment: Environment.Test, baseUrl: env.WAFFO_BASE_URL || 'https://api.waffo.ai' });
    await env.DB.prepare('INSERT INTO waffo_checkouts (id,user_id,tier,product_id,created_at) VALUES (?,?,?,?,?)').bind(order,user,tier,productId,Date.now()).run();
    const result = await client.checkout.authenticated.create({ productId, currency: 'USD', buyerIdentity: user, orderMerchantExternalId: order, successUrl: `${url.origin}/account/?status=returned` });
    const target = new URL(result.checkoutUrl);
    // This is a browser destination returned by Waffo, not an API endpoint.
    if (target.protocol !== 'https:' || !['pancake.waffo.ai', 'api.waffo.ai'].includes(target.host) || target.username || target.password) return blocked();
    return isNavigation(request) ? redirect(target.href) : json({ url: target.href });
  } catch {
    return blocked();
  }
}

export async function webhook(request, env) {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  if (!isPreview(env)) return json({ error: 'checkout_unavailable' }, 503);
  const signature = request.headers.get('x-waffo-signature');
  if (!signature) return json({ error: 'invalid_signature' }, 400);
  let event;
  try {
    event = verifyWebhook(await request.text(), signature, { environment: Environment.Test });
  } catch {
    return json({ error: 'invalid_signature' }, 400);
  }
  return applyVerifiedEvent(event, env);
}

async function applyVerifiedEvent(event, env) {
  const payment = event.type === 'subscription.payment_succeeded';
  const period = ['subscription.activated', 'subscription.renewed', 'subscription.recovered'].includes(event.type);
  if (!payment && !period) return json({ received: true });
  const d = event.data;
  if (!event.id || !d?.orderId) return json({ error: 'invalid_event' }, 400);
  try {
    const { results: orders } = await env.DB.prepare(`SELECT * FROM waffo_checkouts WHERE id = ? OR subscription_id = ?`).bind(d.orderMerchantExternalId || '', d.orderId).all();
    if (!orders.length) return json({ received: true });
    const [order] = orders;
    if (orders.length !== 1 || (d.orderMerchantExternalId && d.orderMerchantExternalId !== order.id) ||
        (order.subscription_id && order.subscription_id !== d.orderId) || order.product_id !== d.productId) {
      return json({ error: 'order_mismatch' }, 400);
    }
    const tier = contract.tiers.find(tier => tier.id === order.tier && tier.checkout === 'enabled');
    if (!tier) return json({ error: 'invalid_plan' }, 400);
    const paid = Date.parse(d.paymentTimestamp);
    const start = Date.parse(d.currentPeriodStart), end = Date.parse(d.currentPeriodEnd);
    if (payment && (!d.paymentId || !Number.isFinite(paid) || d.paymentStatus !== 'succeeded' || d.currency !== 'USD' ||
        ![tier.price_usd, tier.intro_offer?.price_usd].filter(amount => amount !== undefined).includes(Number(d.amount)))) return json({ error: 'invalid_payment' }, 400);
    if (period && (!Number.isFinite(start) || !Number.isFinite(end) || start >= end ||
        d.billingPeriod !== (tier.billing_period === 'month' ? 'monthly' : 'yearly'))) return json({ error: 'invalid_period' }, 400);
    const db = env.DB;
    await db.batch([
      db.prepare('UPDATE waffo_checkouts SET subscription_id = ? WHERE id = ? AND subscription_id IS NULL').bind(d.orderId, order.id),
      db.prepare(`INSERT OR IGNORE INTO waffo_evidence (event_id,checkout_id,payment_id,paid_at,period_start,period_end)
        SELECT ?,?,?,?,?,? FROM waffo_checkouts WHERE id = ? AND subscription_id = ?`).bind(event.id,order.id,payment ? d.paymentId : null,payment ? paid : null,period ? start : null,period ? end : null,order.id,d.orderId),
      db.prepare(`INSERT OR IGNORE INTO waffo_payments (payment_id,event_id,checkout_id,paid_until)
        SELECT p.payment_id,p.event_id,p.checkout_id,s.period_end FROM waffo_evidence p JOIN waffo_evidence s ON s.checkout_id = p.checkout_id
        WHERE p.checkout_id = ? AND p.paid_at >= s.period_start AND p.paid_at < s.period_end ORDER BY s.period_end`).bind(order.id),
      db.prepare(`INSERT INTO entitlements (user_id,plan,paid_until,cancel_at_period_end)
        SELECT c.user_id,c.tier,MAX(p.paid_until),0 FROM waffo_payments p JOIN waffo_checkouts c ON c.id = p.checkout_id
        WHERE c.id = ? AND c.subscription_id = ? AND p.paid_until > ? GROUP BY c.id
        ON CONFLICT(user_id) DO UPDATE SET plan=excluded.plan,paid_until=excluded.paid_until,cancel_at_period_end=0
        WHERE excluded.paid_until > entitlements.paid_until`).bind(order.id,d.orderId,Date.now()),
    ]);
    return json({ received: true });
  } catch {
    return json({ error: 'payment_reconciliation_unavailable' }, 503);
  }
}
