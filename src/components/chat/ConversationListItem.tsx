import { useState, useRef, useEffect } from 'react'
import { Pin, MoreVertical, Trash2, PinOff } from 'lucide-react'
import { Avatar } from '@/components/ui'
import { formatRelativeTime, cn } from '@/lib/utils'
import type { Conversation } from '@/types'

function getOtherParticipant(conv: Conversation, userId: string) {
  return conv.buyer_id === userId ? conv.seller : conv.buyer
}

interface ConversationListItemProps {
  conv: Conversation
  userId: string
  isActive?: boolean
  onSelect: () => void
  onPin: (pinned: boolean) => void
  onDelete: () => void
  compact?: boolean
}

export function ConversationListItem({
  conv,
  userId,
  isActive,
  onSelect,
  onPin,
  onDelete,
  compact,
}: ConversationListItemProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const other = getOtherParticipant(conv, userId)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const handleDelete = () => {
    setMenuOpen(false)
    const confirmed = window.confirm(
      'Supprimer cette conversation de votre liste ?\n\nLes messages resteront visibles pour l\'autre participant. La conversation réapparaîtra si vous recevez un nouveau message.'
    )
    if (confirmed) onDelete()
  }

  return (
    <div
      className={cn(
        'relative flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors group',
        compact ? 'px-3 py-3 border-b border-gray-100' : 'p-4',
        isActive && 'bg-indigo-50 dark:bg-indigo-900/20'
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex flex-1 items-center gap-3 min-w-0 text-left"
      >
        <Avatar
          src={other?.avatar_url}
          name={other?.full_name}
          size="sm"
          isOnline={other?.is_online}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className={cn('font-medium truncate', compact ? 'text-xs font-bold' : 'text-sm')}>
              {other?.full_name}
            </p>
            {conv.is_pinned && (
              <Pin className={cn('shrink-0 text-indigo-600', compact ? 'h-3 w-3' : 'h-3.5 w-3.5')} />
            )}
          </div>
          <p className={cn('text-slate-500 truncate', compact ? 'text-[11px]' : 'text-xs')}>
            {conv.last_message_preview || 'Nouvelle conversation'}
          </p>
        </div>
        <span className={cn('text-slate-400 shrink-0', compact ? 'text-[9px]' : 'text-[10px]')}>
          {formatRelativeTime(conv.last_message_at)}
        </span>
      </button>

      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((v) => !v)
          }}
          className={cn(
            'p-1.5 rounded-sm opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity',
            menuOpen && 'opacity-100',
            compact
              ? 'hover:bg-gray-100 text-gray-600'
              : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500'
          )}
          aria-label="Options de conversation"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          <MoreVertical className="h-4 w-4" />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg py-1 z-50"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onPin(!conv.is_pinned)
              }}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {conv.is_pinned ? (
                <>
                  <PinOff className="h-3.5 w-3.5" />
                  Désépingler
                </>
              ) : (
                <>
                  <Pin className="h-3.5 w-3.5" />
                  Épingler
                </>
              )}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleDelete}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export { getOtherParticipant }
