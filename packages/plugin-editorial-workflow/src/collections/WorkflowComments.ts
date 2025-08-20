import type { CollectionConfig } from 'payload'

export const createWorkflowCommentsCollection = (slug: string = 'wf-comms'): CollectionConfig => ({
  slug,
  access: {
    create: () => true,
    delete: () => true,
    read: () => true,
    update: () => true,
  },
  admin: {
    defaultColumns: ['doc', 'user', 'content', 'resolved', 'createdAt'],
    description: 'Comments and feedback on content during workflow',
    group: 'Editorial Workflow',
    useAsTitle: 'content',
  },
  fields: [
    {
      name: 'doc',
      type: 'group',
      fields: [
        {
          name: 'collection',
          type: 'text',
          label: 'Collection',
          required: true,
        },
        {
          name: 'id',
          type: 'text',
          label: 'Document ID',
          required: true,
        },
        {
          name: 'title',
          type: 'text',
          label: 'Document Title',
        },
      ],
      label: 'Related Document',
    },
    {
      name: 'user',
      type: 'relationship',
      label: 'Author',
      relationTo: 'users',
      required: true,
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Comment',
      required: true,
    },
    {
      name: 'resolved',
      type: 'checkbox',
      defaultValue: false,
      label: 'Resolved',
    },
    {
      name: 'parentId',
      type: 'text',
      admin: {
        description: 'ID of parent comment if this is a reply',
      },
      label: 'Parent Comment ID',
    },
    {
      name: 'stage',
      type: 'text',
      admin: {
        description: 'The workflow stage when this comment was made',
      },
      label: 'Workflow Stage',
    },
    {
      name: 'meta',
      type: 'json',
      label: 'Additional Data',
    },
  ],
  hooks: {
    beforeChange: [
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ({ data, operation, req }: any) => {
        if (operation === 'create') {
          data.user = req.user?.id
        }
        return data
      },
    ],
  },
  labels: {
    plural: 'Workflow Comments',
    singular: 'Workflow Comment',
  },
  timestamps: true,
})

// For backward compatibility
export const WorkflowComments = createWorkflowCommentsCollection()
