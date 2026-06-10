import { supabase } from '@/lib/supabase'

export const gdprService = {
  async exportData(): Promise<Record<string, unknown>> {
    const { data, error } = await supabase.rpc('export_user_data')
    if (error) throw error
    return data as Record<string, unknown>
  },

  async deleteAccount(confirmation: string) {
    const { error } = await supabase.rpc('delete_user_account', {
      p_confirmation: confirmation,
    })
    if (error) throw error
  },
}
