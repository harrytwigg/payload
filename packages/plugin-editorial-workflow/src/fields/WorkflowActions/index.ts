import type { Field } from 'payload'

import type { WorkflowConfig } from '../../types.js'

export interface WorkflowActionsFieldConfig {
  currentStage?: string
  userRoles?: string[]
  workflows?: Record<string, WorkflowConfig>
}

export const WorkflowActionsField = (_config: WorkflowActionsFieldConfig = {}): Field => {
  return {
    name: 'actions',
    type: 'ui',
    admin: {
      components: {
        Field: '@harrytwigg/plugin-editorial-workflow/client#WorkflowActionsComponent',
      },
    },
    label: 'Workflow Actions',
  }
}
