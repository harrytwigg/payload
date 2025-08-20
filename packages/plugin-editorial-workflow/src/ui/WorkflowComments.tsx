'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { useState } from 'react'

import type { WorkflowComment } from '../types.js'

export const WorkflowCommentsComponent: React.FC = () => {
  const documentInfo = useDocumentInfo()
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(false)

  // This would be fetched from the API based on the document
  const comments: WorkflowComment[] = [
    {
      id: '1',
      content: 'The intro paragraph needs some work. Please revise for clarity.',
      resolved: false,
      timestamp: '2024-01-16T14:30:00Z',
      user: '2', // Use string ID instead of object
    },
    {
      id: '2',
      content: 'Updated the intro. Please review.',
      resolved: false,
      timestamp: '2024-01-16T16:00:00Z',
      user: '1', // Use string ID instead of object
    },
  ]

  const handleSubmitComment = async () => {
    if (!newComment.trim()) {
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/editorial-workflow/comments', {
        body: JSON.stringify({
          id: documentInfo.id,
          collection: documentInfo.collectionSlug,
          content: newComment,
        }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })

      if (response.ok) {
        setNewComment('')
        // Refresh comments
        window.location.reload()
      } else {
        throw new Error('Failed to submit comment')
      }
    } catch (_error) {
      alert('Failed to submit comment')
    } finally {
      setLoading(false)
    }
  }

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
    <div className="comments">
      <h4 style={{ fontSize: '14px', fontWeight: '600', margin: '0 0 16px 0' }}>
        Comments & Feedback
      </h4>

      {/* Add new comment */}
      <div className="new-comment" style={{ marginBottom: '24px' }}>
        <label
          htmlFor="new-comment-textarea"
          style={{
            display: 'block',
            fontSize: '14px',
            fontWeight: '500',
            marginBottom: '8px',
          }}
        >
          Add a comment
        </label>
        <textarea
          aria-label="Add a comment"
          id="new-comment-textarea"
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          style={{
            border: '1px solid #D1D5DB',
            borderRadius: '6px',
            fontSize: '14px',
            minHeight: '80px',
            padding: '8px 12px',
            resize: 'vertical',
            width: '100%',
          }}
          value={newComment}
        />
        <button
          disabled={loading || !newComment.trim()}
          onClick={handleSubmitComment}
          style={{
            backgroundColor: '#3B82F6',
            border: 'none',
            borderRadius: '6px',
            color: 'white',
            cursor: loading || !newComment.trim() ? 'not-allowed' : 'pointer',
            fontSize: '14px',
            marginTop: '8px',
            opacity: loading || !newComment.trim() ? 0.6 : 1,
            padding: '8px 16px',
          }}
          type="button"
        >
          {loading ? 'Adding...' : 'Add Comment'}
        </button>
      </div>

      {/* Existing comments */}
      {comments.length === 0 ? (
        <p style={{ color: '#6B7280', fontSize: '14px' }}>No comments yet</p>
      ) : (
        <div className="comments-list">
          {comments.map((comment) => (
            <div
              className="comment"
              key={comment.id}
              style={{
                backgroundColor: comment.resolved ? '#F0F9FF' : '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                marginBottom: '12px',
                padding: '16px',
              }}
            >
              <div
                className="comment-header"
                style={{
                  alignItems: 'center',
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: '8px',
                }}
              >
                <div className="comment-meta" style={{ color: '#6B7280', fontSize: '12px' }}>
                  {getUserName(comment.user)} • {formatDate(comment.timestamp)}
                </div>
                {comment.resolved && (
                  <span
                    style={{
                      backgroundColor: '#D1FAE5',
                      borderRadius: '12px',
                      color: '#059669',
                      fontSize: '12px',
                      padding: '2px 8px',
                    }}
                  >
                    Resolved
                  </span>
                )}
              </div>

              <div
                className="comment-content"
                style={{
                  color: '#374151',
                  fontSize: '14px',
                  lineHeight: '1.5',
                }}
              >
                {comment.content}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
