import type { Question } from '../../exam/types'
import cloud from './cloud.json'
import azure from './azure.json'
import governance from './governance.json'

export const questionBank: Question[] = [...cloud, ...azure, ...governance]
