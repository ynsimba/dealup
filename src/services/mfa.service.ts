import { supabase } from '@/lib/supabase'

export const mfaService = {
  async listFactors() {
    const { data, error } = await supabase.auth.mfa.listFactors()
    if (error) throw error
    return data
  },

  async enrollTotp(friendlyName = 'DEALUP Authenticator') {
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName,
    })
    if (error) throw error
    return data
  },

  async challenge(factorId: string) {
    const { data, error } = await supabase.auth.mfa.challenge({ factorId })
    if (error) throw error
    return data
  },

  async verify(factorId: string, challengeId: string, code: string) {
    const { data, error } = await supabase.auth.mfa.verify({
      factorId,
      challengeId,
      code,
    })
    if (error) throw error
    return data
  },

  async unenroll(factorId: string) {
    const { data, error } = await supabase.auth.mfa.unenroll({ factorId })
    if (error) throw error
    return data
  },

  async getAuthenticatorAssuranceLevel() {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (error) throw error
    return data
  },
}
