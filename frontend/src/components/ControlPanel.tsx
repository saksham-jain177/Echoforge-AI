//block1 - Control surface geared for non-technical use
import type { FormEvent } from 'react'

interface ControlPanelProps {
  isRecording: boolean
  premiumKeyProvided: boolean
  onMicToggle: () => void
  onReset: () => void
  onPremiumToggle: () => void
  onPromptSubmit: (text: string) => void
}

const ControlPanel = ({
  isRecording,
  premiumKeyProvided,
  onMicToggle,
  onReset,
  onPremiumToggle,
  onPromptSubmit,
}: ControlPanelProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const text = ((formData.get('manualPrompt') as string) ?? '').trim()
    if (text) {
      onPromptSubmit(text)
    }
    event.currentTarget.reset()
  }

  return (
    <section className="control-panel" aria-label="Session controls">
      <div className="mic-toggle-wrapper">
        <button
          type="button"
          className={`mic-toggle ${isRecording ? 'mic-toggle--recording' : ''}`}
          onClick={onMicToggle}
          title={isRecording ? 'Stop recording' : 'Start recording'}
        >
          <span className="mic-toggle__icon" aria-hidden="true" />
        </button>
        <div>
          <p className="mic-state-label">{isRecording ? 'Recording… tap again to stop' : 'Tap to record audio'}</p>
          <p className="mic-state-helper">One button handles everything. No menus, no jargon.</p>
        </div>
        <button type="button" className="chip-button" onClick={onReset} title="Clear transcript">
          Reset answers
        </button>
      </div>

      <form className="manual-input" onSubmit={handleSubmit} title="Optional text entry">
        <label htmlFor="manualPrompt">Prefer typing?</label>
        <textarea id="manualPrompt" name="manualPrompt" placeholder="Type the question if you can’t speak right now" />
        <div className="manual-input__actions">
          <button type="submit" className="chip-button">
            Save text
          </button>
        </div>
      </form>

      <div className="premium-toggle" role="status">
        <label className="toggle" aria-live="polite" title="Switch between free and premium models">
          <input type="checkbox" checked={premiumKeyProvided} onChange={onPremiumToggle} />
          <span>Use premium OpenRouter model (requires your key)</span>
        </label>
        <p className="muted-text">Leave it off to keep everything zero-cost.</p>
      </div>
    </section>
  )
}

export default ControlPanel
