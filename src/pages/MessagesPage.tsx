import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { MessageComposer } from '@/components/chat/MessageComposer'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Avatar, Skeleton } from '@/components/ui'
import { AdminPageHeader } from '@/components/admin/AdminWidgets'
import { ConversationListItem, getOtherParticipant } from '@/components/chat/ConversationListItem'
import { useConversations, useMessages, usePinConversation, useHideConversation, useAuth } from '@/hooks'
import { formatRelativeTime, cn } from '@/lib/utils'
import { useMessageStore } from '@/store'

function MessagesContent() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data: conversations, isLoading: loadingConversations } = useConversations()
  const { data: messages, isLoading: loadingMessages } = useMessages(conversationId || null)
  const { mutate: pinConversation } = usePinConversation()
  const { mutate: hideConversation } = useHideConversation()
  const { setActiveConversation } = useMessageStore()

  const activeConv = conversations?.find((c) => c.id === conversationId)

  const handleDeleteConversation = (id: string) => {
    hideConversation(id, {
      onSuccess: () => {
        if (conversationId === id) navigate('/messages')
      },
    })
  }

  return (
    <div>
      <AdminPageHeader
        title="Messages"
        description="Conversations avec les acheteurs et vendeurs."
      />

      <div className="flex h-[calc(100vh-16rem)] md:h-[calc(100vh-14rem)] border border-gray-200 overflow-hidden bg-white">
        <div className={cn(
          'w-full md:w-80 border-r border-gray-200 flex flex-col',
          conversationId && 'hidden md:flex'
        )}>
          <div className="p-4 border-b border-gray-200">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Conversations</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loadingConversations ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-none bg-gray-100" />)}
              </div>
            ) : conversations?.length === 0 ? (
              <p className="p-4 text-xs text-gray-500 text-center">Aucune conversation</p>
            ) : (
              conversations?.map((conv) => (
                <ConversationListItem
                  key={conv.id}
                  conv={conv}
                  userId={user!.id}
                  isActive={conversationId === conv.id}
                  onSelect={() => {
                    setActiveConversation(conv.id)
                    navigate(`/messages/${conv.id}`)
                  }}
                  onPin={(pinned) => pinConversation({ conversationId: conv.id, pinned })}
                  onDelete={() => handleDeleteConversation(conv.id)}
                />
              ))
            )}
          </div>
        </div>

        <div className={cn('flex-1 flex flex-col', !conversationId && 'hidden md:flex')}>
          {conversationId && activeConv ? (
            <>
              <div className="p-4 border-b border-gray-200 flex items-center gap-3">
                <Link to="/messages" className="md:hidden">
                  <ArrowLeft className="h-5 w-5" />
                </Link>
                <Avatar
                  src={activeConv && user ? getOtherParticipant(activeConv, user.id)?.avatar_url : undefined}
                  name={activeConv && user ? getOtherParticipant(activeConv, user.id)?.full_name : undefined}
                  size="sm"
                />
                <p className="text-sm font-black text-black">
                  {activeConv && user ? getOtherParticipant(activeConv, user.id)?.full_name : null}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f7f7f7]">
                {loadingMessages ? (
                  <Skeleton className="h-20 rounded-none bg-gray-100" />
                ) : (
                  messages?.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex',
                        msg.sender_id === user?.id ? 'justify-end' : 'justify-start'
                      )}
                    >
                      <div
                        className={cn(
                          'max-w-[75%] px-4 py-2 text-sm',
                          msg.sender_id === user?.id
                            ? 'bg-black text-white'
                            : 'bg-white border border-gray-200 text-black'
                        )}
                      >
                        {msg.image_url && (
                          <img src={msg.image_url} alt="" className="mb-1 max-h-48 border border-gray-100" />
                        )}
                        {msg.content}
                        <p className={cn(
                          'text-[10px] mt-1',
                          msg.sender_id === user?.id ? 'text-gray-400' : 'text-gray-400'
                        )}>
                          {formatRelativeTime(msg.created_at)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <MessageComposer conversationId={conversationId} />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-gray-500">
              Sélectionnez une conversation
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function MessagesPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute requireVerified>
        <MessagesContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
