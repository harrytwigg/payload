import type { CollectionConfig } from 'payload'

// For backward compatibility
export const WorkflowHistory: CollectionConfig = {
  slug: 'wf-hist',
  access: {
    create: () => true,
    delete: () => true,
    read: () => true,
    update: () => false, // History should be immutable
  },
  admin: {
    defaultColumns: ['doc', 'action', 'from', 'to', 'user', 'timestamp'],
    description: 'History of all workflow changes',
    group: 'Editorial Workflow',
    useAsTitle: 'action',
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
      name: 'wf',
      type: 'text',
      label: 'Workflow Type',
      required: true,
    },
    {
      name: 'action',
      type: 'text',
      label: 'Action',
      required: true,
    },
    {
      name: 'from',
      type: 'text',
      label: 'From Stage',
    },
    {
      name: 'to',
      type: 'text',
      label: 'To Stage',
    },
    {
      name: 'user',
      type: 'relationship',
      label: 'User',
      relationTo: 'users',
      required: true,
    },
    {
      name: 'comment',
      type: 'textarea',
      label: 'Comment',
    },
    {
      name: 'meta',
      type: 'json',
      label: 'Additional Data',
    },
    {
      name: 'timestamp',
      type: 'date',
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
      defaultValue: () => new Date().toISOString(),
      label: 'Timestamp',
      required: true,
    },
  ],
  hooks: {
    beforeChange: [
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ({ data, operation }: any) => {
        if (operation === 'create') {
          data.timestamp = new Date().toISOString()
        }
        return data
      },
    ],
  },
  labels: {
    plural: 'Workflow History',
    singular: 'Workflow History Entry',
  },
  timestamps: true,
}
