import type { Field } from 'payload'

import type { WorkflowConfig } from '../../types.js'

export interface WorkflowStatusFieldConfig {
  defaultWorkflow?: string
  enableComments?: boolean
  enableDeadlines?: boolean
  workflows?: Record<string, WorkflowConfig>
}

export const WorkflowStatusField = (config: WorkflowStatusFieldConfig = {}): Field => {
  return {
    name: 'status',
    type: 'group',
    admin: {
      description: 'Current workflow status and assignment information',
    },
    fields: [
      {
        name: 'wf',
        type: 'select',
        admin: {
          description: 'The workflow type for this content',
        },
        defaultValue: config.defaultWorkflow || 'standard',
        label: 'Workflow Type',
        options: Object.entries(config.workflows || {}).map(([slug, workflow]) => ({
          label: workflow.name || slug,
          value: slug,
        })),
      },
      {
        name: 'stage',
        type: 'select',
        admin: {
          description: 'Current stage in the workflow',
        },
        defaultValue: 'draft',
        label: 'Current Stage',
        options: [
          { label: 'Draft', value: 'draft' },
          { label: 'Under Review', value: 'review' },
          { label: 'Approved', value: 'approved' },
          { label: 'Published', value: 'published' },
          { label: 'Archived', value: 'archived' },
        ],
      },
      {
        name: 'assignee',
        type: 'relationship',
        admin: {
          description: 'User responsible for the current stage',
        },
        label: 'Assigned To',
        relationTo: 'users',
      },
      ...(config.enableDeadlines
        ? [
            {
              name: 'deadline',
              type: 'date',
              admin: {
                date: {
                  pickerAppearance: 'dayAndTime',
                },
                description: 'Deadline for the current stage',
              },
              label: 'Deadline',
            } as Field,
          ]
        : []),
      {
        name: 'modified',
        type: 'date',
        admin: {
          description: 'When the workflow status was last updated',
          readOnly: true,
        },
        label: 'Last Modified',
      },
      {
        name: 'modifiedBy',
        type: 'relationship',
        admin: {
          description: 'Who last updated the workflow status',
          readOnly: true,
        },
        label: 'Last Modified By',
        relationTo: 'users',
      },
    ],
    label: 'Workflow Status',
  }
}
