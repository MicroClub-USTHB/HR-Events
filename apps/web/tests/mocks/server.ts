import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export { mockEvents, mockWorkflows, mockMe, mockDeliveries } from './handlers'
export const server = setupServer(...handlers)
