import type {
  CollectionConfig,
  Config,
  Field,
  GlobalConfig,
  GroupField,
  PayloadHandler,
  PayloadRequest,
  TabsField,
} from 'payload'

import { deepMergeSimple } from 'payload/shared'

import type { EditorialWorkflowPluginConfig } from './types.js'

import { WorkflowComments } from './collections/WorkflowComments.js'
import { WorkflowHistory } from './collections/WorkflowHistory.js'
import { defaultPluginConfig } from './defaults.js'
import { WorkflowActionsField } from './fields/WorkflowActions/index.js'
import { WorkflowCommentsField } from './fields/WorkflowComments/index.js'
import { WorkflowStatusField } from './fields/WorkflowStatus/index.js'
import { WorkflowTimelineField } from './fields/WorkflowTimeline/index.js'
import { translations } from './translations/index.js'

export const editorialWorkflowPlugin =
  (pluginConfig: EditorialWorkflowPluginConfig = {}) =>
  (config: Config): Config => {
    // Merge plugin config with defaults
    const mergedConfig = deepMergeSimple(
      defaultPluginConfig,
      pluginConfig,
    )

    // Create workflow fields
    const defaultFields: Field[] = [
      WorkflowStatusField({
        defaultWorkflow: mergedConfig.defaultWorkflow,
        enableComments: mergedConfig.enableComments,
        enableDeadlines: mergedConfig.enableDeadlines,
        workflows: mergedConfig.workflows,
      }),
      WorkflowActionsField({}),
      ...(mergedConfig.ui?.showTimeline ? [WorkflowTimelineField({})] : []),
      ...(mergedConfig.enableComments ? [WorkflowCommentsField({})] : []),
    ]

    const workflowFields: GroupField[] = [
      {
        name: 'wf',
        type: 'group',
        admin: {
          description: 'Manage the editorial workflow for this content',
        },
        fields: [
          ...(mergedConfig.ui?.fields && typeof mergedConfig.ui.fields === 'function'
            ? mergedConfig.ui.fields({ defaultFields })
            : defaultFields),
        ],
        label: 'Editorial Workflow',
      },
    ]

    // Add workflow collections
    const workflowCollections: CollectionConfig[] = []

    if (mergedConfig.historyCollection) {
      workflowCollections.push({
        ...WorkflowHistory,
        slug: mergedConfig.historyCollection,
      })
    }

    if (mergedConfig.commentsCollection && mergedConfig.enableComments) {
      workflowCollections.push({
        ...WorkflowComments,
        slug: mergedConfig.commentsCollection,
      })
    }

    // Add notifications collection if in-app notifications are enabled
    if (
      mergedConfig.notifications?.enabled &&
      mergedConfig.notifications.channels?.includes('in-app')
    ) {
      workflowCollections.push({
        slug: 'wf-notifs',
        access: {
          create: () => false, // Only created programmatically
          delete: () => true,
          read: () => true,
          update: () => true,
        },
        admin: {
          group: 'Editorial Workflow',
          useAsTitle: 'message',
        },
        fields: [
          {
            name: 'type',
            type: 'select',
            options: [
              { label: 'Stage Change', value: 'stage_change' },
              { label: 'Deadline', value: 'deadline' },
              { label: 'Comment', value: 'comment' },
              { label: 'Assignment', value: 'assignment' },
            ],
            required: true,
          },
          {
            name: 'recipient',
            type: 'relationship',
            relationTo: 'users',
            required: true,
          },
          {
            name: 'doc',
            type: 'group',
            fields: [
              { name: 'collection', type: 'text', required: true },
              { name: 'id', type: 'text', required: true },
              { name: 'title', type: 'text' },
            ],
          },
          {
            name: 'wf',
            type: 'text',
            required: true,
          },
          {
            name: 'stage',
            type: 'text',
          },
          {
            name: 'message',
            type: 'textarea',
            required: true,
          },
          {
            name: 'read',
            type: 'checkbox',
            defaultValue: false,
          },
          {
            name: 'meta',
            type: 'json',
          },
        ],
        labels: {
          plural: 'Workflow Notifications',
          singular: 'Workflow Notification',
        },
        timestamps: true,
      } satisfies CollectionConfig)
    }

    return {
      ...config,
      collections: [
        ...(config.collections || []).map((collection: CollectionConfig) => {
          const { slug } = collection
          const isEnabled = mergedConfig.collections?.includes(slug)

          if (isEnabled) {
            // Add custom publish button component
            const updatedAdmin = {
              ...collection.admin,
              components: {
                ...collection.admin?.components,
                // Replace the default publish button with our workflow button
                PublishButton: '@harrytwigg/plugin-editorial-workflow/client#WorkflowPublishButton',
              },
            }

            if (mergedConfig.ui?.tabbedUI) {
              const workflowTabs: TabsField[] = [
                {
                  type: 'tabs',
                  tabs: [
                    // append a new tab onto the end of the tabs array, if there is one at the first index
                    // if needed, create a new `Content` tab in the first index for this collection's base fields
                    ...(collection?.fields?.[0]?.type === 'tabs' && collection?.fields?.[0]?.tabs
                      ? collection.fields[0].tabs
                      : [
                          {
                            fields: [...(collection.fields || [])],
                            label: collection?.labels?.singular || 'Content',
                          },
                        ]),
                    {
                      fields: workflowFields,
                      label: 'Editorial Workflow',
                    },
                  ],
                },
              ]

              return {
                ...collection,
                admin: updatedAdmin,
                fields: [
                  ...workflowTabs,
                  ...(collection?.fields?.[0]?.type === 'tabs' ? collection.fields.slice(1) : []),
                ],
              }
            }

            return {
              ...collection,
              admin: updatedAdmin,
              fields: [...(collection?.fields || []), ...workflowFields],
            }
          }

          return collection
        }),
        ...workflowCollections,
      ],
      endpoints: [
        ...(config.endpoints ?? []),
        {
          handler: (async (req: PayloadRequest): Promise<Response> => {
            try {
              const { payload } = req

              const body = req.json ? await req.json() : req.body
              const { id, action, collection, comment, from, to, workflow } = body

              // Get the current user
              const user = req.user

              if (!user) {
                return new Response(JSON.stringify({ error: 'Authentication required' }), {
                  status: 401,
                })
              }

              // Validate required fields
              if (!id || !action || !collection || !workflow) {
                return new Response(
                  JSON.stringify({
                    error: 'Missing required fields: id, action, collection, workflow',
                  }),
                  { status: 400 },
                )
              }

              // Get document title for history
              let documentTitle = `${collection} ${id}`
              try {
                const doc = await payload.findByID({
                  id,
                  collection,
                  depth: 0,
                })
                documentTitle = doc.title || doc.name || documentTitle
              } catch (e) {
                // Use fallback title if document fetch fails
              }

              // Create history entry
              const historyEntry = {
                action,
                comment: comment || null,
                doc: {
                  id: String(id),
                  collection,
                  title: documentTitle,
                },
                from,
                meta: {
                  timestamp: new Date().toISOString(),
                  userAgent: req.headers.get('user-agent') || 'Unknown',
                },
                timestamp: new Date().toISOString(),
                to,
                user: user.id,
                wf: workflow,
              }

              // Save history entry
              await payload.create({
                collection: mergedConfig.historyCollection || 'wf-hist',
                data: historyEntry,
              })

              // Update the document's workflow status
              const currentDoc = await payload.findByID({
                id,
                collection,
                depth: 0,
              })

              const updatedWorkflowStatus = {
                ...currentDoc.wf,
                status: {
                  ...currentDoc.wf?.status,
                  modified: new Date().toISOString(),
                  modifiedBy: user.id, // User ID for relationship field
                  stage: to,
                  wf: workflow,
                },
              }

              // Update the document with new workflow status
              await payload.update({
                id,
                collection,
                data: {
                  wf: updatedWorkflowStatus,
                },
              })

              // Create comment if provided
              if (comment && mergedConfig.enableComments) {
                const commentEntry = {
                  content: {
                    root: {
                      type: 'root',
                      children: [
                        {
                          type: 'paragraph',
                          children: [
                            {
                              type: 'text',
                              detail: 0,
                              format: 0,
                              mode: 'normal',
                              style: '',
                              text: comment,
                              version: 1,
                            },
                          ],
                          direction: 'ltr',
                          format: '',
                          indent: 0,
                          version: 1,
                        },
                      ],
                      direction: 'ltr',
                      format: '',
                      indent: 0,
                      version: 1,
                    },
                  },
                  doc: {
                    id: String(id),
                    collection,
                    title: documentTitle,
                  },
                  meta: {
                    automaticComment: true,
                    workflowAction: action,
                  },
                  resolved: false,
                  stage: to,
                  user: user.id,
                }

                await payload.create({
                  collection: mergedConfig.commentsCollection || 'wf-comms',
                  data: commentEntry,
                })
              }

              return new Response(JSON.stringify({ success: true }), { status: 200 })
            } catch (error) {
              console.error('Workflow action error:', error)
              return new Response(JSON.stringify({ error: 'Failed to process workflow action' }), {
                status: 500,
              })
            }
          }) satisfies PayloadHandler,
          method: 'post',
          path: '/editorial-workflow/action',
        },
        {
          handler: (async (req: PayloadRequest): Promise<Response> => {
            try {
              const { payload } = req
              const { id, collection } = req.query

              if (!id || !collection) {
                return new Response(
                  JSON.stringify({ error: 'Missing required parameters: id, collection' }),
                  { status: 400 },
                )
              }

              // Get the document to retrieve workflow status
              let workflowStatus = null
              let availableActions: any[] = []

              try {
                const doc = await payload.findByID({
                  id: id as string,
                  collection: collection as string,
                  depth: 0,
                })

                // Extract workflow status from the document
                workflowStatus = doc.wf?.status || {
                  stage: 'draft',
                  wf: mergedConfig.defaultWorkflow,
                }

                // Get available actions based on current stage
                const currentStage = workflowStatus.stage || 'draft'
                const currentWorkflow = workflowStatus.wf || mergedConfig.defaultWorkflow

                // Find workflow configuration
                const workflow = mergedConfig.workflows?.[currentWorkflow]
                if (workflow) {
                  const stage = workflow.stages.find((s: any) => s.slug === currentStage)
                  availableActions = stage?.actions || []
                }
              } catch (error) {
                console.error('Error fetching document for workflow status:', error)
                // Return default status if document not found or error
                workflowStatus = {
                  stage: 'draft',
                  wf: mergedConfig.defaultWorkflow,
                }

                // Get default actions for draft stage
                const workflow = mergedConfig.workflows?.[mergedConfig.defaultWorkflow]
                if (workflow) {
                  const draftStage = workflow.stages.find((s: any) => s.slug === 'draft')
                  availableActions = draftStage?.actions || []
                }
              }

              return new Response(
                JSON.stringify({
                  id,
                  availableActions,
                  collection,
                  status: workflowStatus,
                }),
                { status: 200 },
              )
            } catch (error) {
              console.error('Workflow status error:', error)
              return new Response(JSON.stringify({ error: 'Failed to get workflow status' }), {
                status: 500,
              })
            }
          }) satisfies PayloadHandler,
          method: 'get',
          path: '/editorial-workflow/status',
        },
        {
          handler: (async (req: PayloadRequest): Promise<Response> => {
            try {
              const { payload } = req
              const { id, collection, limit = '10', page = '1' } = req.query

              if (!id || !collection) {
                return new Response(
                  JSON.stringify({ error: 'Missing required parameters: id, collection' }),
                  { status: 400 },
                )
              }

              const pageNum = parseInt(page as string, 10) || 1
              const limitNum = parseInt(limit as string, 10) || 10

              try {
                // Query workflow history for this document
                const historyResults = await payload.find({
                  collection: mergedConfig.historyCollection || 'wf-hist',
                  depth: 1,
                  limit: limitNum,
                  page: pageNum,
                  sort: '-createdAt',
                  where: {
                    and: [
                      {
                        'doc.collection': {
                          equals: collection,
                        },
                      },
                      {
                        'doc.id': {
                          equals: id,
                        },
                      },
                    ],
                  },
                })

                // Query workflow comments for this document if comments are enabled
                let comments: any[] = []
                if (mergedConfig.enableComments) {
                  try {
                    const commentsResults = await payload.find({
                      collection: mergedConfig.commentsCollection || 'wf-comms',
                      depth: 1,
                      limit: 50, // Get more comments
                      sort: '-createdAt',
                      where: {
                        and: [
                          {
                            'doc.collection': {
                              equals: collection,
                            },
                          },
                          {
                            'doc.id': {
                              equals: id,
                            },
                          },
                        ],
                      },
                    })
                    comments = commentsResults.docs || []
                  } catch (error) {
                    console.warn('Failed to fetch workflow comments:', error)
                    // Continue without comments if there's an error
                  }
                }

                return new Response(
                  JSON.stringify({
                    id,
                    collection,
                    comments,
                    history: historyResults.docs || [],
                    pagination: {
                      hasNextPage: historyResults.hasNextPage,
                      hasPrevPage: historyResults.hasPrevPage,
                      limit: historyResults.limit,
                      page: historyResults.page,
                      totalDocs: historyResults.totalDocs,
                      totalPages: historyResults.totalPages,
                    },
                  }),
                  { status: 200 },
                )
              } catch (error) {
                console.error('Error fetching workflow history:', error)
                return new Response(
                  JSON.stringify({
                    id,
                    collection,
                    comments: [],
                    error: 'Failed to fetch workflow history',
                    history: [],
                  }),
                  { status: 200 }, // Return 200 with empty data rather than error
                )
              }
            } catch (error) {
              console.error('Workflow history error:', error)
              return new Response(JSON.stringify({ error: 'Failed to get workflow history' }), {
                status: 500,
              })
            }
          }) satisfies PayloadHandler,
          method: 'get',
          path: '/editorial-workflow/history',
        },
      ],
      globals:
        config.globals?.map((global: GlobalConfig) => {
          const { slug } = global
          const isEnabled = mergedConfig.globals?.includes(slug)

          if (isEnabled) {
            // Add custom publish button component
            const updatedAdmin = {
              ...global.admin,
            }

            if (mergedConfig.ui?.tabbedUI) {
              const workflowTabs: TabsField[] = [
                {
                  type: 'tabs',
                  tabs: [
                    // append a new tab onto the end of the tabs array, if there is one at the first index
                    // if needed, create a new `Content` tab in the first index for this global's base fields
                    ...(global?.fields?.[0]?.type === 'tabs' && global?.fields?.[0].tabs
                      ? global.fields[0].tabs
                      : [
                          {
                            fields: [...(global?.fields || [])],
                            label: global?.label || 'Content',
                          },
                        ]),
                    {
                      fields: workflowFields,
                      label: 'Editorial Workflow',
                    },
                  ],
                },
              ]

              return {
                ...global,
                admin: updatedAdmin,
                fields: [
                  ...workflowTabs,
                  ...(global?.fields?.[0]?.type === 'tabs' ? global.fields.slice(1) : []),
                ],
              }
            }

            return {
              ...global,
              admin: updatedAdmin,
              fields: [...(global?.fields || []), ...workflowFields],
            }
          }

          return global
        }) || [],
      i18n: {
        ...config.i18n,
        translations: deepMergeSimple(translations, config.i18n?.translations ?? {}),
      },
    }
  }

export { defaultWorkflows } from './defaults.js'
export * from './types.js'
