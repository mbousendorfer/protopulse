// The workspace module (Admin): connected profiles, team and notifications plug into the core here, like an agent's.
import type { AgentModule } from '../../app/agent-module'
import { tokenExpiry, onResolveToken, onUndoToken, TOKEN_EVENT } from './token'

const workspace: AgentModule = {
  id: 'workspace',
  script: [{ id: TOKEN_EVENT, order: 15, history: true, always: true, agent: 'atlas', tag: 'access', label: 'Atlas · LinkedIn access expires in 5 days', run: tokenExpiry }],
  onResolve: onResolveToken,
  onUndo: onUndoToken,
  triggers: [{ event: TOKEN_EVENT, to: '/' }],
}

export default workspace
