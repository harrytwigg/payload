import type { Field } from 'payload'

export interface WorkflowTimelineFieldConfig {
  showComments?: boolean
  showHistory?: boolean
}

export const WorkflowTimelineField = (_config: WorkflowTimelineFieldConfig = {}): Field => {
  return {
    name: 'timeline',
    type: 'ui',
    admin: {
      components: {
        Field: '@harrytwigg/plugin-editorial-workflow/client#WorkflowTimelineComponent',
      },
    },
    label: 'Workflow Timeline',
  }
}
