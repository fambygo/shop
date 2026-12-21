const amount = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Paddle Billing's minimum chargeable amount for USD is $0.70 (70 cents)
export const MIN_PRICE_CENTS = 70

// Prices are USD, stored in cents. Shown as e.g. "$125.00"
export const formatPrice = (price: number) => `$${amount.format(price / 100)}`
