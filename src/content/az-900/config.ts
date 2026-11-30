import type { ExamDefinition } from '../../exam/types'

export const exam: ExamDefinition = {
  id: 'az-900',
  title: 'Microsoft Azure Fundamentals',
  provider: 'Microsoft',
  version: '2026-07-20',
  durationMinutes: 45,
  questionsPerAttempt: 50,
  sets: [1, 2, 3, 4, 5],
  domains: [
    { id: 'cloud', label: 'Conceptos de la nube', quota: 14, minPercent: 25, maxPercent: 30 },
    {
      id: 'azure',
      label: 'Arquitectura y servicios de Azure',
      quota: 19,
      minPercent: 35,
      maxPercent: 40,
    },
    {
      id: 'governance',
      label: 'Administración y gobernanza de Azure',
      quota: 17,
      minPercent: 30,
      maxPercent: 35,
    },
  ],
}

export const officialSourceHosts = ['learn.microsoft.com']
