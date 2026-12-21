// Receives Paddle webhooks. Public endpoint: Paddle sends no Supabase login, so the only
// protection is the Paddle-Signature check below (deployed with verify_jwt = false).
//
// Secret to set: PADDLE_WEBHOOK_SECRET (the pdl_ntfset_... key of the notification destination).
// In Paddle, subscribe the destination to: transaction.completed
import { createClient } from "npm:@supabase/supabase-js@2"

const encoder = new TextEncoder()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const hex = (buffer: ArrayBuffer) =>
  [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("")

async function sign(secret: string, payload: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign"
  ])
  return hex(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)))
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// Header looks like: ts=1671552777;h1=eb4d0dc8...   (more than one h1 while a secret is rotated)
async function verify(header: string | null, rawBody: string, secret: string) {
  if (!header) return false
  let ts = ""
  const signatures: string[] = []
  for (const part of header.split(";")) {
    const i = part.indexOf("=")
    if (i < 0) continue
    const name = part.slice(0, i).trim()
    const value = part.slice(i + 1).trim()
    if (name === "ts") ts = value
    if (name === "h1") signatures.push(value)
  }
  if (!ts || signatures.length === 0) return false

  // Reject old timestamps (replay protection); 5 minutes leaves room for clock drift.
  const age = Math.abs(Date.now() / 1000 - Number(ts))
  if (!Number.isFinite(age) || age > 300) return false

  const expected = await sign(secret, `${ts}:${rawBody}`)
  return signatures.some((s) => safeEqual(s, expected))
}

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
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 })

  const secret = Deno.env.get("PADDLE_WEBHOOK_SECRET")
  const supabaseUrl = Deno.env.get("SUPABASE_URL")
  const secretKey = envKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY")
  if (!secret || !supabaseUrl || !secretKey) {
    console.error("missing secrets")
    return new Response("server misconfigured", { status: 500 })
  }

  // Read the body as text and leave it untouched: any change breaks the signature.
  const raw = await req.text()
  if (!(await verify(req.headers.get("paddle-signature"), raw, secret))) {
    return new Response("invalid signature", { status: 401 })
  }

  let event
  try {
    event = JSON.parse(raw)
  } catch {
    return new Response("bad json", { status: 400 })
  }

  // Only a completed (paid) transaction matters. Acknowledge everything else.
  if (event?.event_type !== "transaction.completed") return new Response("ignored", { status: 200 })

  const transactionId = event.data?.id
  const orderId = event.data?.custom_data?.order_id
  if (typeof transactionId !== "string" || typeof orderId !== "string" || !UUID.test(orderId)) {
    // Not one of our checkouts (or a simulator test event). A retry would not help.
    console.error("transaction.completed without our order id", event.event_id)
    return new Response("ignored", { status: 200 })
  }

  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } })

  // mark_order_paid is safe to run twice, so retries and duplicates do no harm.
  const { error } = await admin.rpc("mark_order_paid", { p_order_id: orderId, p_transaction_id: transactionId })
  const unmatched = !!error && error.message.includes("order_not_found")
  if (error && !unmatched) {
    // Transient problem: answer 500 so Paddle retries.
    console.error("mark_order_paid failed", error)
    return new Response("server error", { status: 500 })
  }
  if (unmatched) {
    // Money was taken but no order matches this transaction: needs a human look.
    console.error("paid transaction matches no order", transactionId, orderId)
  }

  // Log the event once (best effort; duplicates are ignored).
  const { error: logError } = await admin.from("paddle_events").upsert(
    {
      event_id: event.event_id,
      event_type: event.event_type,
      occurred_at: event.occurred_at ?? new Date().toISOString(),
      order_id: unmatched ? null : orderId
    },
    { onConflict: "event_id", ignoreDuplicates: true }
  )
  if (logError) console.error("could not log paddle event", logError)

  return new Response("ok", { status: 200 })
})
