import { COUNTRIES, DEFAULT_COUNTRY_CODE } from '@/lib/countries'
import { Select } from '@/components/ui'

interface CountrySelectProps {
  label?: string
  error?: string
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void
  onBlur?: (e: React.FocusEvent<HTMLSelectElement>) => void
  name?: string
}

const countryOptions = COUNTRIES.map((c) => ({
  value: c.code,
  label: `${c.flag} ${c.name}`,
}))

export function CountrySelect({
  label = 'Pays',
  error,
  value,
  onChange,
  onBlur,
  name,
}: CountrySelectProps) {
  return (
    <Select
      label={label}
      options={[{ value: '', label: 'Choisir un pays...' }, ...countryOptions]}
      error={error}
      value={value?.trim() || DEFAULT_COUNTRY_CODE}
      onChange={onChange}
      onBlur={onBlur}
      name={name}
      required
    />
  )
}
