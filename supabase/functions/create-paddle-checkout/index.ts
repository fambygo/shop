// Creates (or reuses) the Paddle transaction for an order. Called by the signed-in buyer.
//
// Body:  { "productId": "<uuid>" } starts a new order, { "orderId": "<uuid>" } pays an existing one.
// Reply: { orderId, transactionId, checkoutUrl }  or  { error: "<code>" }
//
// Secret to set: PADDLE_API_KEY. SUPABASE_URL and the Supabase keys are injected automatically.
// Deployed with verify_jwt = false (see supabase/config.jsonc): the buyer is verified below.
import { createClient } from "npm:@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Paddle Billing's minimum chargeable amount for USD is $0.70 (70 cents).
const MIN_PRICE_CENTS = 70

// Errors raised by create_order() that the app may show to the buyer.
const KNOWN_ERRORS = new Set(["not_signed_in", "too_many_open_orders", "product_unavailable"])

// New Supabase API keys come as JSON env vars; older projects only have the legacy single keys.
const envKey = (many: string, legacy: string) => {
  const keys = Deno.env.get(many)
  if (keys) {
    try {
      const value = JSON.parse(keys).default
      if (value) return value as string
    } catch {}
  }
  return Deno.env.get(legacy)
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors })
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405)

  const paddleKey = Deno.env.get("PADDLE_API_KEY")
  const supabaseUrl = Deno.env.get("SUPABASE_URL")
  const publishableKey = envKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY")
  const secretKey = envKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY")
  if (!paddleKey || !supabaseUrl || !publishableKey || !secretKey) {
    console.error("missing secrets")
    return json({ error: "server_misconfigured" }, 500)
  }

  const authHeader = req.headers.get("Authorization")
  const token = authHeader?.replace(/^Bearer\s+/i, "")
  if (!authHeader || !token) return json({ error: "not_signed_in" }, 401)

  // `user` acts as the buyer (RLS and create_order() see their account).
  // `admin` bypasses RLS and is only used for the server-only function below.
  const user = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false }
  })
  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } })

  const { data: auth, error: authError } = await user.auth.getUser(token)
  if (authError || !auth.user) return json({ error: "not_signed_in" }, 401)

  let body: { productId?: unknown; orderId?: unknown }
  try {
    body = await req.json()
  } catch {
    return json({ error: "bad_request" }, 400)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let order: Record<string, any>
  let createdNewOrder = false

  if (typeof body?.orderId === "string") {
    if (!UUID.test(body.orderId)) return json({ error: "bad_request" }, 400)
    const { data, error } = await user
      .from("orders")
      .select("*")
      .eq("id", body.orderId)
      .eq("user_id", auth.user.id)
      .maybeSingle()
    if (error) {
      console.error(error)
      return json({ error: "server_error" }, 500)
    }
    if (!data) return json({ error: "order_not_found" }, 404)
    order = data
  } else if (typeof body?.productId === "string") {
    if (!UUID.test(body.productId)) return json({ error: "bad_request" }, 400)
    // Check Paddle's minimum charge before creating an order so we don't leave a stuck pending order behind.
    const { data: product } = await user
      .from("products")
      .select("price")
      .eq("id", body.productId)
      .eq("active", true)
      .maybeSingle()
    if (product && product.price < MIN_PRICE_CENTS) {
      return json({ error: "amount_too_low" }, 400)
    }
    const { data, error } = await user.rpc("create_order", { p_product_id: body.productId })
    if (error) {
      if (KNOWN_ERRORS.has(error.message)) return json({ error: error.message }, 400)
      console.error(error)
      return json({ error: "server_error" }, 500)
    }
    order = data
    createdNewOrder = true
  } else {
    return json({ error: "bad_request" }, 400)
  }

  const rollbackNewOrder = async () => {
    if (!createdNewOrder) return
    const { error: cancelError } = await user.rpc("cancel_order", { p_order_id: order.id })
    if (cancelError) console.error("failed to cancel order after paddle failure", order.id, cancelError)
  }

  if (order.status !== "pending" || new Date(order.expires_at) <= new Date()) {
    return json({ error: "order_not_open" }, 400)
  }

  // Already has a Paddle transaction: reuse it, never create a second one.
  if (order.paddle_transaction_id) {
    return json({ orderId: order.id, transactionId: order.paddle_transaction_id, checkoutUrl: null })
  }

  if (order.price_cents < MIN_PRICE_CENTS) {
    await rollbackNewOrder()
    return json({ error: "amount_too_low" }, 400)
  }

  // Sandbox keys start with pdl_sdbx_
  const base = paddleKey.startsWith("pdl_sdbx_") ? "https://sandbox-api.paddle.com" : "https://api.paddle.com"

  // Non-catalog item: the price and product come from our own database.
  // Change tax_category if Paddle should treat these products differently.
  const res = await fetch(`${base}/transactions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${paddleKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [
        {
          quantity: 1,
          price: {
            name: order.product_name,
            description: order.product_name,
            unit_price: { amount: String(order.price_cents), currency_code: "USD" },
            product: { name: order.product_name, tax_category: "standard" }
          }
        }
      ],
      currency_code: "USD",
      custom_data: { order_id: order.id }
    })
  })

  if (!res.ok) {
    const errorText = await res.text()
    console.error("paddle create transaction failed", res.status, errorText)
    await rollbackNewOrder()
    try {
      const parsed = JSON.parse(errorText) as { error?: { code?: string } }
      if (parsed?.error?.code === "transaction_balance_less_than_charge_limit") {
        return json({ error: "amount_too_low" }, 400)
      }
    } catch {}
    return json({ error: "paddle_error" }, 502)
  }

  const created = await res.json()
  const transactionId: string | undefined = created?.data?.id
  if (!transactionId) {
    console.error("paddle response without transaction id", JSON.stringify(created))
    await rollbackNewOrder()
    return json({ error: "paddle_error" }, 502)
  }

  const { error: attachError } = await admin.rpc("attach_paddle_transaction", {
    p_order_id: order.id,
    p_transaction_id: transactionId
  })

  if (attachError) {
    // Probably two requests raced and the other one attached first: use that transaction.
    const { data: latest } = await admin
      .from("orders")
      .select("paddle_transaction_id")
      .eq("id", order.id)
      .maybeSingle()
    if (latest?.paddle_transaction_id) {
      return json({ orderId: order.id, transactionId: latest.paddle_transaction_id, checkoutUrl: null })
    }
    console.error(attachError)
    return json({ error: "server_error" }, 500)
  }

  return json({ orderId: order.id, transactionId, checkoutUrl: created.data.checkout?.url ?? null })
})
