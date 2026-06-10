import { forwardRef, useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
}

export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(
  ({ className, label, error, hint, id, type, ...props }, ref) => {
    const [visible, setVisible] = useState(false)
    const fieldId = id || label.toLowerCase().replace(/\s/g, '-')
    const isPassword = type === 'password'
    const inputType = isPassword ? (visible ? 'text' : 'password') : type

    return (
      <div className="space-y-1">
        <label htmlFor={fieldId} className="block text-xs font-medium text-black">
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={fieldId}
            type={inputType}
            className={cn(
              'w-full h-[42px] px-3 border border-gray-300 bg-white text-sm text-black',
              'placeholder:text-gray-400 outline-none transition-colors',
              'focus:border-black',
              isPassword && 'pr-10',
              error && 'border-red-500 focus:border-red-500',
              className
            )}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-black transition-colors"
              aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              tabIndex={-1}
            >
              {visible ? <EyeOff className="h-4 w-4 stroke-[1.5]" /> : <Eye className="h-4 w-4 stroke-[1.5]" />}
            </button>
          )}
        </div>
        {hint && !error && <p className="text-[11px] text-gray-500">{hint}</p>}
        {error && <p className="text-[11px] text-red-600">{error}</p>}
      </div>
    )
  }
)
AuthField.displayName = 'AuthField'
