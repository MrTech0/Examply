import type { Question } from '../../exam/types'
import support from './support.json'
import hardware from './hardware.json'
import connectivity from './connectivity.json'
import systems from './systems.json'
import prevention from './prevention.json'
import tools from './tools.json'

export const questionBank: Question[] = [
  ...support,
  ...hardware,
  ...connectivity,
  ...systems,
  ...prevention,
  ...tools,
]
