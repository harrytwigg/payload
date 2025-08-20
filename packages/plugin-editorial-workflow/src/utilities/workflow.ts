import type { PayloadRequest, User } from 'payload'

import type {
  WorkflowConfig,
  WorkflowContext,
  WorkflowHistoryEntry,
  WorkflowStage,
  WorkflowStatus,
} from '../types.js'

/**
 * Check if a user has permission to perform an action on a workflow stage
 */
export function hasWorkflowPermission(
  user: User,
  stage: WorkflowStage,
  permission: 'canApprove' | 'canEdit' | 'canView',
): boolean {
  if (!user || !stage.permissions) {
    return false
  }

  const userRoles = Array.isArray(user.roles) ? user.roles : user.roles ? [user.roles] : []

  const allowedRoles = stage.permissions[permission] || []

  return userRoles.some((role) =>
    allowedRoles.includes(typeof role === 'string' ? role : role.toString()),
  )
}

/**
 * Check if a user can perform a specific workflow action
 */
export function canPerformAction(user: User, stage: WorkflowStage, actionSlug: string): boolean {
  if (!user || !stage.actions) {
    return false
  }

  const action = stage.actions.find((a) => a.slug === actionSlug)
  if (!action) {
    return false
  }

  if (!action.permissions || action.permissions.length === 0) {
    // If no permissions specified, check general stage permissions
    return hasWorkflowPermission(user, stage, 'canApprove')
  }

  const userRoles = Array.isArray(user.roles) ? user.roles : user.roles ? [user.roles] : []

  return userRoles.some((role) =>
    action.permissions!.includes(typeof role === 'string' ? role : role.toString()),
  )
}

/**
 * Get the next stage for a workflow action
 */
export function getNextStage(
  workflow: WorkflowConfig,
  currentStage: string,
  actionSlug: string,
): null | WorkflowStage {
  const stage = workflow.stages.find((s) => s.slug === currentStage)
  if (!stage) {
    return null
  }

  const action = stage.actions?.find((a) => a.slug === actionSlug)
  if (!action || !action.targetStage) {
    return null
  }

  return workflow.stages.find((s) => s.slug === action.targetStage) || null
}

/**
 * Calculate deadline for a stage
 */
export function calculateDeadline(stage: WorkflowStage, startDate?: Date): Date | null {
  if (!stage.deadline) {
    return null
  }

  const start = startDate || new Date()
  const deadline = new Date(start)

  if (stage.deadline.days) {
    deadline.setDate(deadline.getDate() + stage.deadline.days)
  }

  if (stage.deadline.hours) {
    deadline.setHours(deadline.getHours() + stage.deadline.hours)
  }

  return deadline
}

/**
 * Check if a deadline has passed
 */
export function isDeadlinePassed(deadline?: Date | string): boolean {
  if (!deadline) {
    return false
  }

  const deadlineDate = typeof deadline === 'string' ? new Date(deadline) : deadline
  return deadlineDate < new Date()
}

/**
 * Get workflow status for a document
 */
export function getWorkflowStatus(doc: Record<string, unknown>): null | WorkflowStatus {
  const workflow = doc?.workflow as Record<string, unknown>
  return (workflow?.status as WorkflowStatus) || null
}

/**
 * Update workflow status
 */
export function updateWorkflowStatus(
  doc: Record<string, unknown>,
  updates: Partial<WorkflowStatus>,
): Record<string, unknown> {
  return {
    ...doc,
    workflow: {
      ...((doc.workflow as Record<string, unknown>) || {}),
      status: {
        ...getWorkflowStatus(doc),
        ...updates,
        lastModified: new Date().toISOString(),
      },
    },
  }
}

/**
 * Create a workflow history entry
 */
export function createWorkflowHistoryEntry(
  context: WorkflowContext,
  action: string,
  fromStage?: string,
  toStage?: string,
  comment?: string,
): WorkflowHistoryEntry {
  return {
    action,
    comment,
    fromStage,
    metadata: {
      collection: context.collection?.slug,
      global: context.global?.slug,
      workflow: context.workflow.slug,
    },
    timestamp: new Date().toISOString(),
    toStage,
    user: context.user,
  }
}

/**
 * Validate workflow transition
 */
export function validateWorkflowTransition(
  workflow: WorkflowConfig,
  fromStage: string,
  toStage: string,
  user: User,
): { error?: string; valid: boolean } {
  const currentStage = workflow.stages.find((s) => s.slug === fromStage)
  const targetStage = workflow.stages.find((s) => s.slug === toStage)

  if (!currentStage) {
    return { error: `Invalid current stage: ${fromStage}`, valid: false }
  }

  if (!targetStage) {
    return { error: `Invalid target stage: ${toStage}`, valid: false }
  }

  // Check if there's a valid action that leads to the target stage
  const validAction = currentStage.actions?.find(
    (action) => action.targetStage === toStage && canPerformAction(user, currentStage, action.slug),
  )

  if (!validAction) {
    return {
      error: `No valid action available to transition from ${fromStage} to ${toStage}`,
      valid: false,
    }
  }

  return { valid: true }
}

/**
 * Get available actions for a user at a specific stage
 */
export function getAvailableActions(stage: WorkflowStage, user: User): WorkflowStage['actions'] {
  if (!stage.actions) {
    return []
  }

  return stage.actions.filter((action) => canPerformAction(user, stage, action.slug))
}

/**
 * Check if a stage is the final stage in a workflow
 */
export function isFinalStage(workflow: WorkflowConfig, stageSlug: string): boolean {
  return workflow.finalStage === stageSlug
}

/**
 * Get all users who can approve at a specific stage
 */
export async function getUsersWhoCanApprove(
  req: PayloadRequest,
  stage: WorkflowStage,
): Promise<User[]> {
  if (!stage.permissions?.canApprove) {
    return []
  }

  try {
    const result = await req.payload.find({
      collection: 'users',
      where: {
        roles: {
          in: stage.permissions.canApprove,
        },
      },
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return result.docs as any[]
  } catch (error) {
    req.payload.logger.error({ err: error, msg: 'Error finding users who can approve' })
    return []
  }
}
