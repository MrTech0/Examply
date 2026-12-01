import type { ExamDefinition } from '../../exam/types'

export const exam: ExamDefinition = {
  id: '100-140',
  title: 'CCST IT Support',
  provider: 'Cisco',
  version: '2024-04',
  durationMinutes: 50,
  questionsPerAttempt: 50,
  sets: [1, 2, 3, 4, 5],
  separatePractice: true,
  domains: [
    {
      id: 'support',
      label: 'Funciones y responsabilidades del soporte de TI',
      quota: 7,
      objectives: ['1.1', '1.2', '1.3'],
    },
    {
      id: 'hardware',
      label: 'Problemas de hardware',
      quota: 10,
      objectives: ['2.1', '2.2', '2.3', '2.4', '2.5'],
    },
    {
      id: 'connectivity',
      label: 'Conectividad y acceso a recursos',
      quota: 10,
      objectives: ['3.1', '3.2', '3.3'],
    },
    {
      id: 'systems',
      label: 'Sistemas operativos y aplicaciones',
      quota: 12,
      objectives: ['4.1', '4.2', '4.3', '4.4', '4.5'],
    },
    {
      id: 'prevention',
      label: 'Amenazas comunes y prevención',
      quota: 7,
      objectives: ['5.1', '5.2', '5.3'],
    },
    {
      id: 'tools',
      label: 'Herramientas de soporte',
      quota: 4,
      objectives: ['6.1', '6.2'],
    },
  ],
}

export const officialSourceHosts = [
  'www.cisco.com',
  'learningnetwork.cisco.com',
  'www.netacad.com',
  'blogs.cisco.com',
  'help.webex.com',
  'documentation.meraki.com',
]
