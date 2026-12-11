# Week 5 subscriptions and pricing QA

## Scope

The existing mock pricing flow remains the default. With `NEXT_PUBLIC_USE_API=true`, `/pricing` uses the shared adult API session held in memory and the real `plans` / `subscriptions` endpoints. The connected interface, empty states, authentication, offline errors, code redemption, and test checkout explanations have English, Russian, and Kyrgyz copy. No bearer token, password, or grant code is written to browser storage.

An account without a subscription is Free: `GET /subscriptions/me` returns a contract-shaped `404 NOT_FOUND`, and upgrade options return `currentPlan: null`. There is no synthetic zero-price `Plan`; the frozen contract requires a positive price.

## Payment boundary

This is an explicit local payment stub, not a FinansLine integration or a paid checkout. Checkout is enabled only when `PAYMENT_STUB_ENABLED=true`, a sufficiently long `PAYMENT_STUB_SECRET` is configured, and `NODE_ENV` is not `production`. The server validates the return origin using `PAYMENT_RETURN_ORIGINS`; the pricing client also accepts only its own `/pricing` stub redirect.

`POST /subscriptions/checkout` creates an actor/subscriber/plan-scoped intent that expires after 15 minutes. Following its redirect does not activate a subscription. The UI clearly labels test amounts and the absence of a real charge. The server does not accept a browser-selected paid status.

The local stub webhook protocol is:

```json
{
  "provider": "finansline",
  "type": "checkout.stub.confirmed",
  "raw": {
    "eventId": "unique-local-event",
    "checkoutIntentId": "00000000-0000-4000-8000-000000000001"
  }
}
```

`raw` accepts exactly these two fields. Send `x-stub-timestamp` as Unix seconds and `x-stub-signature` as `sha256=<lowercase hex HMAC>`. The HMAC-SHA256 input is `timestamp + "." + canonicalStubJson(validatedEvent)`, using the configured server secret. Canonical JSON sorts object keys recursively, preserves array order, and uses JSON primitive encoding. The timestamp must be within five minutes. `apps/api/src/modules/subscriptions/stub-signature.ts` is the protocol implementation; this is not a claim about the real provider's signature format.

A correctly signed event can create only a local `trialing` subscription of at most seven days. Its payment ledger has amount `0.00` and status `stub_confirmed`. It cannot overwrite active paid/manual access. Provider/event identity and the canonical request hash are persisted under transaction locks: exact replay has no extra effect; a changed payload with the same identity is rejected. A moved deputy cannot confirm a checkout for the former school.

`POST /subscriptions/redeem` accepts only configured, unexpired 100% grant codes. Partial discounts do not grant free access. Subscriber and coupon row locks, redemption uniqueness, and the counter update share one transaction. Codes are not echoed in audit metadata.

## Automated verification

- API subscription rule unit tests: 5 passed.
- API complete unit suite at this checkpoint: 375 passed, 34 suites, including the separate OAuth checks.
- Web complete test suite at this checkpoint: 83 passed, including 6 pricing cases.
- Web typecheck: passed.
- API typecheck: passed.
- Biome on the owned subscription/pricing sources: passed.
- Real PostgreSQL/Redis HTTP suite: all 9 cases passed using the isolated database/queue runner after its successful migration pass. The unrelated bootstrap injection issue found during the initial attempt was corrected by its owner.

Commands:

```sh
pnpm --filter @linooks/api exec jest --runInBand
pnpm --filter @linooks/api test:integration --testPathPattern=subscriptions.integration-spec
pnpm --filter @linooks/web typecheck
pnpm --filter @linooks/web test
```

The HTTP suite uses a temporary PostgreSQL database, Redis DB 15, a unique queue namespace, and synthetic users/plans/grants. It covers public paid-plan DTOs, Free semantics, 401/403, subscriber scope, safe return URLs, expiring intent persistence, unsigned/stale/production-disabled events, concurrent first confirmation and replay, altered event identity, expired intents, full grants, concurrent final grant redemption, and deputy membership changes. It cleans up its synthetic rows and sessions.

## Visual verification

Native browser screenshots and responsive interaction checks are handled by the root agent after the integrated build. This report does not claim browser completion or a captured after image.
