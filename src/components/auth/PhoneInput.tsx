import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import {
  COUNTRIES,
  getDefaultCountry,
  buildFullPhone,
  parseFullPhone,
  type Country,
} from '@/lib/countries'
import { cn } from '@/lib/utils'

interface PhoneInputProps {
  label?: string
  value?: string
  localNumber?: string
  countryCode?: string
  onChange: (fullPhone: string, country: Country, local: string) => void
  error?: string
  placeholder?: string
  hint?: string | false
  disabled?: boolean
}

export function PhoneInput({
  label = 'Numéro de téléphone',
  value,
  localNumber: controlledLocal,
  countryCode: controlledCountryCode,
  onChange,
  error,
  placeholder = '812 345 678',
  hint = 'Ex: {dial} 812 345 678 — Code SMS envoyé à ce numéro',
  disabled,
}: PhoneInputProps) {
  const defaultCountry = getDefaultCountry()
  const [country, setCountry] = useState<Country>(() => {
    if (controlledCountryCode) {
      return COUNTRIES.find((c) => c.code === controlledCountryCode) ?? defaultCountry
    }
    if (value) {
      return parseFullPhone(value)?.country ?? defaultCountry
    }
    return defaultCountry
  })
  const [localNumber, setLocalNumber] = useState(() => {
    if (controlledLocal) return controlledLocal
    if (value) return parseFullPhone(value)?.local ?? ''
    return ''
  })
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!value) return
    const parsed = parseFullPhone(value)
    if (parsed) {
      setCountry(parsed.country)
      setLocalNumber(parsed.local)
    }
  }, [value])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const updatePhone = (newCountry: Country, local: string) => {
    const digits = local.replace(/\D/g, '')
    if (!digits) {
      onChange('', newCountry, local)
      return
    }
    const full = buildFullPhone(newCountry.dialCode, local)
    onChange(full, newCountry, local)
  }

  const handleCountrySelect = (c: Country) => {
    setCountry(c)
    setOpen(false)
    setSearch('')
    updatePhone(c, localNumber)
  }

  const handleLocalChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d\s]/g, '')
    setLocalNumber(cleaned)
    updatePhone(country, cleaned)
  }

  const filtered = COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.dialCode.includes(search) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-1" ref={containerRef}>
      {label && (
        <label className="block text-xs font-medium text-black">{label}</label>
      )}

      <div
        className={cn(
          'flex border bg-white transition-colors',
          error ? 'border-red-500' : 'border-gray-300 focus-within:border-black',
          disabled && 'opacity-50 pointer-events-none'
        )}
      >
        {/* Sélecteur indicatif + drapeau */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex items-center gap-1.5 h-[42px] px-2.5 border-r border-gray-300 hover:bg-gray-50 transition-colors min-w-[100px]"
            aria-label="Choisir l'indicatif pays"
          >
            <span className="text-lg leading-none">{country.flag}</span>
            <span className="text-sm font-medium text-black">{country.dialCode}</span>
            <ChevronDown className={cn('h-3.5 w-3.5 text-gray-400 transition-transform', open && 'rotate-180')} />
          </button>

          {open && (
            <div className="absolute top-full left-0 z-50 mt-1 w-[280px] bg-white border border-gray-200 shadow-lg max-h-[280px] flex flex-col">
              <div className="p-2 border-b border-gray-100 sticky top-0 bg-white">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher un pays..."
                    className="w-full h-8 pl-8 pr-2 text-xs border border-gray-200 outline-none focus:border-black"
                    autoFocus
                  />
                </div>
              </div>
              <ul className="overflow-y-auto flex-1">
                {filtered.length === 0 ? (
                  <li className="px-3 py-4 text-xs text-gray-400 text-center">Aucun pays trouvé</li>
                ) : (
                  filtered.map((c) => (
                    <li key={c.code}>
                      <button
                        type="button"
                        onClick={() => handleCountrySelect(c)}
                        className={cn(
                          'w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-gray-50 transition-colors',
                          c.code === country.code && 'bg-gray-100'
                        )}
                      >
                        <span className="text-lg leading-none">{c.flag}</span>
                        <span className="flex-1 text-xs text-black truncate">{c.name}</span>
                        <span className="text-xs text-gray-500 shrink-0">{c.dialCode}</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        {/* Numéro local */}
        <input
          type="tel"
          inputMode="numeric"
          value={localNumber}
          onChange={(e) => handleLocalChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="tel-national"
          disabled={disabled}
          className="flex-1 h-[42px] px-3 text-sm text-black placeholder:text-gray-400 outline-none min-w-0 bg-transparent"
        />
      </div>

      {error && <p className="text-[11px] text-red-600">{error}</p>}
      {hint !== false && (
        <p className="text-[10px] text-gray-400">
          {hint.replace('{dial}', country.dialCode)}
        </p>
      )}
    </div>
  )
}
