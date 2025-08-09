import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { createClient as createServerSupabase } from '@/lib/supabase/server'

const ADMIN_EMAIL = 'dangtruong@gmail.com'

export async function DELETE(request) {
  try {
    // 1) Authenticate the requester using server-side Supabase client (cookies)
    const supabase = await createServerSupabase()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user || user.email !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 401 }
      )
    }

    // 2) Parse request body
    const body = await request.json().catch(() => ({}))
    const { bookId } = body

    if (!bookId) {
      return NextResponse.json(
        { error: 'Book ID is required' },
        { status: 400 }
      )
    }

    // 3) Use service client for privileged operations (bypass RLS safely on server)
    const service = createServiceClient()

    // Double-check the book exists and has no quotes
    const { data: bookCheck, error: checkError } = await service
      .from('books')
      .select(`
        id,
        title,
        author,
        quotes (id)
      `)
      .eq('id', bookId)
      .single()

    if (checkError || !bookCheck) {
      console.error('Error checking book before admin delete:', checkError)
      return NextResponse.json(
        { error: 'Book not found or inaccessible' },
        { status: 404 }
      )
    }

    const quoteCount = bookCheck.quotes?.length || 0
    if (quoteCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete book "${bookCheck.title}" - it has ${quoteCount} associated quotes` },
        { status: 400 }
      )
    }

    // Perform the admin delete with service role privileges
    const { error: deleteError } = await service
      .from('books')
      .delete()
      .eq('id', bookId)

    if (deleteError) {
      console.error('Admin delete error:', deleteError)
      return NextResponse.json(
        { error: `Failed to delete book: ${deleteError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: `Book "${bookCheck.title}" deleted successfully`,
      deletedBook: {
        id: bookId,
        title: bookCheck.title,
        author: bookCheck.author
      }
    })

  } catch (error) {
    console.error('Unexpected error in admin delete:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

