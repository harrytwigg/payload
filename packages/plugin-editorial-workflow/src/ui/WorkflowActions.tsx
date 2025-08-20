'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { useState } from 'react'

import type { WorkflowAction, WorkflowStage } from '../types.js'

export const WorkflowActionsComponent: React.FC = () => {
  const documentInfo = useDocumentInfo()
  const [loading, setLoading] = useState(false)

  // This would be populated from the plugin config and current document state
  const currentStage: WorkflowStage = {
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
  }

  const handleAction = async (action: WorkflowAction) => {
    setLoading(true)
    try {
      const response = await fetch('/api/editorial-workflow/action', {
        body: JSON.stringify({
          id: documentInfo.id,
          action: action.slug,
          collection: documentInfo.collectionSlug,
        }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })

      if (response.ok) {
        // Refresh the page or update the UI
        window.location.reload()
      } else {
        throw new Error('Failed to perform action')
      }
    } catch (_error) {
      alert('Failed to perform workflow action')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="actions">
      <div className="current-stage">
        <span
          className="stage-badge"
          style={{
            backgroundColor: currentStage.color,
            borderRadius: '16px',
            color: 'white',
            fontSize: '12px',
            fontWeight: '500',
            padding: '4px 12px',
          }}
        >
          {currentStage.name}
        </span>
      </div>

      {currentStage.actions && currentStage.actions.length > 0 && (
        <div className="actions-list" style={{ marginTop: '16px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: '600', margin: '0 0 8px 0' }}>
            Available Actions
          </h4>
          {currentStage.actions.map((action) => (
            <button
              disabled={loading}
              key={action.slug}
              onClick={() => handleAction(action)}
              style={{
                backgroundColor: '#F9FAFB',
                border: '1px solid #D1D5DB',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'block',
                fontSize: '14px',
                marginBottom: '8px',
                padding: '8px 16px',
                width: '100%',
              }}
              type="button"
            >
              {loading ? 'Processing...' : action.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
