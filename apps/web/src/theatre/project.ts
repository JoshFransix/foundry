import { getProject, type IProjectConfig } from '@theatre/core'
import state from './foundry.json'

export const project = getProject('Foundry', { state: state as IProjectConfig['state'] })
