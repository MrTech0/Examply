import type { ExamDefinition, Question } from '../exam/types'
import { exam as az900 } from './az-900/config'
import { exam as ccstItSupport } from './ccst-it-support/config'

type CatalogItem = {
  id: string
  label: string
  description: string
}

export type CatalogExam = CatalogItem & {
  kind: 'exam'
  definition: ExamDefinition
  guideUrl: string
  loadQuestions: () => Promise<readonly Question[]>
}

type Provider = CatalogItem & {
  kind: 'provider'
  children: readonly CatalogExam[]
}

type StudyArea = CatalogItem & {
  kind: 'area'
  icon: 'cloud' | 'network'
  children: readonly Provider[]
}

export type CatalogEntry = StudyArea | Provider | CatalogExam

export const studyCatalog: readonly StudyArea[] = [
  {
    kind: 'area',
    id: 'cloud',
    label: 'Cloud',
    description: 'Computación en la nube, plataformas y servicios.',
    icon: 'cloud',
    children: [
      {
        kind: 'provider',
        id: 'microsoft',
        label: 'Microsoft',
        description: 'Exámenes sobre Microsoft Azure.',
        children: [
          {
            kind: 'exam',
            id: az900.id,
            label: az900.id.toUpperCase(),
            description: az900.title,
            definition: az900,
            guideUrl:
              'https://learn.microsoft.com/es-es/credentials/certifications/resources/study-guides/az-900',
            loadQuestions: async () => (await import('./az-900/bank')).questionBank,
          },
        ],
      },
    ],
  },
  {
    kind: 'area',
    id: 'redes',
    label: 'Redes',
    description: 'Conectividad, protocolos e infraestructura de red.',
    icon: 'network',
    children: [
      {
        kind: 'provider',
        id: 'cisco',
        label: 'Cisco',
        description: 'Exámenes de soporte técnico y redes.',
        children: [
          {
            kind: 'exam',
            id: ccstItSupport.id,
            label: 'CCST IT Support (100-140)',
            description: 'Soporte a usuarios, hardware y diagnóstico de incidencias.',
            definition: ccstItSupport,
            guideUrl: 'https://learningnetwork.cisco.com/s/ccst-it-support-exam-topics',
            loadQuestions: async () => (await import('./ccst-it-support/bank')).questionBank,
          },
        ],
      },
    ],
  },
]

export function resolveStudyPath(path: string): CatalogEntry[] | null {
  if (!path) return []

  const trail: CatalogEntry[] = []
  let entries: readonly CatalogEntry[] = studyCatalog
  for (const id of path.split('/')) {
    const entry = entries.find((item) => item.id === id)
    if (!entry) return null

    trail.push(entry)
    entries = entry.kind === 'exam' ? [] : entry.children
  }
  return trail
}

export function findExamPath(examId: string): string | undefined {
  for (const area of studyCatalog) {
    const provider = area.children.find(({ children }) => children.some(({ id }) => id === examId))
    if (provider) return [area.id, provider.id, examId].join('/')
  }
}
