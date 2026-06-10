export interface Country {
  code: string
  name: string
  dialCode: string
  flag: string
}

/** Indicatif par défaut : République Démocratique du Congo */
export const DEFAULT_COUNTRY_CODE = 'CD'

export const COUNTRIES: Country[] = [
  { code: 'CD', name: 'République Démocratique du Congo', dialCode: '+243', flag: '🇨🇩' },
  { code: 'CG', name: 'Congo', dialCode: '+242', flag: '🇨🇬' },
  { code: 'CM', name: 'Cameroun', dialCode: '+237', flag: '🇨🇲' },
  { code: 'CF', name: 'Centrafrique', dialCode: '+236', flag: '🇨🇫' },
  { code: 'TD', name: 'Tchad', dialCode: '+235', flag: '🇹🇩' },
  { code: 'GA', name: 'Gabon', dialCode: '+241', flag: '🇬🇦' },
  { code: 'GQ', name: 'Guinée équatoriale', dialCode: '+240', flag: '🇬🇶' },
  { code: 'AO', name: 'Angola', dialCode: '+244', flag: '🇦🇴' },
  { code: 'BI', name: 'Burundi', dialCode: '+257', flag: '🇧🇮' },
  { code: 'RW', name: 'Rwanda', dialCode: '+250', flag: '🇷🇼' },
  { code: 'UG', name: 'Ouganda', dialCode: '+256', flag: '🇺🇬' },
  { code: 'TZ', name: 'Tanzanie', dialCode: '+255', flag: '🇹🇿' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬' },
  { code: 'GH', name: 'Ghana', dialCode: '+233', flag: '🇬🇭' },
  { code: 'CI', name: "Côte d'Ivoire", dialCode: '+225', flag: '🇨🇮' },
  { code: 'SN', name: 'Sénégal', dialCode: '+221', flag: '🇸🇳' },
  { code: 'ML', name: 'Mali', dialCode: '+223', flag: '🇲🇱' },
  { code: 'BF', name: 'Burkina Faso', dialCode: '+226', flag: '🇧🇫' },
  { code: 'NE', name: 'Niger', dialCode: '+227', flag: '🇳🇪' },
  { code: 'TG', name: 'Togo', dialCode: '+228', flag: '🇹🇬' },
  { code: 'BJ', name: 'Bénin', dialCode: '+229', flag: '🇧🇯' },
  { code: 'GN', name: 'Guinée', dialCode: '+224', flag: '🇬🇳' },
  { code: 'MG', name: 'Madagascar', dialCode: '+261', flag: '🇲🇬' },
  { code: 'MU', name: 'Maurice', dialCode: '+230', flag: '🇲🇺' },
  { code: 'ZA', name: 'Afrique du Sud', dialCode: '+27', flag: '🇿🇦' },
  { code: 'MA', name: 'Maroc', dialCode: '+212', flag: '🇲🇦' },
  { code: 'DZ', name: 'Algérie', dialCode: '+213', flag: '🇩🇿' },
  { code: 'TN', name: 'Tunisie', dialCode: '+216', flag: '🇹🇳' },
  { code: 'EG', name: 'Égypte', dialCode: '+20', flag: '🇪🇬' },
  { code: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷' },
  { code: 'BE', name: 'Belgique', dialCode: '+32', flag: '🇧🇪' },
  { code: 'CH', name: 'Suisse', dialCode: '+41', flag: '🇨🇭' },
  { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦' },
  { code: 'US', name: 'États-Unis', dialCode: '+1', flag: '🇺🇸' },
  { code: 'GB', name: 'Royaume-Uni', dialCode: '+44', flag: '🇬🇧' },
  { code: 'DE', name: 'Allemagne', dialCode: '+49', flag: '🇩🇪' },
  { code: 'ES', name: 'Espagne', dialCode: '+34', flag: '🇪🇸' },
  { code: 'IT', name: 'Italie', dialCode: '+39', flag: '🇮🇹' },
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹' },
  { code: 'AE', name: 'Émirats arabes unis', dialCode: '+971', flag: '🇦🇪' },
  { code: 'CN', name: 'Chine', dialCode: '+86', flag: '🇨🇳' },
  { code: 'IN', name: 'Inde', dialCode: '+91', flag: '🇮🇳' },
]

export function getCountryByCode(code: string): Country {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0]
}

export function getDefaultCountry(): Country {
  return getCountryByCode(DEFAULT_COUNTRY_CODE)
}

/** Ancien défaut en base (Cameroun) — remplacé par la RDC. */
const LEGACY_DEFAULT_COUNTRY_CODE = 'CM'

/** Résout le code pays affiché dans les formulaires (RDC par défaut). */
export function resolveDefaultCountryCode(storedCountry?: string | null): string {
  const code = storedCountry?.trim()
  if (!code || code === LEGACY_DEFAULT_COUNTRY_CODE) return DEFAULT_COUNTRY_CODE
  return code
}

export function buildFullPhone(dialCode: string, localNumber: string): string {
  const digits = localNumber.replace(/\D/g, '')
  const code = dialCode.replace(/\D/g, '')
  return `+${code}${digits}`
}

export function formatPhoneDisplay(dialCode: string, localNumber: string): string {
  const full = buildFullPhone(dialCode, localNumber)
  if (dialCode === '+243' && localNumber.replace(/\D/g, '').length >= 9) {
    const d = localNumber.replace(/\D/g, '')
    return `${dialCode} ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`
  }
  return full
}

/** Décompose un numéro E.164 en indicatif pays + numéro local */
export function parseFullPhone(fullPhone: string): { country: Country; local: string } | null {
  const digits = fullPhone.replace(/[\s-]/g, '').replace(/^\+/, '')
  if (!digits) return null

  const sorted = [...COUNTRIES].sort(
    (a, b) => b.dialCode.replace(/\D/g, '').length - a.dialCode.replace(/\D/g, '').length
  )

  for (const country of sorted) {
    const dial = country.dialCode.replace(/\D/g, '')
    if (digits.startsWith(dial)) {
      return { country, local: digits.slice(dial.length) }
    }
  }

  return null
}
