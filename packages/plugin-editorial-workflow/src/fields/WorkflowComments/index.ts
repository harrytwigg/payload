import type { Field } from 'payload'

export interface WorkflowCommentsFieldConfig {
  enableReplies?: boolean
  enableResolution?: boolean
}

export const WorkflowCommentsField = (_config: WorkflowCommentsFieldConfig = {}): Field => {
  return {
    name: 'comments',
    type: 'ui',
    admin: {
      components: {
        Field: '@harrytwigg/plugin-editorial-workflow/client#WorkflowCommentsComponent',
      },
    },
    label: 'Comments & Feedback',
  }
}
