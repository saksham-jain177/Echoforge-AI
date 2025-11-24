//block1 - Status display summarizing bot lifecycle phases for end users
import type { BotState } from '../types/conversation'

interface StateIndicatorProps {
  state: BotState
  title: string
  helper: string
}

const descriptiveLabels: Record<BotState, string> = {
  idle: 'Idle',
  listening: 'Listening',
  processing: 'Processing',
  speaking: 'Speaking',
}

const StateIndicator = ({ state, title, helper }: StateIndicatorProps) => (
  <div className="state-indicator" role="status">
    <div className="state-badge">
      <span className={`state-dot ${state}`} aria-hidden="true" />
      {descriptiveLabels[state]}
    </div>
    <h2>{title}</h2>
    <p>{helper}</p>
  </div>
)

export default StateIndicator
