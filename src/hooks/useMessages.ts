import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { messageService } from '@/services/message.service'
import { notificationService } from '@/services'
import { pushService } from '@/services/push.service'
import { supabase } from '@/lib/supabase'
import { useAuth } from './useAuth'
import { useMessageStore } from '@/store'
import { toast } from 'sonner'

export function useConversations() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: () => messageService.getConversations(user!.id),
    enabled: !!user,
    refetchInterval: 30000,
  })
}

export function useMessages(conversationId: string | null) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messageService.getMessages(conversationId!),
    enabled: !!conversationId,
  })

  useEffect(() => {
    if (!conversationId || !user) return

    messageService.markAsRead(conversationId)

    const channel = messageService.subscribeToMessages(conversationId, () => {
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] })
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId, user, queryClient])

  return query
}

export function useSendMessage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      conversationId,
      content,
      imageUrl,
    }: {
      conversationId: string
      content: string
      imageUrl?: string
    }) => messageService.sendMessage(conversationId, user!.id, content, imageUrl),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['messages', vars.conversationId] })
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}

export function useNotifications() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => notificationService.getNotifications(user!.id),
    enabled: !!user,
  })

  useEffect(() => {
    if (!user) return

    const channel = notificationService.subscribeToNotifications(user.id, (notification) => {
      toast(notification.title, { description: notification.body })
      pushService.showLocalNotification(notification.title, { body: notification.body })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      useMessageStore.getState().incrementUnread()
    })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, queryClient])

  return query
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })
}

export function usePinConversation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ conversationId, pinned }: { conversationId: string; pinned: boolean }) =>
      messageService.setConversationPinned(user!.id, conversationId, pinned),
    onSuccess: (_, { pinned }) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      toast.success(pinned ? 'Conversation épinglée' : 'Conversation désépinglée')
    },
    onError: () => toast.error('Impossible de modifier la conversation'),
  })
}

export function useHideConversation() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (conversationId: string) => messageService.hideConversation(user!.id, conversationId),
    onSuccess: (_, conversationId) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      const { activeConversationId, backToList } = useMessageStore.getState()
      if (activeConversationId === conversationId) {
        backToList()
      }
      toast.success('Conversation supprimée')
    },
    onError: () => toast.error('Impossible de supprimer la conversation'),
  })
}
