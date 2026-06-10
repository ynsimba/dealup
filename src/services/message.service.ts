import { supabase, STORAGE_BUCKETS } from '@/lib/supabase'
import { validateUploadFile } from '@/lib/upload-validation'
import { isConversationSettingsMissing } from '@/lib/schema-fallback'
import type { Conversation, Message } from '@/types'

interface ConversationUserSettings {
  conversation_id: string
  is_pinned: boolean
  pinned_at: string | null
  is_hidden: boolean
}

const SIGNED_URL_TTL_SECONDS = 3600

function sortConversations(conversations: Conversation[]): Conversation[] {
  return [...conversations].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1
    if (a.is_pinned && b.is_pinned && a.pinned_at && b.pinned_at) {
      return new Date(b.pinned_at).getTime() - new Date(a.pinned_at).getTime()
    }
    return new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  })
}

function extractMessageStoragePath(imageUrl: string | null): string | null {
  if (!imageUrl) return null
  if (!imageUrl.startsWith('http')) return imageUrl

  const marker = '/messages/'
  const index = imageUrl.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(imageUrl.slice(index + marker.length))
}

async function resolveMessageImageUrl(imageUrl: string | null): Promise<string | null> {
  const storagePath = extractMessageStoragePath(imageUrl)
  if (!storagePath) return imageUrl

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.messages)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS)

  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

async function enrichMessagesWithSignedUrls(messages: Message[]): Promise<Message[]> {
  return Promise.all(
    messages.map(async (message) => {
      if (!message.image_url) return message
      const signedUrl = await resolveMessageImageUrl(message.image_url)
      return signedUrl ? { ...message, image_url: signedUrl } : { ...message, image_url: null }
    })
  )
}

export const messageService = {
  async getConversations(userId: string) {
    const [{ data: conversations, error }, { data: settings, error: settingsError }] =
      await Promise.all([
        supabase
          .from('conversations')
          .select(`
            *,
            buyer:profiles!conversations_buyer_id_fkey(id, full_name, avatar_url, is_online),
            seller:profiles!conversations_seller_id_fkey(id, full_name, avatar_url, is_online),
            listing:listings(id, title, images:listing_images(url, is_primary))
          `)
          .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
          .order('last_message_at', { ascending: false }),
        supabase
          .from('conversation_user_settings')
          .select('conversation_id, is_pinned, pinned_at, is_hidden')
          .eq('user_id', userId),
      ])

    if (error) throw error
    if (settingsError && !isConversationSettingsMissing(settingsError)) throw settingsError

    const settingsMap = new Map(
      (settings as ConversationUserSettings[] | null)?.map((s) => [s.conversation_id, s]) ?? []
    )

    const enriched = (conversations as Conversation[] | null)
      ?.map((conv) => {
        const userSettings = settingsMap.get(conv.id)
        return {
          ...conv,
          is_pinned: userSettings?.is_pinned ?? false,
          pinned_at: userSettings?.pinned_at ?? null,
          is_hidden: userSettings?.is_hidden ?? false,
        }
      })
      .filter((conv) => !conv.is_hidden)

    return sortConversations(enriched ?? [])
  },

  async getOrCreateConversation(buyerId: string, sellerId: string, listingId?: string) {
    let query = supabase
      .from('conversations')
      .select('*')
      .eq('buyer_id', buyerId)
      .eq('seller_id', sellerId)

    if (listingId) query = query.eq('listing_id', listingId)

    const { data: existing } = await query.maybeSingle()
    if (existing) return existing as Conversation

    const { data, error } = await supabase
      .from('conversations')
      .insert({ buyer_id: buyerId, seller_id: sellerId, listing_id: listingId })
      .select()
      .single()
    if (error) throw error
    return data as Conversation
  },

  async getMessages(conversationId: string) {
    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:profiles(id, full_name, avatar_url)')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
    if (error) throw error
    return enrichMessagesWithSignedUrls((data || []) as Message[])
  },

  async sendMessage(conversationId: string, senderId: string, content: string, imagePath?: string) {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content,
        image_url: imagePath ?? null,
      })
      .select('*, sender:profiles(id, full_name, avatar_url)')
      .single()
    if (error) throw error

    const message = data as Message
    if (!message.image_url) return message

    const signedUrl = await resolveMessageImageUrl(message.image_url)
    return signedUrl ? { ...message, image_url: signedUrl } : message
  },

  async markAsRead(conversationId: string) {
    const { error } = await supabase.rpc('mark_conversation_read', {
      p_conversation_id: conversationId,
    })
    if (error) throw error
  },

  async uploadMessageImage(conversationId: string, userId: string, file: File) {
    const { extension, mimeType } = await validateUploadFile(file, 'message')
    const path = `${conversationId}/${userId}/${crypto.randomUUID()}.${extension}`
    const { error } = await supabase.storage
      .from(STORAGE_BUCKETS.messages)
      .upload(path, file, { contentType: mimeType, upsert: false })
    if (error) throw error
    return path
  },

  subscribeToMessages(conversationId: string, callback: (message: Message) => void) {
    return supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          void (async () => {
            const message = payload.new as Message
            if (!message.image_url) {
              callback(message)
              return
            }
            const signedUrl = await resolveMessageImageUrl(message.image_url)
            callback(signedUrl ? { ...message, image_url: signedUrl } : message)
          })()
        }
      )
      .subscribe()
  },

  async setConversationPinned(userId: string, conversationId: string, pinned: boolean) {
    const { error } = await supabase.from('conversation_user_settings').upsert(
      {
        conversation_id: conversationId,
        user_id: userId,
        is_pinned: pinned,
        pinned_at: pinned ? new Date().toISOString() : null,
      },
      { onConflict: 'conversation_id,user_id' }
    )
    if (error) {
      if (isConversationSettingsMissing(error)) {
        throw new Error('Exécutez supabase/migrations/008_conversation_user_settings.sql dans Supabase.')
      }
      throw error
    }
  },

  async hideConversation(userId: string, conversationId: string) {
    const { error } = await supabase.from('conversation_user_settings').upsert(
      {
        conversation_id: conversationId,
        user_id: userId,
        is_hidden: true,
        hidden_at: new Date().toISOString(),
      },
      { onConflict: 'conversation_id,user_id' }
    )
    if (error) {
      if (isConversationSettingsMissing(error)) {
        throw new Error('Exécutez supabase/migrations/008_conversation_user_settings.sql dans Supabase.')
      }
      throw error
    }
  },
}
