import { questionSchema, type Question } from '../../exam/types'
import support from './support.json'
import hardware from './hardware.json'
import connectivity from './connectivity.json'
import systems from './systems.json'
import prevention from './prevention.json'
import tools from './tools.json'
import interactiveNetwork from './interactive-network.json'
import interactiveSupport from './interactive-support.json'

export const questionBank: Question[] = [
  ...support,
  ...hardware,
  ...connectivity,
  ...systems,
  ...prevention,
  ...tools,
  ...questionSchema.array().parse([...interactiveNetwork, ...interactiveSupport]),
]
