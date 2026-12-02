// Blog images → one 16:9 image per post (2026-11-30). Uploads each file and sets
// it as featuredImage on the post's DRAFT only (created from the published doc
// when no draft is open) — nothing is published, so the live site is untouched
// until an editor/owner publishes. `thumbnail` is left alone: the live code
// still reads it until the 16:9 frontend ships.
//   MANIFEST=<manifest.json> [DRY=1] npx sanity exec scripts/set-blog-images-16x9.mjs --with-user-token
// manifest: [{slug, file}]
import {getCliClient} from 'sanity/cli'
import fs from 'node:fs'
import path from 'node:path'
const client = getCliClient().withConfig({dataset: 'production', apiVersion: '2025-01-01', perspective: 'raw'})
const jobs = JSON.parse(fs.readFileSync(process.env.MANIFEST, 'utf8'))
const dry = process.env.DRY === '1'
const allDrafts = await client.fetch(`*[_id in path("drafts.**")]{_id,_type}`)
console.log(`open drafts in dataset: ${allDrafts.length}`, allDrafts.map((d) => `${d._type}:${d._id}`).join(', '))
for (const {slug, file} of jobs) {
  const pub = await client.fetch(`*[_type=="blogPost" && route.segment.current==$slug && !(_id in path("drafts.**"))][0]`, {slug})
  if (!pub) { console.log(`${slug}: MISSING`); continue }
  const draftId = `drafts.${pub._id}`
  const draft = await client.getDocument(draftId)
  if (dry) { console.log(`${slug}: would set ${path.basename(file)} on ${draftId} (${draft ? 'existing draft' : 'new draft'})`); continue }
  const asset = await client.assets.upload('image', fs.createReadStream(file), {filename: path.basename(file)})
  const tx = client.transaction()
  if (!draft) tx.create({...pub, _id: draftId})
  tx.patch(draftId, (p) => p
    .setIfMissing({featuredImage: {_type: 'imageWithAlt'}})
    .set({'featuredImage.image': {_type: 'image', asset: {_type: 'reference', _ref: asset._id}}}))
  await tx.commit()
  console.log(`${slug}: ${asset._id} → ${draftId}${draft ? ' (existing draft)' : ''}`)
}
