const amount = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Prices are USD, stored in cents. Shown as e.g. "$125.00"
export const formatPrice = (price: number) => `$${amount.format(price / 100)}`
