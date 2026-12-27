# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-04 · Maker chose build: Restore a marked inert Google status/control when disconnected, and ready OAuth when configured; keep Cover ungated and Pricing honestly unavailable until auth — why: Live public preview confirms both native roots and both Earthrise attributes are already in the served Home HTML, contradicting the example finding on the current preview. But sign_in_ready=false and Waffo test keysBound=true/checkoutReady= (from run_f31c1e12-bc9-infra-qa)
- 2026-12-04 · Maker chose build: Restore one canonical approved pricing contract in the exact inputs of the deployed validator and runtime (trace the $10 substitution/duplicate source, include — why: QA source t1.14 shows the actual Series root is returned only when entitled; the files exist, but the guest deployment hides the real tool and exposes hardcoded buy/sign-in links. The previous repair proved a signed-in ZIP, not guest discov (from run_f543f058-a32-infra-qa)
- 2026-11-29 · Maker chose build: On the same candidate commit, fix the actual CoverEditor output/controls semantics at components/native/CoverEditor.tsx:170 (use an appropriate named region/gro — why: The final candidate failed code admission and free-first policy before deployment; no preview exists to recheck. The named div and live controls are implementation defects. For Series, both engineer reports found a signed-out 401 and a succ (from run_d8406764-6bf)
- 2026-11-29 · Maker chose build: Wire the native Cover and Series client roots to the registered capability and operation runners and to their actual visitor actions—no marker-only panel or QA — why: The approved PRD and frozen samples already specify the missing jobs. Manual Chromium and phone WebKit runs reopened pixel-matching PNGs, so preserve the working local renderer and distinctive square-first proof; the exported roots, discove (from run_3464cfc3-1bc-qa)

## Open issues
- 2026-12-04 · QA keeps finding: commerce:site-payment-unwired:series:/pricing/ — the pricing page sells the "series" plan but has no checkout link for it: give that plan's call to action <a href="/api/pay/checkout?plan=series" data-sh — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 5×] (from run_f31c1e12-bc9-infra-qa)
- 2026-12-04 · QA keeps finding: product-readiness: runtime requires auth but no data-shipsite-google-login control was exported — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_f31c1e12-bc9-infra-qa)
- 2026-12-04 · QA keeps finding: product-readiness: runtime requires billing but no data-shipsite-checkout control was exported — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_f31c1e12-bc9-infra-qa)
- 2026-12-04 · QA keeps finding: route-1:jtbd-e2e-failed:cover,series:series:sample:one-release:acceptance_failed:series:one-release: download: pressing "Verify and export ZIP" saved no file within 15 s (no <a download>, blob or data U — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f31c1e12-bc9-infra-qa)
- 2026-12-04 · QA keeps finding: monetization:contract-invalid:contract_violation: tier "series" does not clear the margin floor: $6.00 a month − $10.00 estimated cost per active user leaves a -66.7% gross margin, below the 50% gross-m — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_f31c1e12-bc9-infra-qa)
- 2026-12-04 · QA keeps finding [tool.cover.example-markup]: qa-agent:/: [launch tool] [done D13] The working Earthrise example and its credit are not marked as required. The standard example run cannot discover either one on the Cover — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f31c1e12-bc9-infra-qa)
- 2026-12-04 · QA keeps finding: tool-spec-unmounted:series:the plan declares this tool but no route renders a [data-capability="series"] surface; author it on its route — never drop a declared tool — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f543f058-a32-infra-qa)
- 2026-12-04 · QA keeps finding: site-outcome:checkout-manage-missing: the site sells a subscription and its pricing page offers no way to manage or cancel it, on the page or in its menus (a control marked data-shipsite-billing-portal  — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_f543f058-a32-infra-qa)
- 2026-12-04 · QA keeps finding [page.login.job]: qa-agent:/login/: [launch sign-in] [done D05] The login page is hardcoded to “Sign-in is coming soon.” There is no sign-in control or auth handler to enable when the owner supplies the  — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f543f058-a32-infra-qa)
- 2026-12-04 · QA keeps finding [page.pricing.job]: qa-agent:/pricing/: [launch payment] [done D03] There is no paid-plan action to carry a signed-out visitor's chosen term into sign-in. Only “Make a free cover” is actionable. Connecti — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_f543f058-a32-infra-qa)
- 2026-12-04 · QA keeps finding: real-use-run:series: no tool surface [data-capability="series"] on /, in WebKit — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_f543f058-a32-infra-qa)
- 2026-11-29 · QA keeps finding: site-outcome:payment-webhook: POST /api/pay/webhook answered 405; the site sells, and its Worker takes the provider's webhook there (verify the signature with the endpoint's signing secret (STRIPE_WEBHO — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_211a4675-af5-infra-qa)
- 2026-11-29 · QA keeps finding: real-use-run:cover: nothing came back 275.8 s after the start with water-lilies.jpg (6.2 MB), in Chromium — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_211a4675-af5-infra-qa)
- 2026-11-29 · QA keeps finding: route-1:unlabeled-controls:5 — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_1a2ec890-ed3-infra-qa)
- 2026-11-29 · QA keeps finding: jtbd-e2e:no-tool-route-completed-a-real-browser-action — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_1a2ec890-ed3-infra-qa)

## Lessons
- 2026-12-04 · 缺少登录或收款配置时，首页仍保留真实的 Series 工作区并说明不可用，隐藏购买及登录操作；接通后用同一个工作区和隔离的有效订阅跑 ZIP，另测匿名请求被拒绝。 — why: 预览把 Series 的工具根节点放进了仅订阅者可见的分支，访客和 WebKit 都找不到入口；保留工作区不等于放开付费权限。 (from run_f543f058-a32-infra-qa)
- 2026-11-27 · 手机选图后先放方形预览与导出，再放排字及微调。 — why: 首屏实绘将文字输入放在画布之前，导致作者选图后仍需往下寻找自己的封面。 (from run_8914025b-fab-design)
