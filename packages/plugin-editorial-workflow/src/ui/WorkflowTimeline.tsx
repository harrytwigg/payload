'use client'

import { useDocumentInfo } from '@payloadcms/ui'

import type { WorkflowHistoryEntry } from '../types.js'

export const WorkflowTimelineComponent: React.FC = () => {
  const _documentInfo = useDocumentInfo()

  // This would be fetched from the API based on the document
  const history: WorkflowHistoryEntry[] = [
    {
      action: 'Created',
      timestamp: '2024-01-15T10:00:00Z',
      toStage: 'draft',
      user: '1', // Use string ID instead of object
    },
    {
      action: 'Submit for Review',
      fromStage: 'draft',
      timestamp: '2024-01-16T14:30:00Z',
      toStage: 'review',
      user: '1', // Use string ID instead of object
    },
  ]

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const getUserName = (user: Record<string, unknown> | string): string => {
    if (typeof user === 'string') {
      return `User ${user}` // Could fetch user details from API
    }
    return (user.email as string) || (user.name as string) || 'Unknown User'
  }

  return (
    <div className="timeline">
      <h4 style={{ fontSize: '14px', fontWeight: '600', margin: '0 0 16px 0' }}>
        Workflow Timeline
      </h4>

      {history.length === 0 ? (
        <p style={{ color: '#6B7280', fontSize: '14px' }}>No workflow history available</p>
      ) : (
        <div className="timeline-entries">
          {history.map((entry, index) => (
            <div
              className="timeline-entry"
              key={index}
              style={{
                alignItems: 'flex-start',
                borderBottom: index < history.length - 1 ? '1px solid #E5E7EB' : 'none',
                display: 'flex',
                marginBottom: '16px',
                paddingBottom: '16px',
              }}
            >
              <div
                className="timeline-marker"
                style={{
                  backgroundColor: '#3B82F6',
                  borderRadius: '50%',
                  flexShrink: 0,
                  height: '8px',
                  marginRight: '12px',
                  marginTop: '6px',
                  width: '8px',
                }}
              />

              <div className="timeline-content" style={{ flex: 1 }}>
                <div className="timeline-action" style={{ fontSize: '14px', fontWeight: '500' }}>
                  {entry.action}
                  {entry.fromStage && entry.toStage && (
                    <span style={{ color: '#6B7280', fontWeight: 'normal' }}>
                      {' '}
                      from {entry.fromStage} to {entry.toStage}
                    </span>
                  )}
                  {!entry.fromStage && entry.toStage && (
                    <span style={{ color: '#6B7280', fontWeight: 'normal' }}>
                      {' '}
                      as {entry.toStage}
                    </span>
                  )}
                </div>

                <div
                  className="timeline-meta"
                  style={{ color: '#6B7280', fontSize: '12px', marginTop: '4px' }}
                >
                  {getUserName(entry.user)} • {formatDate(entry.timestamp)}
                </div>

                {entry.comment && (
                  <div
                    className="timeline-comment"
                    style={{
                      backgroundColor: '#F9FAFB',
                      borderRadius: '6px',
                      fontSize: '13px',
                      marginTop: '8px',
                      padding: '8px 12px',
                    }}
                  >
                    {entry.comment}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
