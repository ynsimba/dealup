import { z } from 'zod'
import { COUNTRIES } from './countries'
import { isValidCityForCountry } from './cities'

const phoneRegex = /^\+?[1-9]\d{7,14}$/

export const STRONG_PASSWORD_HINT =
  'Majuscule, minuscule, chiffre et caractère spécial (8 caractères minimum)'

const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/

export const strongPasswordSchema = z
  .string()
  .min(8, 'Minimum 8 caractères')
  .refine((val) => strongPasswordRegex.test(val), {
    message: STRONG_PASSWORD_HINT,
  })

export const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})

export const registerSchema = z
  .object({
    full_name: z.string().min(2, 'Nom requis'),
    email: z.string().email('Email invalide'),
    password: strongPasswordSchema,
    confirm_password: z.string().min(1, 'Confirmation requise'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirm_password'],
  })

export const forgotPasswordSchema = z.object({
  email: z.string().email('Email invalide'),
})

export const resetPasswordSchema = z
  .object({
    password: strongPasswordSchema,
    confirm_password: z.string().min(1, 'Confirmation requise'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirm_password'],
  })

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Mot de passe actuel requis'),
    password: strongPasswordSchema,
    confirm_password: z.string().min(1, 'Confirmation requise'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirm_password'],
  })
  .refine((data) => data.current_password !== data.password, {
    message: 'Le nouveau mot de passe doit être différent',
    path: ['password'],
  })

export const profileSchema = z.object({
  full_name: z.string().min(2, 'Nom requis'),
  phone: z.string().optional(),
  bio: z.string().max(500).optional(),
  address: z.string().optional(),
  city: z.string().optional(),
})

export const kycSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Nom légal requis'),
    phone: z
      .string()
      .min(1, 'Numéro de téléphone requis')
      .refine(
        (val) => phoneRegex.test(val.replace(/[\s-]/g, '')),
        'Format invalide (indicatif + numéro)'
      ),
    country: z
      .string()
      .min(1, 'Pays requis')
      .refine((code) => COUNTRIES.some((c) => c.code === code), 'Pays requis'),
    address: z.string().trim().min(5, 'Adresse requise'),
    city: z.string().min(1, 'Ville requise'),
    document_type: z.enum(['national_id', 'passport', 'drivers_license']),
    document_number: z
      .string()
      .trim()
      .min(1, 'Numéro de document requis')
      .min(3, 'Numéro de document requis')
      .max(40, 'Numéro trop long')
      .regex(/^[A-Za-z0-9\s-]+$/, 'Caractères invalides dans le numéro'),
  })
  .superRefine((data, ctx) => {
    if (data.country && data.city && !isValidCityForCountry(data.country, data.city)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Ville requise',
        path: ['city'],
      })
    }
  })

const currencyCodes = [
  'CDF', 'XAF', 'XOF', 'EUR', 'USD', 'GBP', 'CHF', 'CAD',
  'MAD', 'DZD', 'TND', 'EGP', 'NGN', 'GHS', 'KES', 'ZAR',
  'MUR', 'MGA', 'GNF', 'AED', 'CNY', 'INR',
] as const

export const listingSchema = z.object({
  title: z.string().min(5, 'Minimum 5 caractères').max(100),
  description: z.string().min(20, 'Minimum 20 caractères').max(5000),
  price: z.number({ error: 'Prix invalide' }).min(0, 'Prix invalide'),
  currency: z.enum(currencyCodes, { error: 'Devise requise' }),
  category_id: z.string().uuid('Catégorie requise'),
  listing_type: z.enum(['sale', 'rent']),
  condition: z.enum(['new', 'very_good', 'good', 'used']),
  location: z.string().min(3, 'Localisation requise'),
  city: z.string().optional(),
  contact_phone: z
    .string()
    .optional()
    .refine(
      (val) => !val?.trim() || phoneRegex.test(val.replace(/[\s-]/g, '')),
      'Format invalide (ex: +243812345678)'
    ),
  delivery_option: z.enum(['pickup', 'delivery', 'both']),
})

export const messageSchema = z.object({
  content: z.string().min(1, 'Message requis').max(2000),
})

export const reportSchema = z.object({
  report_type: z.enum(['listing', 'user', 'message', 'fraud', 'spam', 'other']),
  reason: z.string().min(5, 'Raison requise'),
  description: z.string().max(1000).optional(),
})

export type LoginFormData = z.infer<typeof loginSchema>
export type RegisterFormData = z.infer<typeof registerSchema>
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>
export type ProfileFormData = z.infer<typeof profileSchema>
export type KycFormData = z.infer<typeof kycSchema>
export type ListingFormData = z.infer<typeof listingSchema>
export type MessageFormData = z.infer<typeof messageSchema>
export type ReportFormData = z.infer<typeof reportSchema>

/** Normalise un numéro au format E.164 */
export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[\s-]/g, '')
  if (cleaned.startsWith('+')) return cleaned
  if (cleaned.startsWith('00')) return '+' + cleaned.slice(2)
  return '+' + cleaned
}
