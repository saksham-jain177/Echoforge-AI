//block1 - Transcript list showing user prompts and placeholder answers
import clsx from 'classnames'
import type { Message } from '../types/conversation'
import { formatTimestamp } from '../utils/format.ts'
import { useConversationStore } from '../state/useConversationStore.ts'

interface TranscriptPanelProps {
  messages: Message[]
}

const TranscriptPanel: React.FC<TranscriptPanelProps> = ({ messages }) => {
  const updateMessage = useConversationStore((state) => state.updateMessage)

  return (
    <section className="section-card" aria-label="Conversation transcript">
      <h2>Transcript</h2>
      <div className="transcript-panel" role="log" aria-live="polite">
        {messages.map((message) => (
          <article
            key={message.id}
            className={clsx('transcript-item', {
              'transcript-item--bot': message.author === 'bot',
              'transcript-item--user': message.author === 'user',
            })}
          >
            <div className="transcript-item__meta">
              <span>{message.author === 'bot' ? 'EchoForge' : 'You'}</span>
              <span>{formatTimestamp(message.createdAt)}</span>
            </div>
            {message.author === 'bot' ? (
              <textarea
                className="transcript-edit"
                defaultValue={message.text}
                onChange={(event) => updateMessage(message.id, event.target.value)}
                aria-label="Edit bot answer"
              />
            ) : (
              <p>{message.text}</p>
            )}
            {message.cached ? <span className="badge badge--cached">Cached response</span> : null}
          </article>
        ))}
      </div>
    </section>
  )
}

export default TranscriptPanel
