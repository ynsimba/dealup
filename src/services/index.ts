import { supabase } from '@/lib/supabase'
import { getSupabaseErrorMessage } from '@/lib/supabase-errors'
import type { AdminStats, Category, Favorite, Notification, Profile, Report } from '@/types'
import type { KycDocument } from '@/types'

export interface AdminUserProfile extends Profile {
  kyc_documents?: KycDocument[]
}

export const categoryService = {
  async getCategories() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
    if (error) throw error
    return data as Category[]
  },
}

export const favoriteService = {
  async getFavorites(userId: string) {
    const { data, error } = await supabase
      .from('favorites')
      .select('*, listing:listings(*, category:categories(*), images:listing_images(*), seller:profiles!listings_seller_id_fkey(id, full_name, avatar_url, verification_status))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as Favorite[]
  },

  async toggleFavorite(userId: string, listingId: string) {
    const { data: existing } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', userId)
      .eq('listing_id', listingId)
      .maybeSingle()

    if (existing) {
      await supabase.from('favorites').delete().eq('id', existing.id)
      return false
    }

    await supabase.from('favorites').insert({ user_id: userId, listing_id: listingId })
    return true
  },
}

export const notificationService = {
  async getNotifications(userId: string, limit = 20) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw error
    return data as Notification[]
  },

  async markAsRead(notificationId: string) {
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId)
  },

  async markAllAsRead(userId: string) {
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('is_read', false)
  },

  subscribeToNotifications(userId: string, callback: (notification: Notification) => void) {
    return supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => callback(payload.new as Notification)
      )
      .subscribe()
  },
}

export const adminService = {
  async getStats(): Promise<AdminStats> {
    const { data, error } = await supabase.rpc('get_admin_stats')
    if (error) throw error
    return data as AdminStats
  },

  async getReports() {
    const { data, error } = await supabase.rpc('get_admin_reports')
    if (error) throw error
    return (data ?? []) as Report[]
  },

  async resolveReport(reportId: string, status: string, notes?: string) {
    const { data, error } = await supabase.rpc('resolve_report', {
      p_report_id: reportId,
      p_status: status,
      p_notes: notes ?? null,
    })
    if (error) throw error
    return data as Report
  },

  async suspendUser(userId: string) {
    const { data, error } = await supabase.rpc('suspend_user', {
      p_user_id: userId,
    })

    if (!error) return data as Profile

    throw new Error(getSupabaseErrorMessage(error))
  },

  async getUsers(search?: string) {
    const { data, error } = await supabase.rpc('get_admin_users', {
      p_search: search?.trim() || null,
    })
    if (error) throw error
    return (data ?? []) as Profile[]
  },

  async getUserById(userId: string): Promise<AdminUserProfile> {
    const { data, error } = await supabase.rpc('get_admin_user_detail', {
      p_user_id: userId,
    })
    if (error) throw error
    return data as AdminUserProfile
  },
}

export const reportService = {
  async createReport(report: Partial<Report>) {
    const { data, error } = await supabase.from('reports').insert(report).select().single()
    if (error) throw error
    return data as Report
  },
}
