import { useRef, useState } from 'react'
import { ImagePlus, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useSendMessage, useAuth } from '@/hooks'
import { messageService } from '@/services/message.service'
import { cn } from '@/lib/utils'

interface MessageComposerProps {
  conversationId: string
  className?: string
}

export function MessageComposer({ conversationId, className }: MessageComposerProps) {
  const { user } = useAuth()
  const { mutate: sendMessage, isPending } = useSendMessage()
  const [draft, setDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleSend = (imageUrl?: string) => {
    const content = draft.trim()
    if (!content && !imageUrl) return
    sendMessage(
      { conversationId, content: content || ' ', imageUrl },
      { onSuccess: () => setDraft('') }
    )
  }

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return
    e.target.value = ''
    setUploading(true)
    try {
      const path = await messageService.uploadMessageImage(conversationId, user.id, file)
      handleSend(path)
      toast.success('Photo envoyée')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload impossible')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={cn('p-4 border-t border-gray-200 flex gap-2 bg-white', className)}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageSelect}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading || isPending}
        className="h-9 w-9 border border-gray-200 flex items-center justify-center hover:border-black disabled:opacity-50"
        title="Envoyer une photo"
      >
        <ImagePlus className="h-4 w-4" />
      </button>
      <input
        type="text"
        placeholder="Écrire un message..."
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
        className="flex-1 h-9 px-3 rounded-none border border-gray-200 text-sm bg-white text-black placeholder:text-gray-400 outline-none focus:border-black transition-colors"
      />
      <button
        type="button"
        onClick={() => handleSend()}
        disabled={isPending || uploading}
        className="h-9 w-9 bg-black text-white flex items-center justify-center disabled:opacity-50"
      >
        <Send className="h-4 w-4" />
      </button>
    </div>
  )
}
