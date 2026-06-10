import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MessageCircle, X, Send, ArrowLeft, Minus, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, Button, Skeleton } from '@/components/ui'
import { ConversationListItem, getOtherParticipant } from '@/components/chat/ConversationListItem'
import { useAuth, useConversations, useMessages, useSendMessage, usePinConversation, useHideConversation } from '@/hooks'
import { useMessageStore } from '@/store'
import { formatRelativeTime, cn } from '@/lib/utils'

function ChatThread({ conversationId, onBack }: { conversationId: string; onBack: () => void }) {
  const { user } = useAuth()
  const { data: conversations } = useConversations()
  const { data: messages, isLoading } = useMessages(conversationId)
  const { mutate: sendMessage, isPending } = useSendMessage()
  const [draft, setDraft] = useState('')

  const conv = conversations?.find((c) => c.id === conversationId)
  const other = conv && user ? getOtherParticipant(conv, user.id) : null

  const handleSend = () => {
    if (!draft.trim()) return
    sendMessage({ conversationId, content: draft.trim() })
    setDraft('')
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-200 bg-black text-white shrink-0">
        <button type="button" onClick={onBack} className="p-1 hover:opacity-80" aria-label="Retour">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Avatar src={other?.avatar_url} name={other?.full_name} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold truncate">{other?.full_name || 'Conversation'}</p>
          {conv?.listing?.title && (
            <p className="text-[10px] text-gray-300 truncate">{conv.listing.title}</p>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#f7f7f7] min-h-0">
        {isLoading ? (
          <Skeleton className="h-16 rounded-none bg-gray-200" />
        ) : messages?.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-6">Envoyez le premier message</p>
        ) : (
          messages?.map((msg) => (
            <div
              key={msg.id}
              className={cn('flex', msg.sender_id === user?.id ? 'justify-end' : 'justify-start')}
            >
              <div
                className={cn(
                  'max-w-[85%] px-3 py-2 text-xs leading-relaxed',
                  msg.sender_id === user?.id
                    ? 'bg-black text-white'
                    : 'bg-white text-black border border-gray-200'
                )}
              >
                {msg.content}
                <p className="text-[9px] mt-1 text-gray-400">{formatRelativeTime(msg.created_at)}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-2 border-t border-gray-200 bg-white flex gap-2 shrink-0">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
          placeholder="Écrire un message..."
          className="flex-1 h-9 px-3 text-xs border border-gray-200 outline-none focus:border-black bg-white min-w-0"
        />
        <Button size="icon" onClick={handleSend} isLoading={isPending} className="shrink-0 h-9 w-9">
          <Send className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

function ConversationList({ onSelect }: { onSelect: (id: string) => void }) {
  const { user } = useAuth()
  const { data: conversations, isLoading } = useConversations()
  const { mutate: pinConversation } = usePinConversation()
  const { mutate: hideConversation } = useHideConversation()

  if (isLoading) {
    return (
      <div className="p-3 space-y-2">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 rounded-none bg-gray-100" />
        ))}
      </div>
    )
  }

  if (!conversations?.length) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-center">
        <p className="text-xs text-gray-500">Aucune conversation. Contactez un vendeur depuis une annonce.</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto min-h-0">
      {conversations.map((conv) => (
        <ConversationListItem
          key={conv.id}
          conv={conv}
          userId={user!.id}
          compact
          onSelect={() => onSelect(conv.id)}
          onPin={(pinned) => pinConversation({ conversationId: conv.id, pinned })}
          onDelete={() => hideConversation(conv.id)}
        />
      ))}
    </div>
  )
}

export function FloatingChatWidget() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, isVerified, isLoading } = useAuth()
  const {
    chatOpen,
    chatView,
    activeConversationId,
    unreadCount,
    openChat,
    closeChat,
    toggleChat,
    backToList,
    setActiveConversation,
  } = useMessageStore()

  const isMessagesPage = location.pathname.startsWith('/messages')
  const isAuthPage = location.pathname.startsWith('/auth')

  if (isMessagesPage || isAuthPage) return null

  const handleFabClick = () => {
    if (isLoading) return
    if (!isAuthenticated) {
      toast.info('Connectez-vous pour accéder à la messagerie')
      navigate('/auth/login')
      return
    }
    if (!isVerified) {
      toast.info('Vérifiez votre identité pour utiliser la messagerie')
      navigate('/dashboard/kyc')
      return
    }
    toggleChat()
  }

  const handleSelectConversation = (id: string) => {
    setActiveConversation(id)
    openChat(id)
  }

  return (
    <>
      {chatOpen && isAuthenticated && isVerified && (
        <div
          className="fixed z-[70] bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:bottom-24 right-[max(1rem,env(safe-area-inset-right,0px))] md:right-6 w-[min(360px,calc(100vw-2rem))] h-[min(460px,calc(100vh-9rem))] bg-white border border-gray-200 shadow-2xl flex flex-col"
          role="dialog"
          aria-label="Messagerie"
        >
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-200 bg-black text-white shrink-0">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wide">Messages</span>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/messages"
                className="p-1.5 hover:bg-white/10 transition-colors"
                title="Ouvrir en plein écran"
                onClick={closeChat}
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <button type="button" onClick={closeChat} className="p-1.5 hover:bg-white/10" aria-label="Réduire">
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button type="button" onClick={closeChat} className="p-1.5 hover:bg-white/10" aria-label="Fermer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            {chatView === 'thread' && activeConversationId ? (
              <ChatThread conversationId={activeConversationId} onBack={backToList} />
            ) : (
              <ConversationList onSelect={handleSelectConversation} />
            )}
          </div>
        </div>
      )}

      <div
        className="fixed z-[70] bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-[max(1rem,env(safe-area-inset-right,0px))] md:right-6"
      >
        <button
          type="button"
          onClick={handleFabClick}
          className="relative w-12 h-12 bg-black text-white shadow-lg flex items-center justify-center hover:bg-gray-900 transition-colors border border-black"
          aria-label="Ouvrir la messagerie"
          title="Messages"
        >
          <MessageCircle className="h-6 w-6 stroke-[1.5]" />
          {unreadCount > 0 && isAuthenticated && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    </>
  )
}
