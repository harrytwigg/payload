'use client'

import { Button, toast, useAuth, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import React, { useCallback, useState } from 'react'

interface WorkflowAction {
  name: string
  permissions?: string[]
  requiresComment: boolean
  slug: string
  targetStage: string
}

interface WorkflowStatus {
  assignee?: string
  deadline?: string
  modified?: string
  modifiedBy?: string
  stage: string
  wf: string
}

export const WorkflowPublishButton: React.FC = () => {
  const { id, collectionSlug, data, setData } = useDocumentInfo()
  const { user } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [availableActions, setAvailableActions] = useState<WorkflowAction[]>([])

  // Get form fields
  const wfField = useFormFields(([fields]) => fields?.wf)
  const _titleField = useFormFields(([fields]) => fields?.title)

  // Get current workflow status from form data
  const workflowData = wfField?.value as { status?: WorkflowStatus } | undefined
  const currentStage = workflowData?.status?.stage || 'draft'
  const currentWorkflow = workflowData?.status?.wf || 'standard'

  // Define workflow actions based on current stage
  const getAvailableActions = useCallback((stage: string): WorkflowAction[] => {
    const actionMap: Record<string, WorkflowAction[]> = {
      approved: [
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
      archived: [
        {
          name: 'Restore',
          slug: 'restore',
          permissions: ['admin'],
          requiresComment: false,
          targetStage: 'approved',
        },
      ],
      draft: [
        {
          name: 'Submit for Review',
          slug: 'submit-for-review',
          requiresComment: false,
          targetStage: 'review',
        },
      ],
      published: [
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
      review: [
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
    }

    return actionMap[stage] || []
  }, [])

  React.useEffect(() => {
    setAvailableActions(getAvailableActions(currentStage))
  }, [currentStage, getAvailableActions])

  const handleWorkflowAction = useCallback(
    async (action: WorkflowAction) => {
      if (!id || !collectionSlug) {
        return
      }

      setIsLoading(true)

      try {
        // Check if comment is required
        let comment = ''
        if (action.requiresComment) {
          comment = prompt(`Please provide a comment for "${action.name}":`) || ''
          if (!comment.trim()) {
            toast.error('Comment is required for this action')
            setIsLoading(false)
            return
          }
        }

        // Update the workflow status via form field
        const newWorkflowStatus: WorkflowStatus = {
          assignee: workflowData?.status?.assignee,
          deadline: workflowData?.status?.deadline,
          modified: new Date().toISOString(),
          modifiedBy: String(user?.id || ''),
          stage: action.targetStage,
          wf: currentWorkflow,
        }

        // Update form field value using dispatchFields
        // This will trigger a form update which should save the new workflow status
        window.dispatchEvent(
          new CustomEvent('payload-update-field', {
            detail: {
              path: 'wf.status',
              value: newWorkflowStatus,
            },
          }),
        )

        // Call the workflow action endpoint
        const workflowResponse = await fetch('/api/editorial-workflow/action', {
          body: JSON.stringify({
            id: String(id),
            action: action.slug,
            collection: collectionSlug,
            comment: comment || null,
            from: currentStage,
            to: action.targetStage,
            workflow: currentWorkflow,
          }),
          headers: {
            'Content-Type': 'application/json',
          },
          method: 'POST',
        })

        if (!workflowResponse.ok) {
          const errorData = await workflowResponse.json()
          toast.error(`Failed to execute workflow action: ${errorData.error || 'Unknown error'}`)
          return
        }

        const result = await workflowResponse.json()
        if (!result.success) {
          toast.error('Workflow action failed')
          return
        }

        toast.success(`Successfully moved to ${action.targetStage}`)

        // Update the document data with new workflow status to reflect changes immediately
        const updatedData = {
          ...data,
          wf: {
            ...data?.wf,
            status: {
              ...data?.wf?.status,
              modified: new Date().toISOString(),
              modifiedBy: user?.id,
              stage: action.targetStage,
              wf: currentWorkflow,
            },
          },
        }
        setData(updatedData)
      } catch (_error) {
        toast.error('Failed to execute workflow action')
      } finally {
        setIsLoading(false)
      }
    },
    [id, collectionSlug, currentStage, currentWorkflow, workflowData, user, data, setData],
  )

  const getStageColor = (stage: string): string => {
    const colors: Record<string, string> = {
      approved: '#10B981',
      archived: '#9CA3AF',
      draft: '#6B7280',
      published: '#3B82F6',
      review: '#F59E0B',
    }
    return colors[stage] || '#6B7280'
  }

  const isPublishStage = currentStage === 'published'

  return (
    <div style={{ alignItems: 'center', display: 'flex', gap: '12px' }}>
      {/* Current Stage Badge */}
      <div
        style={{
          backgroundColor: getStageColor(currentStage),
          borderRadius: '16px',
          color: 'white',
          fontSize: '12px',
          fontWeight: '600',
          padding: '4px 12px',
          textTransform: 'capitalize',
        }}
      >
        {currentStage}
      </div>

      {/* Workflow Actions */}
      {availableActions.map((action) => (
        <Button
          buttonStyle={action.slug === 'publish' ? 'primary' : 'secondary'}
          disabled={isLoading}
          key={action.slug}
          onClick={() => handleWorkflowAction(action)}
          size="small"
        >
          {isLoading ? 'Processing...' : action.name}
        </Button>
      ))}

      {/* Show published indicator */}
      {isPublishStage && (
        <div style={{ color: '#10B981', fontSize: '14px', fontWeight: '600' }}>✓ Published</div>
      )}
    </div>
  )
}
