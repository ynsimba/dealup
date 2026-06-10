import { getCitiesForCountry } from '@/lib/cities'
import { Select } from '@/components/ui'

interface CitySelectProps {
  countryCode?: string
  label?: string
  error?: string
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void
  onBlur?: (e: React.FocusEvent<HTMLSelectElement>) => void
  name?: string
}

export function CitySelect({
  countryCode,
  label = 'Ville',
  error,
  value,
  onChange,
  onBlur,
  name,
}: CitySelectProps) {
  const cities = getCitiesForCountry(countryCode ?? '')
  const disabled = !countryCode || cities.length === 0

  const cityOptions = cities.map((city) => ({
    value: city,
    label: city,
  }))

  return (
    <Select
      label={label}
      options={[
        { value: '', label: disabled ? 'Sélectionnez d\'abord un pays' : 'Choisir une ville...' },
        ...cityOptions,
      ]}
      error={error}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      name={name}
      disabled={disabled}
      required
    />
  )
}
