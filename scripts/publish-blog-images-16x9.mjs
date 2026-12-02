// Publishes the five blog drafts created by set-blog-images-16x9.mjs — but only
// when the draft differs from the published doc in featuredImage ALONE, so a
// post someone edited in between is never overwritten with a stale copy.
//   [DRY=1] npx sanity exec scripts/publish-blog-images-16x9.mjs --with-user-token
import {getCliClient} from 'sanity/cli'
const client = getCliClient().withConfig({dataset: 'production', apiVersion: '2025-01-01', perspective: 'raw'})
const ids = [
  'post-how-a-doctor-rewrote-the-rules-of-real-estate',
  'd9144deb-f864-4b3e-ac84-4546dbc8f118',
  '25ddae54-d924-4316-bce7-5867e523129f',
  'bf1d7f25-c889-4c11-9eea-947fac8bd804',
  '8b45cbbf-dfef-4a65-b174-3552f35af8ec',
]
const strip = ({_id, _rev, _updatedAt, _createdAt, featuredImage, ...rest}) => JSON.stringify(rest)
for (const id of ids) {
  const [pub, draft] = await Promise.all([client.getDocument(id), client.getDocument(`drafts.${id}`)])
  if (!pub || !draft) { console.log(`${id}: SKIP (published ${!!pub}, draft ${!!draft})`); continue }
  if (strip(pub) !== strip(draft)) { console.log(`${id}: SKIP — draft differs from published beyond featuredImage`); continue }
  const ref = draft.featuredImage?.image?.asset?._ref
  if (process.env.DRY === '1') { console.log(`${id}: would publish ${ref} (was ${pub.featuredImage?.image?.asset?._ref})`); continue }
  const {_rev, _updatedAt, ...doc} = draft
  await client.transaction().createOrReplace({...doc, _id: id}).delete(`drafts.${id}`).commit()
  console.log(`${id}: published ${ref} (was ${pub.featuredImage?.image?.asset?._ref})`)
}
