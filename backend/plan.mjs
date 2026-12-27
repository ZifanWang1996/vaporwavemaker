import contract from "../lib/pricing-contract.json";
export const plans = Object.fromEntries(contract.tiers.map(({id,limits}) => [id,{limits}]));
export const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
export async function session(req,env){const token=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-vwm=([\da-f]{64})(?:;|$)/)?.[1];if(!token)return null;return env.DB.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').bind(await hash(token),Date.now()).first('user_id')}
export async function getPlan(req,env){const user=await session(req,env);const sub=user&&await env.DB.prepare('SELECT plan,paid_until,cancel_at_period_end FROM entitlements WHERE user_id=? AND paid_until>?').bind(user,Date.now()).first();const plan=sub?.plan||'free';return json({signed_in:!!user,plan,limits:plans[plan].limits,plans,paid_until:sub?new Date(sub.paid_until).toISOString():null,cancel_at_period_end:!!sub?.cancel_at_period_end});}
