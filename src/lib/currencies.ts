export interface Currency {
  code: string
  name: string
  symbol: string
}

/** Devise par défaut */
export const DEFAULT_CURRENCY = 'USD'

export const CURRENCIES: Currency[] = [
  { code: 'USD', name: 'Dollar américain', symbol: '$' },
  { code: 'CDF', name: 'Franc congolais', symbol: 'FC' },
  { code: 'XAF', name: 'Franc CFA (CEMAC)', symbol: 'FCFA' },
  { code: 'XOF', name: 'Franc CFA (UEMOA)', symbol: 'CFA' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'Livre sterling', symbol: '£' },
  { code: 'CHF', name: 'Franc suisse', symbol: 'CHF' },
  { code: 'CAD', name: 'Dollar canadien', symbol: 'CA$' },
  { code: 'MAD', name: 'Dirham marocain', symbol: 'MAD' },
  { code: 'DZD', name: 'Dinar algérien', symbol: 'DZD' },
  { code: 'TND', name: 'Dinar tunisien', symbol: 'TND' },
  { code: 'EGP', name: 'Livre égyptienne', symbol: 'EGP' },
  { code: 'NGN', name: 'Naira nigérian', symbol: '₦' },
  { code: 'GHS', name: 'Cedi ghanéen', symbol: 'GH₵' },
  { code: 'KES', name: 'Shilling kényan', symbol: 'KSh' },
  { code: 'ZAR', name: 'Rand sud-africain', symbol: 'R' },
  { code: 'MUR', name: 'Roupie mauricienne', symbol: 'Rs' },
  { code: 'MGA', name: 'Ariary malgache', symbol: 'Ar' },
  { code: 'GNF', name: 'Franc guinéen', symbol: 'FG' },
  { code: 'AED', name: 'Dirham des EAU', symbol: 'AED' },
  { code: 'CNY', name: 'Yuan chinois', symbol: '¥' },
  { code: 'INR', name: 'Roupie indienne', symbol: '₹' },
]

export function getCurrencyByCode(code: string): Currency {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES.find((c) => c.code === DEFAULT_CURRENCY)!
}

export function getCurrencyLabel(code: string): string {
  const currency = getCurrencyByCode(code)
  return `${currency.symbol} (${currency.code})`
}
