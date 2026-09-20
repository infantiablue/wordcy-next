import { NextResponse } from 'next/server'
import { verifyAdminAccess } from '@/lib/admin'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { isValidUUID } from '@/lib/utils'

const PAGE_SIZE = 50

export async function GET(request, { params }) {
  const { authorized } = await verifyAdminAccess(createServerSupabase)
  if (!authorized) return NextResponse.json({ error: 'Unauthorized: Admin access required' }, { status: 401 })

  const { id } = await params
  if (!isValidUUID(id)) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const page = Math.max(1, Number.parseInt(new URL(request.url).searchParams.get('page') || '1', 10) || 1)
  const service = createServiceClient()
  const offset = (page - 1) * PAGE_SIZE

  const [{ data: profile }, { data: authData, error: authError }, { count, error: countError }, { data: saves, error: savesError }] = await Promise.all([
    service.from('profiles').select('id, username, avatar_url, created_at').eq('id', id).maybeSingle(),
    service.auth.admin.getUserById(id),
    service.from('user_saves').select('id', { count: 'exact', head: true }).eq('user_id', id),
    service
      .from('user_saves')
      .select('id, notes, created_at, quotes(id, content, is_public, source, books(title, author))')
      .eq('user_id', id)
      .order('created_at', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1),
  ])

  if (authError || !authData?.user || !profile) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  if (countError || savesError) return NextResponse.json({ error: 'Failed to load saved quotes' }, { status: 500 })

  return NextResponse.json({
    user: {
      id: profile.id,
      email: authData.user.email || 'Unknown',
      username: profile.username,
      created_at: profile.created_at,
    },
    quotes: (saves || []).map((save) => ({ ...save.quotes, saved_at: save.created_at, notes: save.notes })).filter(Boolean),
    page,
    totalPages: Math.max(1, Math.ceil((count || 0) / PAGE_SIZE)),
    total: count || 0,
  })
}
