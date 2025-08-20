import type { EditorialWorkflowPluginConfig, WorkflowConfig } from './types.js'

export const defaultWorkflows: Record<string, WorkflowConfig> = {
  simple: {
    name: 'Simple Workflow',
    slug: 'simple',
    defaultStage: 'draft',
    description: 'A basic workflow with just draft and published stages',
    finalStage: 'published',
    notifications: {
      onComment: false,
      onDeadline: false,
      onStageChange: true,
    },
    stages: [
      {
        name: 'Draft',
        slug: 'draft',
        actions: [
          {
            name: 'Publish',
            slug: 'publish',
            permissions: ['editor', 'admin'],
            requiresComment: false,
            targetStage: 'published',
          },
        ],
        color: '#6B7280',
        description: 'Content is being written',
        permissions: {
          canEdit: ['editor', 'author', 'admin'],
          canView: ['editor', 'author', 'admin'],
        },
      },
      {
        name: 'Published',
        slug: 'published',
        actions: [
          {
            name: 'Unpublish',
            slug: 'unpublish',
            permissions: ['admin'],
            requiresComment: false,
            targetStage: 'draft',
          },
        ],
        color: '#10B981',
        description: 'Content is live',
        permissions: {
          canEdit: ['admin'],
          canView: ['editor', 'author', 'admin'],
        },
      },
    ],
  },
  standard: {
    name: 'Standard Editorial Workflow',
    slug: 'standard',
    defaultStage: 'draft',
    description:
      'A typical editorial workflow with draft, review, approval, and publication stages',
    finalStage: 'published',
    notifications: {
      onComment: true,
      onDeadline: true,
      onStageChange: true,
    },
    stages: [
      {
        name: 'Draft',
        slug: 'draft',
        actions: [
          {
            name: 'Submit for Review',
            slug: 'submit-for-review',
            requiresComment: false,
            targetStage: 'review',
          },
        ],
        color: '#6B7280',
        description: 'Content is being written and edited',
        permissions: {
          canEdit: ['editor', 'author', 'admin'],
          canView: ['editor', 'author', 'admin', 'reviewer'],
        },
      },
      {
        name: 'Under Review',
        slug: 'review',
        actions: [
          {
            name: 'Approve',
            slug: 'approve',
            permissions: ['editor', 'admin', 'reviewer'],
            requiresComment: false,
            targetStage: 'approved',
          },
          {
            name: 'Request Changes',
            slug: 'request-changes',
            permissions: ['editor', 'admin', 'reviewer'],
            requiresComment: true,
            targetStage: 'draft',
          },
        ],
        color: '#F59E0B',
        deadline: {
          days: 3,
        },
        description: 'Content is being reviewed by editors',
        permissions: {
          canApprove: ['editor', 'admin', 'reviewer'],
          canEdit: ['editor', 'admin'],
          canView: ['editor', 'author', 'admin', 'reviewer'],
        },
      },
      {
        name: 'Approved',
        slug: 'approved',
        actions: [
          {
            name: 'Publish',
            slug: 'publish',
            permissions: ['admin', 'publisher'],
            requiresComment: false,
            targetStage: 'published',
          },
          {
            name: 'Hold Publication',
            slug: 'hold',
            permissions: ['admin', 'publisher'],
            requiresComment: true,
            targetStage: 'review',
          },
        ],
        color: '#10B981',
        description: 'Content has been approved and is ready for publication',
        permissions: {
          canApprove: ['admin', 'publisher'],
          canEdit: ['admin'],
          canView: ['editor', 'author', 'admin', 'reviewer', 'publisher'],
        },
      },
      {
        name: 'Published',
        slug: 'published',
        actions: [
          {
            name: 'Unpublish',
            slug: 'unpublish',
            permissions: ['admin', 'publisher'],
            requiresComment: true,
            targetStage: 'approved',
          },
          {
            name: 'Archive',
            slug: 'archive',
            permissions: ['admin'],
            requiresComment: false,
            targetStage: 'archived',
          },
        ],
        color: '#3B82F6',
        description: 'Content is live and published',
        permissions: {
          canEdit: ['admin'],
          canView: ['editor', 'author', 'admin', 'reviewer', 'publisher'],
        },
      },
      {
        name: 'Archived',
        slug: 'archived',
        actions: [
          {
            name: 'Restore',
            slug: 'restore',
            permissions: ['admin'],
            requiresComment: false,
            targetStage: 'approved',
          },
        ],
        color: '#9CA3AF',
        description: 'Content has been archived',
        permissions: {
          canEdit: ['admin'],
          canView: ['admin'],
        },
      },
    ],
  },
}

export const defaultPluginConfig: Partial<EditorialWorkflowPluginConfig> = {
  commentsCollection: 'wf-comms',
  defaultWorkflow: 'standard',
  enableComments: true,
  enableDeadlines: true,
  historyCollection: 'wf-hist',
  notifications: {
    channels: ['in-app', 'email'],
    enabled: true,
  },
  ui: {
    showStatistics: true,
    showTimeline: true,
    tabbedUI: true,
  },
  workflows: defaultWorkflows,
}
