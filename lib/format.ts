const amount = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Prices are stored in cents. Always shown as text with the currency code, e.g. "BDT 125.00"
export const formatPrice = (price: number, currency: string) => `${currency.toUpperCase()} ${amount.format(price / 100)}`
