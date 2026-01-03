// Utility to deduplicate and persist book covers in Supabase Storage
// Attempts to upload an external image to the `book-covers` bucket under a stable key
// Returns a public URL on success, or null on failure

const BUCKET = 'book-covers'

function toHttps(url) {
  if (!url) return null
  return url.replace(/^http:\/\//i, 'https://')
}

function slugify(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function buildCoverPath({ isbn, externalId, title, author }) {
  const base = isbn || externalId || `${slugify(title)}-${slugify(author)}` || 'unknown'
  return `covers/${base}.jpg`
}

export async function ensureCoverInStorage(supabase, { isbn, externalId, googleBooksId, title, author, sourceUrl }) {
  // Support both externalId (preferred) and googleBooksId (legacy) for backwards compatibility
  const bookExternalId = externalId || googleBooksId

  try {
    const src = toHttps(sourceUrl)
    if (!src) return { publicUrl: null, path: null }

    // Skip if already a Supabase URL
    if (src.includes('.supabase.co/storage/v1/object/public/')) {
      return { publicUrl: src, path: null }
    }

    const path = buildCoverPath({ isbn, externalId: bookExternalId, title, author })

    // Try to upload; if object exists, get the URL
    let uploadError = null

    try {
      const res = await fetch(src)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const blob = await res.blob()
      const contentType = blob.type || 'image/jpeg'
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType, upsert: false })
      uploadError = error || null
    } catch (e) {
      uploadError = e
    }

    // If conflict (already exists) or upload succeeded, return public URL
    if (!uploadError || (uploadError && String(uploadError.message || uploadError).includes('409'))) {
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
      return { publicUrl: data?.publicUrl || null, path }
    }

    // Fallback: return original URL
    return { publicUrl: src, path: null }
  } catch (err) {
    // On any failure, fallback to original URL
    return { publicUrl: toHttps(sourceUrl), path: null }
  }
}

export default ensureCoverInStorage

