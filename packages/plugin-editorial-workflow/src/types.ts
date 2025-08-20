import type { DocumentInfoContext } from '@payloadcms/ui'
import type {
  CollectionConfig,
  CollectionSlug,
  Field,
  GlobalConfig,
  GlobalSlug,
  PayloadRequest,
  User,
} from 'payload'

export type WorkflowStage = {
  actions?: WorkflowAction[]
  autoProgress?: boolean // Auto-progress to next stage
  color: string
  deadline?: {
    days?: number
    hours?: number
  }
  description?: string
  name: string
  permissions?: {
    canApprove?: string[] // Array of role names
    canEdit?: string[] // Array of role names
    canView?: string[] // Array of role names
  }
  slug: string
}

export type WorkflowAction = {
  description?: string
  name: string
  permissions?: string[] // Array of role names
  requiresComment?: boolean
  slug: string
  targetStage?: string
}

export type WorkflowConfig = {
  defaultStage?: string
  description?: string
  finalStage?: string
  name: string
  notifications?: {
    onComment?: boolean
    onDeadline?: boolean
    onStageChange?: boolean
  }
  slug: string
  stages: WorkflowStage[]
}

export type NotificationChannel = 'email' | 'in-app' | 'slack' | 'webhook'

export type NotificationConfig = {
  channels?: NotificationChannel[]
  email?: {
    from?: string
    templates?: {
      comment?: string
      deadline?: string
      stageChange?: string
    }
  }
  enabled: boolean
  slack?: {
    channel?: string
    username?: string
    webhookUrl?: string
  }
  webhook?: {
    headers?: Record<string, string>
    url?: string
  }
}

export type EditorialWorkflowPluginConfig = {
  /**
   * Collections to enable editorial workflow for
   */
  collections?: CollectionSlug[]
  /**
   * Collection to store comments (defaults to 'comments')
   */
  commentsCollection?: string
  /**
   * Default workflow to use if none specified
   */
  defaultWorkflow?: string
  /**
   * Enable comment system
   */
  enableComments?: boolean
  /**
   * Enable deadline tracking
   */
  enableDeadlines?: boolean
  /**
   * Globals to enable editorial workflow for
   */
  globals?: GlobalSlug[]
  /**
   * Collection to store workflow history (defaults to 'history')
   */
  historyCollection?: string
  /**
   * Notification settings
   */
  notifications?: NotificationConfig
  /**
   * UI customization options
   */
  ui?: {
    /**
     * Custom field overrides
     */
    fields?: (args: { defaultFields: Field[] }) => Field[]
    /**
     * Show workflow statistics
     */
    showStatistics?: boolean
    /**
     * Show workflow timeline in admin
     */
    showTimeline?: boolean
    /**
     * Use tabbed interface for workflow fields
     */
    tabbedUI?: boolean
  }
  /**
   * Workflow configurations
   */
  workflows?: Record<string, WorkflowConfig>
}

export type WorkflowStatus = {
  assignee?: string | User
  comments?: WorkflowComment[]
  deadline?: string
  history?: WorkflowHistoryEntry[]
  lastModified?: string
  lastModifiedBy?: string | User
  stage?: string
  workflow?: string
}

export type WorkflowHistoryEntry = {
  action: string
  comment?: string
  fromStage?: string
  id?: string
  metadata?: Record<string, any>
  timestamp: string
  toStage?: string
  user: string | User
}

export type WorkflowComment = {
  content: string
  id?: string
  metadata?: Record<string, any>
  replies?: WorkflowComment[]
  resolved?: boolean
  timestamp: string
  user: string | User
}

export type WorkflowNotification = {
  document: {
    collection: string
    id: string
    title?: string
  }
  id?: string
  message: string
  metadata?: Record<string, any>
  read?: boolean
  recipient: string | User
  stage?: string
  timestamp: string
  type: 'assignment' | 'comment' | 'deadline' | 'stage_change'
  workflow: string
}

// Context types for hooks and actions
export type WorkflowContext = {
  collection?: CollectionConfig
  currentStage?: WorkflowStage
  doc: any
  global?: GlobalConfig
  nextStage?: WorkflowStage
  req: PayloadRequest
  user: User
  workflow: WorkflowConfig
}

// Hook types
export type BeforeStageChange = (
  args: {
    fromStage?: WorkflowStage
    toStage: WorkflowStage
  } & WorkflowContext,
) => boolean | Promise<boolean>

export type AfterStageChange = (
  args: {
    fromStage?: WorkflowStage
    toStage: WorkflowStage
  } & WorkflowContext,
) => Promise<void> | void

export type BeforeNotification = (args: {
  context: WorkflowContext
  notification: WorkflowNotification
}) => null | Promise<null | WorkflowNotification> | WorkflowNotification

export type AfterNotification = (args: {
  context: WorkflowContext
  notification: WorkflowNotification
  sent: boolean
}) => Promise<void> | void

// Extended plugin config with hooks
export interface EditorialWorkflowPluginConfigWithHooks extends EditorialWorkflowPluginConfig {
  hooks?: {
    afterNotification?: AfterNotification
    afterStageChange?: AfterStageChange
    beforeNotification?: BeforeNotification
    beforeStageChange?: BeforeStageChange
  }
}

// Re-export common types from DocumentInfoContext that might be useful
export type PartialDocumentInfoContext = Pick<
  DocumentInfoContext,
  | 'collectionSlug'
  | 'docPermissions'
  | 'globalSlug'
  | 'hasPublishedDoc'
  | 'hasPublishPermission'
  | 'hasSavePermission'
  | 'id'
  | 'initialData'
  | 'initialState'
  | 'preferencesKey'
  | 'title'
  | 'versionCount'
>
