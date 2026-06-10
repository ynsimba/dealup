import { supabase } from '@/lib/supabase'
import type { ListingFilters, SearchAlert } from '@/types'

export const searchAlertService = {
  async getAlerts(userId: string) {
    const { data, error } = await supabase
      .from('search_alerts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as SearchAlert[]
  },

  async createAlert(userId: string, name: string, filters: ListingFilters) {
    const { data, error } = await supabase
      .from('search_alerts')
      .insert({ user_id: userId, name, filters })
      .select()
      .single()
    if (error) throw error
    return data as SearchAlert
  },

  async toggleAlert(alertId: string, isActive: boolean) {
    const { data, error } = await supabase
      .from('search_alerts')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', alertId)
      .select()
      .single()
    if (error) throw error
    return data as SearchAlert
  },

  async deleteAlert(alertId: string) {
    const { error } = await supabase.from('search_alerts').delete().eq('id', alertId)
    if (error) throw error
  },
}
