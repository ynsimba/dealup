import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg' | 'icon'
  isLoading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, disabled, children, ...props }, ref) => {
    const variants = {
      primary: 'bg-black text-white hover:bg-gray-900',
      secondary: 'bg-gray-800 text-white hover:bg-gray-700',
      outline: 'border border-gray-300 bg-white hover:border-black text-black',
      ghost: 'bg-transparent hover:bg-gray-100 text-black',
      danger: 'bg-red-600 text-white hover:bg-red-500',
    }

    const sizes = {
      sm: 'h-8 px-3 text-xs rounded-sm',
      md: 'h-9 px-4 text-xs rounded-sm',
      lg: 'h-11 px-6 text-sm rounded-sm',
      icon: 'h-9 w-9 rounded-sm',
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:pointer-events-none',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'
