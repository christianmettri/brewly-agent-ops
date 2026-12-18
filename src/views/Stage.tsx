import { Companion } from './Companion'
import { Ops } from './Ops'

export function Stage() {
  return (
    <div className="stage-board">
      <div className="stage-phone">
        <Companion />
      </div>
      <div className="stage-ops">
        <Ops />
      </div>
    </div>
  )
}
