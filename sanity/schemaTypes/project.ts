import { defineArrayMember, defineField, defineType } from 'sanity'
import { ProjectsIcon } from '@sanity/icons/Projects'

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  icon: ProjectsIcon,
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'summary',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'year',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'projectGroup',
      title: 'Project group',
      description: 'Leave empty until the project has been classified.',
      type: 'string',
      options: {
        list: [
          { title: 'Professional', value: 'professional' },
          { title: 'Other', value: 'other' },
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'responsibilities',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
    }),
    defineField({
      name: 'tools',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'body',
      title: 'Project details',
      type: 'array',
      of: [
        defineArrayMember({ type: 'block' }),
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({ name: 'alt', title: 'Alternative text', type: 'string' }),
            defineField({ name: 'caption', type: 'string' }),
          ],
        }),
        defineArrayMember({
          name: 'projectVideo',
          title: 'Video',
          type: 'object',
          fields: [
            defineField({
              name: 'provider',
              type: 'string',
              options: { list: ['youtube', 'drive', 'local'] },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'videoId',
              title: 'Video ID',
              description: 'For local videos, use the filename without .mp4 from public/videos.',
              type: 'string',
              validation: (rule) => rule.required().regex(/^[\w-]+$/),
            }),
            defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'sourceUrl',
      title: 'Original reference URL',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['https'] }),
    }),
    defineField({
      name: 'sourceKey',
      title: 'Import source key',
      description: 'Identifies the original reference for future imports.',
      type: 'string',
      readOnly: true,
    }),
    defineField({
      name: 'technologies',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'image',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alternative text',
        }),
      ],
    }),
    defineField({
      name: 'featured',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'hiddenFromSite',
      title: 'Hide from website',
      description: 'Keep this project in Studio without displaying it on the website.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'projectUrl',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['https'] }),
    }),
    defineField({
      name: 'repositoryUrl',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['https'] }),
    }),
  ],
  preview: {
    select: { title: 'title', subtitle: 'category', media: 'image' },
  },
})
