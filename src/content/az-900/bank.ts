import { questionSchema, type Question } from '../../exam/types'
import cloud from './cloud.json'
import azure from './azure.json'
import governance from './governance.json'
import interactive from './interactive.json'

export const questionBank: Question[] = [
  ...cloud,
  ...azure,
  ...governance,
  ...questionSchema.array().parse(interactive),
]
