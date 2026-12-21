# famby-shop: context export (checkout with Paddle)

Repo: `danke-famby/famby-shop` (live at famby.bond). Next-style app on vinext, deployed to Cloudflare Workers. Supabase project ref: `fitnzegwkszayoaiiwco`.
State as of Dec 21, 2026. Paddle is in **sandbox** only.

## How we work

- Push straight to `main`, no branches. Use `[skip ci]` in the commit message when Cloudflare doesn't need to rebuild (migrations, edge functions).
- Migration files are named with a timestamp you give (or one safely in the past). The Supabase GitHub integration may auto-apply them, so run `supabase migration list` before `supabase db push`, and never apply twice.
- Code rules: failures always `toast.error`; on pages that redirect on success, set loading false only in `catch`; no bare `<img>` (use `components/image.tsx`); prices shown as `$125.00` (USD, stored as cents).
- `/admin/*` is protected in `proxy.ts` (admins table + `is_admin()`), guests and non-admins get a 404.
- Public values live in `lib/creds.ts`: Supabase URL and publishable key, `paddleToken` (client-side token) and `paddleEnv` (`"sandbox"`).
- `tsconfig.json` excludes `supabase/functions` (Deno code).

## Checkout design

One product per order, bought via "Buy now". Same product can be bought many times. Credentials are typed by the admin after payment (not pre-loaded stock), each order gets its own set, shown later in the buyer's order history. Credential = ordered list of `{label, value}` fields.

Flow:
1. Buy button calls Edge Function `create-paddle-checkout` (JWT verified inside the function).
2. It runs `create_order(product_id)` as the buyer: price comes from `products`, max 2 unpaid orders per user, unpaid orders expire after 24 h.
3. It creates a Paddle transaction with a non-catalog item and `custom_data.order_id`, stores the transaction ID with `attach_paddle_transaction`, returns it. An order that already has a transaction reuses it.
4. App does a full page load to `/pay?_ptxn=txn_...`. Paddle.js opens the checkout **inline** (one-page, light/dark from the site theme).
5. Paddle calls Edge Function `paddle-webhook` (`transaction.completed`). It verifies the signature, calls `mark_order_paid(order_id, transaction_id)`, logs the event in `paddle_events`. Paid orders wait for the admin to enter credentials.

Statuses: `pending` → `paid` → `delivered`, plus `expired`, `canceled`. A paid transaction on an expired or canceled order is still honored.

### Database (migration `20261218115531_checkout_orders`, applied)

- `orders`, `order_credentials` (one row per order, `fields` jsonb array), `paddle_events` (event_id primary key).
- Functions: `create_order`, `cancel_order`, `deliver_order(order_id, fields)` (admin only, also used to edit), `attach_paddle_transaction` and `mark_order_paid` (service role only).
- Users can only read their own orders and credentials. All writes go through the functions.
- A product with orders can't be deleted (make it a draft); a user with orders can't be deleted.

### Edge Functions (deployed, `verify_jwt = false` in `supabase/config.jsonc`)

- `create-paddle-checkout`, `paddle-webhook` in `supabase/functions/`.
- Secrets in Supabase: `PADDLE_API_KEY` (sandbox key `pdl_sdbx_...`, only **Transactions → Write** permission), `PADDLE_WEBHOOK_SECRET`.
- Webhook URL: `https://fitnzegwkszayoaiiwco.supabase.co/functions/v1/paddle-webhook`, destination subscribed to `transaction.completed`, usage type "Both" in sandbox.
- Cloudflare holds no secrets for this.

### Frontend

- `lib/checkout.ts` (`useBuy`), `components/buy-button.tsx`, `components/product-buy.tsx` (quantity stepper removed on purpose), `app/pay/page.tsx` (inline checkout, states: opening / paid / error).
- Paddle dashboard: default payment link is `https://famby.bond/pay`. Checkout colors and logo are set in Paddle → Checkout → Checkout configuration → Styling (separate light and dark).
- Top loading bar can be driven from JS with `lib/progress.ts` (`startProgress` / `stopProgress`). Wired into: Buy buttons, all auth forms, sign out, admin product form, active toggle.

### Sandbox testing

Test cards: `4242 4242 4242 4242` (success), `4000 0038 0000 0446` (3DS), `4000 0000 0000 0002` (declined). Any future expiry, any CVC. Real cards are rejected.

## Current status

- 3 sandbox orders are `paid`, 2 are `pending` (a declined test and an abandoned checkout). No credentials delivered yet.
- Webhook works and takes about 2.2 s (Paddle's limit is 5 s). Functions run in the US, the database is in Seoul.
- **Bug found:** `service_role` has no SELECT/INSERT on `paddle_events` and `orders`, so event logging fails with `permission denied for table paddle_events` (payments are unaffected). Fix is in migration `20261221040000_service_role_grants.sql`, **pushed but not applied** at last check.

## To do

1. **Apply the grants migration**: `git pull`, `supabase db push`, `supabase migration list`. Then send a new test payment and check that a row appears in `paddle_events` and the webhook error is gone.
2. **Regenerate Supabase types** (`lib/supabase/database.ts`) so the new tables and functions are typed.
3. **Admin screen for orders**: queue of `paid` orders without credentials (e.g. `/admin/orders`), form with label/value rows that calls `deliver_order`, also for editing delivered credentials.
4. **Buyer order history** (e.g. `/account/orders`): orders with status, and credentials once delivered. Add a link to it from the "Payment received" card on `/pay`.
5. **Notify the admin** when an order is paid (idea: email through Resend, which is already used for auth mail). Not decided.
6. **Reuse the unpaid order** when someone presses Buy again on the same product, so repeat clicks don't hit the 2-order limit. Proposed, waiting for a yes.
7. **Cancel button** for unpaid orders in the UI (`cancel_order` exists, no UI).
8. **Refunds**: handle Paddle adjustment/refund events (mark the order refunded, hide credentials). Not built.
9. **Optional speed-up**: move the `paddle_events` insert into `mark_order_paid` so the webhook makes one database call.
10. **Style the checkout** in the Paddle dashboard (brand color with good contrast, logo, light and dark).
11. **Review `tax_category`**: currently `"standard"` in `create-paddle-checkout`.
12. **Quantity > 1**: not supported (one credential set per order). Decide later if needed.

## Before going live (risks)

- **Paddle approval is the big risk.** Paddle's acceptable use policy restricts reseller products and reselling without a reseller certificate. What the credentials are for was never answered. Test product names (for example "Play Point account Uk") suggest account sales, which may not be accepted. Check this before building further.
- Paddle pays out monthly, no on-demand withdrawal. Whether Bangladesh is supported as a seller country was not confirmed.
- Live setup: approve the website and set the live default payment link, create live API key and client-side token, set `paddleEnv` to `"production"` in `lib/creds.ts`, new live notification destination (usage type "Platform"), set the live secrets in Supabase.

## Known limits

- The checkout theme is chosen when `/pay` loads. Switching the site theme mid-checkout doesn't restyle it.
- The Resend button on the verify page doesn't use the progress bar (it doesn't leave the page).
- GitHub code search returned nothing for this repo, so imports have to be checked by reading files or grepping locally.
