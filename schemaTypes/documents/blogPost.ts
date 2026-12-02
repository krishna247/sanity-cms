import {DocumentTextIcon} from '@sanity/icons'
import {defineField, defineType} from 'sanity'
import {textStyleField, textStylesFieldset} from '../objects/textStyle'

export default defineType({
  name: 'blogPost',
  title: 'Blog Post',
  type: 'document',
  icon: DocumentTextIcon,
  fieldsets: [textStylesFieldset],
  groups: [
    {name: 'content', title: 'Content', default: true},
    {name: 'seo', title: 'SEO'},
    {name: 'settings', title: 'Settings'},
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      group: 'content',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'route',
      title: 'Route',
      type: 'route',
      group: 'settings',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Legacy Slug',
      type: 'slug',
      group: 'settings',
      deprecated: {reason: 'Use route.segment instead.'},
      readOnly: true,
      hidden: ({value}) => value === undefined,
    }),
    defineField({
      name: 'excerpt',
      title: 'Excerpt',
      type: 'text',
      rows: 3,
      group: 'content',
      validation: (rule) => rule.max(500),
    }),
    // THE post image — one field, one shape. The site shows it at 16:9 on the
    // post page banner, on every /blog card and as the social-share card, so a
    // 16:9 upload is never cropped anywhere. Dimensions are read from the asset
    // id (image-<hash>-<W>x<H>-<ext>), so the check needs no extra fetch.
    defineField({
      name: 'featuredImage',
      title: 'Image (16:9)',
      type: 'imageWithAlt',
      group: 'content',
      description:
        'One image for the whole post: the banner on the post page, the card on the Blog page and ' +
        'the link preview on WhatsApp / LinkedIn. Upload it at 16:9 — 1600 × 900 px (minimum ' +
        '1200 × 675), JPG or WebP under 400 KB — and it is shown whole everywhere, never cropped. ' +
        'Any other shape is trimmed to 16:9 around the hotspot, which can cut off text or a logo.',
      validation: (rule) =>
        rule
          .custom((value: {image?: {asset?: {_ref?: string}}} | undefined) => {
            const m = value?.image?.asset?._ref?.match(/-(\d+)x(\d+)-[a-z0-9]+$/)
            if (!m) return true
            const [w, h] = [Number(m[1]), Number(m[2])]
            const problems: string[] = []
            if (Math.abs(w / h - 16 / 9) > 0.03) {
              problems.push(
                `it is ${w} × ${h}, not 16:9, so the site will trim it (text or logos near the edges may be cut)`,
              )
            }
            if (w < 1200) problems.push(`it is only ${w} px wide and will look soft (minimum 1200 px)`)
            return problems.length ? `Check this image: ${problems.join('; ')}.` : true
          })
          .warning(),
    }),
    // Retired 2026-11: cards now use the Image above. Kept (hidden, read-only)
    // so existing data is not flagged as an unknown field; safe to delete from
    // the schema once the values are unset.
    defineField({
      name: 'thumbnail',
      title: 'Thumbnail (retired)',
      type: 'imageWithAlt',
      group: 'content',
      deprecated: {reason: 'Cards use the post Image (16:9) now.'},
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: 'body',
      title: 'Body',
      type: 'portableText',
      group: 'content',
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'reference',
      to: [{type: 'category'}],
      group: 'content',
    }),
    defineField({
      name: 'author',
      title: 'Author',
      type: 'reference',
      to: [{type: 'person'}],
      group: 'content',
    }),
    defineField({
      name: 'publishedAt',
      title: 'Published At',
      type: 'datetime',
      group: 'settings',
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
      group: 'seo',
    }),
    // This document uses field groups, so the pickers are pinned to Content
    // (a field with no group would only surface under "All fields").
    defineField({...textStyleField('titleStyle', 'Title'), group: 'content'}),
    defineField({...textStyleField('excerptStyle', 'Excerpt'), group: 'content'}),
    defineField({
      ...textStyleField('metaStyle', 'Meta', 'Category, date, reading time, byline.'),
      group: 'content',
    }),
  ],
  orderings: [
    {
      title: 'Published Date, New',
      name: 'publishedAtDesc',
      by: [{field: 'publishedAt', direction: 'desc'}],
    },
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'excerpt',
      media: 'featuredImage.image',
    },
  },
})

