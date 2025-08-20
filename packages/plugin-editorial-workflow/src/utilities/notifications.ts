import type { PayloadRequest } from 'payload'

import type { NotificationConfig, WorkflowContext, WorkflowNotification } from '../types.js'

/**
 * Send a workflow notification
 */
export async function sendNotification(
  req: PayloadRequest,
  notification: WorkflowNotification,
  config: NotificationConfig,
): Promise<boolean> {
  if (!config.enabled) {return false}

  const channels = config.channels || ['in-app']
  let sent = false

  for (const channel of channels) {
    try {
      switch (channel) {
        case 'email':
          sent = (await sendEmailNotification(req, notification, config)) || sent
          break
        case 'in-app':
          sent = (await sendInAppNotification(req, notification)) || sent
          break
        case 'slack':
          sent = (await sendSlackNotification(req, notification, config)) || sent
          break
        case 'webhook':
          sent = (await sendWebhookNotification(req, notification, config)) || sent
          break
      }
    } catch (error) {
      req.payload.logger.error({
        err: error,
        msg: `Failed to send ${channel} notification`,
      })
    }
  }

  return sent
}

/**
 * Send email notification
 */
async function sendEmailNotification(
  req: PayloadRequest,
  notification: WorkflowNotification,
  config: NotificationConfig,
): Promise<boolean> {
  if (!config.email || !req.payload.sendEmail) {return false}

  try {
    const recipient =
      typeof notification.recipient === 'string'
        ? notification.recipient
        : notification.recipient.email

    if (!recipient) {return false}

    await req.payload.sendEmail({
      from: config.email.from || 'noreply@example.com',
      html: generateEmailHTML(notification),
      subject: `Workflow Update: ${notification.document.title || notification.document.id}`,
      to: recipient,
    })

    return true
  } catch (error) {
    req.payload.logger.error({
      err: error,
      msg: 'Failed to send email notification',
    })
    return false
  }
}

/**
 * Send Slack notification
 */
async function sendSlackNotification(
  req: PayloadRequest,
  notification: WorkflowNotification,
  config: NotificationConfig,
): Promise<boolean> {
  if (!config.slack?.webhookUrl) {return false}

  try {
    const response = await fetch(config.slack.webhookUrl, {
      body: JSON.stringify({
        attachments: [
          {
            color: getNotificationColor(notification.type),
            fields: [
              {
                short: true,
                title: 'Document',
                value: notification.document.title || notification.document.id,
              },
              {
                short: true,
                title: 'Collection',
                value: notification.document.collection,
              },
              {
                short: true,
                title: 'Workflow',
                value: notification.workflow,
              },
              {
                short: true,
                title: 'Stage',
                value: notification.stage || 'N/A',
              },
            ],
          },
        ],
        channel: config.slack.channel,
        text: notification.message,
        username: config.slack.username || 'Payload Workflow',
      }),
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })

    return response.ok
  } catch (error) {
    req.payload.logger.error({
      err: error,
      msg: 'Failed to send Slack notification',
    })
    return false
  }
}

/**
 * Send webhook notification
 */
async function sendWebhookNotification(
  req: PayloadRequest,
  notification: WorkflowNotification,
  config: NotificationConfig,
): Promise<boolean> {
  if (!config.webhook?.url) {return false}

  try {
    const response = await fetch(config.webhook.url, {
      body: JSON.stringify(notification),
      headers: {
        'Content-Type': 'application/json',
        ...config.webhook.headers,
      },
      method: 'POST',
    })

    return response.ok
  } catch (error) {
    req.payload.logger.error({
      err: error,
      msg: 'Failed to send webhook notification',
    })
    return false
  }
}

/**
 * Send in-app notification (store in database)
 */
async function sendInAppNotification(
  req: PayloadRequest,
  notification: WorkflowNotification,
): Promise<boolean> {
  try {
    await req.payload.create({
      collection: 'notifications',
      data: notification,
    })
    return true
  } catch (error) {
    req.payload.logger.error({
      err: error,
      msg: 'Failed to create in-app notification',
    })
    return false
  }
}

/**
 * Generate email HTML content
 */
function generateEmailHTML(notification: WorkflowNotification): string {
  return `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #2563eb;">Workflow Update</h2>

          <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Message:</strong> ${notification.message}</p>

            <div style="margin-top: 15px;">
              <p><strong>Document:</strong> ${notification.document.title || notification.document.id}</p>
              <p><strong>Collection:</strong> ${notification.document.collection}</p>
              <p><strong>Workflow:</strong> ${notification.workflow}</p>
              ${notification.stage ? `<p><strong>Stage:</strong> ${notification.stage}</p>` : ''}
            </div>
          </div>

          <p style="color: #6b7280; font-size: 14px;">
            This notification was sent by Payload CMS Editorial Workflow plugin.
          </p>
        </div>
      </body>
    </html>
  `
}

/**
 * Get notification color for Slack attachments
 */
function getNotificationColor(type: WorkflowNotification['type']): string {
  switch (type) {
    case 'assignment':
      return '#8B5CF6'
    case 'comment':
      return '#10B981'
    case 'deadline':
      return '#F59E0B'
    case 'stage_change':
      return '#3B82F6'
    default:
      return '#6B7280'
  }
}

/**
 * Create notification for stage change
 */
export function createStageChangeNotification(
  context: WorkflowContext,
  fromStage?: string,
  toStage?: string,
): WorkflowNotification {
  const recipient =
    typeof context.doc.workflowStatus?.assignee === 'string'
      ? context.doc.workflowStatus.assignee
      : context.doc.workflowStatus?.assignee?.id || context.user

  return {
    type: 'stage_change',
    document: {
      id: context.doc.id,
      collection: context.collection?.slug || context.global?.slug || 'unknown',
      title: context.doc.title || context.doc.name,
    },
    message: fromStage
      ? `Document moved from "${fromStage}" to "${toStage}"`
      : `Document moved to "${toStage}"`,
    recipient,
    stage: toStage,
    timestamp: new Date().toISOString(),
    workflow: context.workflow.slug,
  }
}

/**
 * Create notification for deadline
 */
export function createDeadlineNotification(
  context: WorkflowContext,
  deadline: Date,
): WorkflowNotification {
  const recipient =
    typeof context.doc.workflowStatus?.assignee === 'string'
      ? context.doc.workflowStatus.assignee
      : context.doc.workflowStatus?.assignee?.id || context.user

  return {
    type: 'deadline',
    document: {
      id: context.doc.id,
      collection: context.collection?.slug || context.global?.slug || 'unknown',
      title: context.doc.title || context.doc.name,
    },
    message: `Deadline approaching for document (${deadline.toLocaleDateString()})`,
    recipient,
    stage: context.currentStage?.slug,
    timestamp: new Date().toISOString(),
    workflow: context.workflow.slug,
  }
}

/**
 * Create notification for new comment
 */
export function createCommentNotification(
  context: WorkflowContext,
  commentContent: string,
): WorkflowNotification {
  const recipient =
    typeof context.doc.workflowStatus?.assignee === 'string'
      ? context.doc.workflowStatus.assignee
      : context.doc.workflowStatus?.assignee?.id || context.user

  return {
    type: 'comment',
    document: {
      id: context.doc.id,
      collection: context.collection?.slug || context.global?.slug || 'unknown',
      title: context.doc.title || context.doc.name,
    },
    message: `New comment added: "${commentContent.substring(0, 100)}${commentContent.length > 100 ? '...' : ''}"`,
    recipient,
    stage: context.currentStage?.slug,
    timestamp: new Date().toISOString(),
    workflow: context.workflow.slug,
  }
}
