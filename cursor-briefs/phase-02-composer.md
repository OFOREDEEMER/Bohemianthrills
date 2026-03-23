# Cursor Brief — Phase 2: Composer Upgrade
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 1 complete and verified (PostgreSQL running, db:push succeeded)

---

## What This Brief Covers

1. Move Composer route from `/studio/compose` → `/studio/content/new`
2. Autosave drafts — silent every 30 seconds, visible "Saved" indicator
3. Draft management — accessible from Composer and Studio
4. Remove the character count display (spec: no count, no anxiety)
5. Content hash (SHA-256) generated at publish
6. Soul Ledger stamp created on every publish
7. Schedule picker — Morning / Afternoon / Evening time slots
8. Post type modes — Portfolio Post (visual artists), Project Post (builders)
9. Media uploads — images, video, audio via MinIO (local dev setup included)

Do not build beyond what is in this brief.

---

## Prerequisites — Run Before Writing Any Code

### Install and start MinIO (local object storage — no Docker needed)

```bash
# Install
brew install minio/stable/minio

# Create storage directory
mkdir -p ~/minio-data

# Start MinIO (run in a separate terminal tab — keep it running)
minio server ~/minio-data --console-address :9001
```

MinIO will start at `http://localhost:9000`. Console at `http://localhost:9001`.
Default credentials: `minioadmin` / `minioadmin`

### Create the bucket

Open `http://localhost:9001` in a browser, log in, and create a bucket named `bohemianthrills`.

Or via CLI:
```bash
# Install mc (MinIO client)
brew install minio/stable/mc

# Configure
mc alias set local http://localhost:9000 minioadmin minioadmin

# Create bucket
mc mb local/bohemianthrills

# Set public read policy for media serving
mc anonymous set download local/bohemianthrills
```

### Install MinIO SDK

```bash
npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

We use the AWS S3 SDK — MinIO is S3-compatible.

### Update `.env.local`

Add these lines:

```bash
# MinIO
MINIO_ENDPOINT=http://localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=bohemianthrills
CDN_URL=http://localhost:9000/bohemianthrills
```

---

## Step 1 — Move Composer Route

Move all files from `src/app/(studio)/studio/compose/` to `src/app/(studio)/studio/content/new/`:

```
src/app/(studio)/studio/content/new/
  page.tsx         ← was compose/page.tsx
  actions.ts       ← was compose/actions.ts (heavily modified — see Step 6)
  compose-client.tsx ← was compose/compose-client.tsx (replaced — see Step 8)
```

Add redirect in old location:

```typescript
// src/app/(studio)/studio/compose/page.tsx
import { redirect } from 'next/navigation'
export default function ComposeRedirect() {
  redirect('/studio/content/new')
}
```

---

## Step 2 — Draft Service

Create `src/lib/drafts.ts`:

```typescript
// src/lib/drafts.ts
import { db } from '@/lib/db'
import { drafts } from '@/lib/db/schema'
import { eq, desc } from 'drizzle-orm'
import { createId } from '@paralleldrive/cuid2'

export async function upsertDraft({
  draftId,
  authorId,
  content,
  contentMode,
  visibility,
  title,
  scheduledFor,
}: {
  draftId?: string
  authorId: string
  content: string
  contentMode: 'HUMAN' | 'CO_CREATION' | 'AI'
  visibility: 'PUBLIC' | 'INTIMATE' | 'RITUAL'
  title?: string
  scheduledFor?: Date
}) {
  if (draftId) {
    const updated = await db
      .update(drafts)
      .set({
        content,
        contentMode,
        visibility,
        title: title ?? null,
        scheduledFor: scheduledFor ?? null,
        updatedAt: new Date(),
      })
      .where(eq(drafts.id, draftId))
      .returning()
    return updated[0]
  }

  const inserted = await db
    .insert(drafts)
    .values({
      id: createId(),
      authorId,
      content,
      contentMode,
      visibility,
      title: title ?? null,
      scheduledFor: scheduledFor ?? null,
    })
    .returning()
  return inserted[0]
}

export async function getDrafts(authorId: string) {
  return db
    .select()
    .from(drafts)
    .where(eq(drafts.authorId, authorId))
    .orderBy(desc(drafts.updatedAt))
}

export async function getDraft(draftId: string, authorId: string) {
  const rows = await db
    .select()
    .from(drafts)
    .where(eq(drafts.id, draftId))
    .limit(1)
  const draft = rows[0]
  if (!draft || draft.authorId !== authorId) return null
  return draft
}

export async function deleteDraft(draftId: string, authorId: string) {
  const draft = await getDraft(draftId, authorId)
  if (!draft) return
  await db.delete(drafts).where(eq(drafts.id, draftId))
}
```

---

## Step 3 — Draft API Routes

### `src/app/api/drafts/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { upsertDraft, getDrafts } from '@/lib/drafts'
import { z } from 'zod'

const autosaveSchema = z.object({
  draftId: z.string().optional(),
  content: z.string(),
  contentMode: z.enum(['HUMAN', 'CO_CREATION', 'AI']).default('HUMAN'),
  visibility: z.enum(['PUBLIC', 'INTIMATE', 'RITUAL']).default('PUBLIC'),
  title: z.string().optional(),
  scheduledFor: z.string().datetime().optional(),
})

export async function GET() {
  const { user } = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userDrafts = await getDrafts(user.id)
  return NextResponse.json({ drafts: userDrafts })
}

export async function POST(req: NextRequest) {
  const { user } = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = autosaveSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  }

  const { draftId, content, contentMode, visibility, title, scheduledFor } = parsed.data

  const draft = await upsertDraft({
    draftId,
    authorId: user.id,
    content,
    contentMode,
    visibility,
    title,
    scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
  })

  return NextResponse.json({ draft })
}
```

### `src/app/api/drafts/[id]/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { deleteDraft } from '@/lib/drafts'

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { user } = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await deleteDraft(params.id, user.id)
  return NextResponse.json({ ok: true })
}
```

---

## Step 4 — MinIO Service

Create `src/lib/storage.ts`:

```typescript
// src/lib/storage.ts
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { createId } from '@paralleldrive/cuid2'

const s3 = new S3Client({
  endpoint: process.env.MINIO_ENDPOINT!,
  region: 'us-east-1',        // MinIO ignores region — required by SDK
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY!,
    secretAccessKey: process.env.MINIO_SECRET_KEY!,
  },
  forcePathStyle: true,        // Required for MinIO
})

const BUCKET = process.env.MINIO_BUCKET!
const CDN_URL = process.env.CDN_URL!

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'video/mp4': 'video',
  'video/webm': 'video',
  'audio/mpeg': 'audio',
  'audio/mp4': 'audio',
  'audio/wav': 'audio',
}

export function getMediaType(mimeType: string): 'image' | 'video' | 'audio' | null {
  return (ALLOWED_TYPES[mimeType] as 'image' | 'video' | 'audio') ?? null
}

export async function createUploadUrl({
  userId,
  filename,
  mimeType,
  sizeBytes,
}: {
  userId: string
  filename: string
  mimeType: string
  sizeBytes: number
}) {
  if (!ALLOWED_TYPES[mimeType]) throw new Error('File type not allowed')
  if (sizeBytes > 100 * 1024 * 1024) throw new Error('File too large — 100MB max')

  // Sanitize filename — strip path traversal, special chars
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200)
  const objectKey = `uploads/${userId}/${createId()}/${safeName}`

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: objectKey,
    ContentType: mimeType,
    ContentLength: sizeBytes,
  })

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 }) // 5 min

  return { uploadUrl, objectKey }
}

export function resolveUrl(objectKey: string): string {
  return `${CDN_URL}/${objectKey}`
}

export async function deleteObject(objectKey: string) {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: objectKey }))
}
```

---

## Step 5 — Upload API Route

### `src/app/api/uploads/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getSession } from '@/lib/auth/session'
import { createUploadUrl, getMediaType } from '@/lib/storage'
import { z } from 'zod'

const uploadSchema = z.object({
  filename: z.string().min(1).max(200),
  mimeType: z.string(),
  sizeBytes: z.number().int().positive(),
})

export async function POST(req: NextRequest) {
  const { user } = await getSession()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = uploadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  }

  const { filename, mimeType, sizeBytes } = parsed.data

  if (!getMediaType(mimeType)) {
    return NextResponse.json({ error: 'File type not allowed' }, { status: 400 })
  }

  try {
    const { uploadUrl, objectKey } = await createUploadUrl({
      userId: user.id,
      filename,
      mimeType,
      sizeBytes,
    })
    return NextResponse.json({ uploadUrl, objectKey })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload error'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
```

---

## Step 6 — Soul Ledger Service

Create `src/lib/soul-ledger.ts`:

```typescript
// src/lib/soul-ledger.ts
import { db } from '@/lib/db'
import { soulLedger } from '@/lib/db/schema'
import { createId } from '@paralleldrive/cuid2'
import { createHash } from 'crypto'

export function hashContent(content: string): string {
  return createHash('sha256').update(content).digest('hex')
}

export async function stampContentPublished({
  userId,
  postId,
  content,
}: {
  userId: string
  postId: string
  content: string
}) {
  const contentHash = hashContent(content)
  await db.insert(soulLedger).values({
    id: createId(),
    userId,
    stampType: 'content_published',
    label: 'Content Published',
    description: 'A signal was sent.',
    contentHash,
    referenceId: postId,
    referenceType: 'post',
    isMilestone: false,
  })
  return contentHash
}

export async function stampAccountCreated({ userId }: { userId: string }) {
  await db.insert(soulLedger).values({
    id: createId(),
    userId,
    stampType: 'account_created',
    label: 'Account Created',
    description: 'The sovereign record began.',
    isMilestone: true,
    milestoneLabel: 'Origin',
  })
}
```

---

## Step 7 — Update Sign-Up to Create First Ledger Stamp

In `src/app/(marketing)/(auth)/actions.ts`, after the user is inserted and before the session is created, add:

```typescript
import { stampAccountCreated } from '@/lib/soul-ledger'

// After db.insert(users)...
await stampAccountCreated({ userId: id })
```

---

## Step 8 — Rewrite Publish Action

Replace the entire `src/app/(studio)/studio/content/new/actions.ts`:

```typescript
'use server'

import { getSession } from '@/lib/auth/session'
import { db } from '@/lib/db'
import { posts } from '@/lib/db/schema'
import { sanitizePostHtml } from '@/lib/sanitize-html'
import { stampContentPublished } from '@/lib/soul-ledger'
import { deleteDraft } from '@/lib/drafts'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createId } from '@paralleldrive/cuid2'

const publishSchema = z.object({
  content: z.string().min(1),
  contentMode: z.enum(['HUMAN', 'CO_CREATION', 'AI']),
  visibility: z.enum(['PUBLIC', 'INTIMATE', 'RITUAL']),
  draftId: z.string().optional(),
  mediaKeys: z.string().optional(),    // JSON array string
  mediaType: z.enum(['none', 'image', 'video', 'audio']).optional(),
  scheduledFor: z.string().optional(), // ISO datetime string
  // Project post fields
  projectTitle: z.string().max(200).optional(),
  projectTechStack: z.string().optional(),
  projectRepoUrl: z.string().url().optional().or(z.literal('')),
  projectDemoUrl: z.string().url().optional().or(z.literal('')),
})

function plainTextLen(html: string): number {
  return html.replace(/<[^>]*>/g, '').length
}

export async function publishSignal(formData: FormData) {
  const { user, session } = await getSession()
  if (!user || !session) redirect('/sign-in')

  const html = String(formData.get('content') ?? '')

  const parsed = publishSchema.safeParse({
    content: html,
    contentMode: String(formData.get('contentMode') ?? 'HUMAN'),
    visibility: String(formData.get('visibility') ?? 'PUBLIC'),
    draftId: formData.get('draftId')?.toString() || undefined,
    mediaKeys: formData.get('mediaKeys')?.toString() || undefined,
    mediaType: formData.get('mediaType')?.toString() || undefined,
    scheduledFor: formData.get('scheduledFor')?.toString() || undefined,
    projectTitle: formData.get('projectTitle')?.toString() || undefined,
    projectTechStack: formData.get('projectTechStack')?.toString() || undefined,
    projectRepoUrl: formData.get('projectRepoUrl')?.toString() || undefined,
    projectDemoUrl: formData.get('projectDemoUrl')?.toString() || undefined,
  })

  if (!parsed.success) redirect('/studio/content/new?error=invalid')

  const clean = sanitizePostHtml(parsed.data.content)
  if (plainTextLen(clean) === 0) redirect('/studio/content/new?error=empty')

  const mediaKeys = parsed.data.mediaKeys
    ? (JSON.parse(parsed.data.mediaKeys) as string[])
    : []

  const scheduledFor = parsed.data.scheduledFor
    ? new Date(parsed.data.scheduledFor)
    : null

  const postId = createId()
  const status = scheduledFor ? 'scheduled' : 'published'
  const publishedAt = scheduledFor ? scheduledFor : new Date()

  await db.insert(posts).values({
    id: postId,
    authorId: user.id,
    content: clean,
    contentMode: parsed.data.contentMode,
    visibility: parsed.data.visibility,
    status,
    mediaKeys,
    mediaType: (parsed.data.mediaType as any) ?? 'none',
    scheduledFor,
    publishedAt,
  })

  // Soul Ledger stamp — immutable record of this publication
  await stampContentPublished({
    userId: user.id,
    postId,
    content: clean,
  })

  // Update content hash on the post record
  const { hashContent } = await import('@/lib/soul-ledger')
  await db
    .update(posts)
    .set({ contentHash: hashContent(clean) })
    .where(eq(posts.id, postId))

  // Delete draft if publishing from one
  if (parsed.data.draftId) {
    await deleteDraft(parsed.data.draftId, user.id)
  }

  // Update user post count
  await db
    .update(users)
    .set({ postCount: sql`${users.postCount} + 1`, lastActiveAt: new Date() })
    .where(eq(users.id, user.id))

  revalidatePath('/signal')
  redirect('/signal')
}
```

Add the missing imports at the top:
```typescript
import { eq, sql } from 'drizzle-orm'
import { users } from '@/lib/db/schema'
```

---

## Step 9 — Schedule Slot Utility

Create `src/lib/schedule.ts`:

```typescript
// src/lib/schedule.ts

export type TimeSlot = 'morning' | 'afternoon' | 'evening'

export const TIME_SLOTS: Record<TimeSlot, { label: string; hour: number }> = {
  morning:   { label: 'Morning',   hour: 9  },
  afternoon: { label: 'Afternoon', hour: 13 },
  evening:   { label: 'Evening',   hour: 19 },
}

/**
 * Given a date string (YYYY-MM-DD) and a time slot,
 * returns a Date object at the correct local time.
 */
export function buildScheduledDate(date: string, slot: TimeSlot): Date {
  const { hour } = TIME_SLOTS[slot]
  const d = new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`)
  return d
}
```

---

## Step 10 — Build Composer Components

### `src/components/composer/SchedulePicker.tsx`

```typescript
'use client'

import { useState } from 'react'
import { TIME_SLOTS, type TimeSlot } from '@/lib/schedule'

interface SchedulePickerProps {
  value: { date: string; slot: TimeSlot } | null
  onChange: (value: { date: string; slot: TimeSlot } | null) => void
}

export function SchedulePicker({ value, onChange }: SchedulePickerProps) {
  const [enabled, setEnabled] = useState(!!value)

  const today = new Date().toISOString().split('T')[0]

  function toggle() {
    if (enabled) {
      setEnabled(false)
      onChange(null)
    } else {
      setEnabled(true)
      onChange({ date: today, slot: 'morning' })
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={toggle}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <span className={`w-4 h-4 rounded border flex items-center justify-center text-xs ${enabled ? 'bg-foreground border-foreground text-background' : 'border-border'}`}>
          {enabled ? '✓' : ''}
        </span>
        Schedule for later
      </button>

      {enabled && (
        <div className="flex flex-wrap gap-3">
          <input
            type="date"
            min={today}
            value={value?.date ?? today}
            onChange={(e) =>
              onChange({ date: e.target.value, slot: value?.slot ?? 'morning' })
            }
            className="rounded-md border border-border bg-background px-3 py-1.5 text-sm"
          />
          <div className="flex gap-2">
            {(Object.keys(TIME_SLOTS) as TimeSlot[]).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => onChange({ date: value?.date ?? today, slot })}
                className={[
                  'rounded-full px-3 py-1 text-sm transition-colors',
                  value?.slot === slot
                    ? 'bg-foreground text-background'
                    : 'border border-border text-muted-foreground hover:text-foreground',
                ].join(' ')}
              >
                {TIME_SLOTS[slot].label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
```

### `src/components/composer/MediaUploader.tsx`

```typescript
'use client'

import { useRef, useState } from 'react'

interface MediaFile {
  objectKey: string
  previewUrl: string
  mimeType: string
  name: string
}

interface MediaUploaderProps {
  files: MediaFile[]
  onAdd: (file: MediaFile) => void
  onRemove: (objectKey: string) => void
}

const ACCEPTED = '.jpg,.jpeg,.png,.webp,.mp4,.webm,.mp3,.m4a,.wav'
const MAX_SIZE_MB = 100

export function MediaUploader({ files, onAdd, onRemove }: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFiles(fileList: FileList) {
    setError(null)
    const file = fileList[0]
    if (!file) return

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`File too large — ${MAX_SIZE_MB}MB max`)
      return
    }

    setUploading(true)
    try {
      // Get pre-signed upload URL from server
      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? 'Upload failed')
      }

      const { uploadUrl, objectKey } = await res.json()

      // Upload directly to MinIO
      await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      })

      const previewUrl = URL.createObjectURL(file)
      onAdd({ objectKey, previewUrl, mimeType: file.type, name: file.name })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-3">
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((f) => (
            <div key={f.objectKey} className="relative group">
              {f.mimeType.startsWith('image/') && (
                <img
                  src={f.previewUrl}
                  alt={f.name}
                  className="h-20 w-20 rounded-md object-cover border border-border"
                />
              )}
              {f.mimeType.startsWith('video/') && (
                <div className="h-20 w-20 rounded-md bg-muted flex items-center justify-center border border-border text-xs text-muted-foreground">
                  Video
                </div>
              )}
              {f.mimeType.startsWith('audio/') && (
                <div className="h-20 w-24 rounded-md bg-muted flex items-center justify-center border border-border text-xs text-muted-foreground px-2 text-center">
                  {f.name}
                </div>
              )}
              <button
                type="button"
                onClick={() => onRemove(f.objectKey)}
                className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-foreground text-background text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || files.length >= 10}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
        >
          {uploading ? 'Uploading…' : '+ Add media'}
        </button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        onChange={(e) => e.target.files && handleFiles(e.target.files)}
      />
    </div>
  )
}
```

### `src/components/composer/AutosaveIndicator.tsx`

```typescript
'use client'

import { useEffect, useState } from 'react'

interface AutosaveIndicatorProps {
  savedAt: Date | null
}

export function AutosaveIndicator({ savedAt }: AutosaveIndicatorProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!savedAt) return
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 2000)
    return () => clearTimeout(t)
  }, [savedAt])

  if (!visible) return null

  return (
    <span className="text-xs text-muted-foreground transition-opacity duration-500">
      Saved
    </span>
  )
}
```

---

## Step 11 — Rewrite Compose Client

Replace `src/app/(studio)/studio/content/new/compose-client.tsx` entirely:

```typescript
'use client'

import { useState, useEffect, useRef, useTransition } from 'react'
import { publishSignal } from './actions'
import { ModeSelectorMvp, type ContentModeMvp } from '@/components/composer/ModeSelectorMvp'
import { TiptapEditor } from '@/components/composer/TiptapEditor'
import { VisibilitySelector, type Visibility } from '@/components/composer/VisibilitySelector'
import { SchedulePicker } from '@/components/composer/SchedulePicker'
import { MediaUploader } from '@/components/composer/MediaUploader'
import { AutosaveIndicator } from '@/components/composer/AutosaveIndicator'
import { buildScheduledDate, type TimeSlot } from '@/lib/schedule'

interface MediaFile {
  objectKey: string
  previewUrl: string
  mimeType: string
  name: string
}

export function ComposeClient() {
  const [contentMode, setContentMode] = useState<ContentModeMvp>('HUMAN')
  const [visibility, setVisibility] = useState<Visibility>('PUBLIC')
  const [html, setHtml] = useState('')
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([])
  const [schedule, setSchedule] = useState<{ date: string; slot: TimeSlot } | null>(null)
  const [draftId, setDraftId] = useState<string | undefined>(undefined)
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [pending, startTransition] = useTransition()

  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSavedContent = useRef('')

  // Autosave — triggered on content change, debounced to 30s
  useEffect(() => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current)

    if (!html || html === lastSavedContent.current) return

    autosaveTimer.current = setTimeout(async () => {
      try {
        const res = await fetch('/api/drafts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            draftId,
            content: html,
            contentMode,
            visibility,
          }),
        })
        if (res.ok) {
          const data = await res.json()
          setDraftId(data.draft.id)
          setSavedAt(new Date())
          lastSavedContent.current = html
        }
      } catch {
        // Silent — autosave failure is non-blocking
      }
    }, 30_000)

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current)
    }
  }, [html, contentMode, visibility, draftId])

  function getMediaType(): 'none' | 'image' | 'video' | 'audio' {
    if (mediaFiles.length === 0) return 'none'
    const mime = mediaFiles[0].mimeType
    if (mime.startsWith('image/')) return 'image'
    if (mime.startsWith('video/')) return 'video'
    if (mime.startsWith('audio/')) return 'audio'
    return 'none'
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData()
    fd.set('content', html)
    fd.set('contentMode', contentMode)
    fd.set('visibility', visibility)
    fd.set('mediaKeys', JSON.stringify(mediaFiles.map((f) => f.objectKey)))
    fd.set('mediaType', getMediaType())
    if (draftId) fd.set('draftId', draftId)
    if (schedule) {
      const scheduled = buildScheduledDate(schedule.date, schedule.slot)
      fd.set('scheduledFor', scheduled.toISOString())
    }
    startTransition(async () => {
      await publishSignal(fd)
    })
  }

  const plainLen = html.replace(/<[^>]*>/g, '').length
  const canPublish = plainLen > 0

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <ModeSelectorMvp value={contentMode} onChange={setContentMode} />

      <TiptapEditor onHtmlChange={setHtml} />

      <MediaUploader
        files={mediaFiles}
        onAdd={(f) => setMediaFiles((prev) => [...prev, f])}
        onRemove={(key) => setMediaFiles((prev) => prev.filter((f) => f.objectKey !== key))}
      />

      <VisibilitySelector value={visibility} onChange={setVisibility} />

      <SchedulePicker value={schedule} onChange={setSchedule} />

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || !canPublish}
          className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-10 font-medium text-[var(--color-text-inverse)] disabled:opacity-40"
        >
          {pending
            ? 'Sending…'
            : schedule
            ? 'Schedule Signal'
            : 'Send Signal'}
        </button>
        <AutosaveIndicator savedAt={savedAt} />
      </div>
    </form>
  )
}
```

---

## Step 12 — Update Composer Page

Update `src/app/(studio)/studio/content/new/page.tsx`:

```typescript
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { ComposeClient } from './compose-client'

export default async function ComposePage() {
  const { user, session } = await getSession()
  if (!user || !session) redirect('/sign-in')

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold mb-8">New Signal</h1>
      <ComposeClient />
    </div>
  )
}
```

---

## Step 13 — Drafts Page (Studio)

Create `src/app/(studio)/studio/content/drafts/page.tsx`:

```typescript
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { getDrafts } from '@/lib/drafts'
import Link from 'next/link'

export default async function DraftsPage() {
  const { user } = await getSession()
  if (!user) redirect('/sign-in')

  const userDrafts = await getDrafts(user.id)

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-2xl font-semibold">Drafts</h1>
        <Link
          href="/studio/content/new"
          className="text-sm font-medium hover:underline"
        >
          + New Signal
        </Link>
      </div>

      {userDrafts.length === 0 ? (
        <p className="text-muted-foreground text-sm">No drafts yet.</p>
      ) : (
        <ul className="space-y-3">
          {userDrafts.map((draft) => {
            const preview = draft.content
              ? draft.content.replace(/<[^>]*>/g, '').slice(0, 120)
              : 'Empty draft'
            const updated = new Date(draft.updatedAt).toLocaleDateString()
            return (
              <li key={draft.id}>
                <Link
                  href={`/studio/content/new?draft=${draft.id}`}
                  className="block rounded-lg border border-border p-4 hover:bg-accent/50 transition-colors"
                >
                  <p className="text-sm line-clamp-2">{preview}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {draft.title ?? 'Untitled'} · Updated {updated}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
```

---

## Step 14 — Update StudioNav

Add Drafts link to `src/components/studio/StudioNav.tsx`. Update the `NAV_ITEMS` array:

```typescript
const NAV_ITEMS = [
  { label: 'Studio', href: '/studio' },
  { label: 'Content', href: '/studio/content' },
  { label: 'Drafts', href: '/studio/content/drafts' },
  { label: 'Analytics', href: '/studio/analytics' },
  { label: 'Score', href: '/studio/score' },
  { label: 'Soul Ledger', href: '/studio/soul-ledger' },
  { label: 'Settings', href: '/studio/settings' },
]
```

---

## Step 15 — Verify

Run checks in order. Do not proceed past a failing check.

```bash
# 1. TypeScript — no errors
npm run build

# 2. Start dev server
npm run dev
```

Manual checks:

```
✓ /studio/content/new          → Composer loads with all new controls
✓ /studio/compose              → Redirects to /studio/content/new
✓ Write something and wait 30s → "Saved" indicator appears briefly
✓ Refresh page after autosave  → Draft appears at /studio/content/drafts
✓ Add a media file             → Uploads to MinIO, preview appears
✓ Toggle "Schedule for later"  → Date + Morning/Afternoon/Evening slots appear
✓ Publish a post               → Redirects to /signal, post appears in feed
✓ Check DB soul_ledger table   → One stamp exists for the published post
✓ No character count shown     → Counter removed
```

---

## What NOT to Do

- Do not add a character count display — spec says none
- Do not build the Project Post or Portfolio Post modes yet — those come when creator type detection is implemented in Phase 10
- Do not modify the Feed, profile pages, or auth flows
- Do not build the Light sidebar — that is Phase 3+

---

## Files Changed Summary

| Action | File |
|---|---|
| Created | `src/lib/drafts.ts` |
| Created | `src/lib/storage.ts` |
| Created | `src/lib/soul-ledger.ts` |
| Created | `src/lib/schedule.ts` |
| Created | `src/app/api/drafts/route.ts` |
| Created | `src/app/api/drafts/[id]/route.ts` |
| Created | `src/app/api/uploads/route.ts` |
| Created | `src/app/(studio)/studio/content/new/page.tsx` |
| Created | `src/app/(studio)/studio/content/new/actions.ts` |
| Created | `src/app/(studio)/studio/content/new/compose-client.tsx` |
| Created | `src/app/(studio)/studio/content/drafts/page.tsx` |
| Created | `src/app/(studio)/studio/compose/page.tsx` (redirect) |
| Created | `src/components/composer/SchedulePicker.tsx` |
| Created | `src/components/composer/MediaUploader.tsx` |
| Created | `src/components/composer/AutosaveIndicator.tsx` |
| Modified | `src/app/(marketing)/(auth)/actions.ts` |
| Modified | `src/components/studio/StudioNav.tsx` |

---

*Phase 2 complete when all Step 15 checks pass.*
*Next brief: Phase 3 — Soul Ledger + Coherence Score Foundation*
