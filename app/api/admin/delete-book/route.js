import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const ADMIN_EMAIL = 'dangtruong@gmail.com'

export async function DELETE(request) {
  try {
    const body = await request.json()
    const { bookId, adminEmail } = body

    // Verify admin permissions
    if (!adminEmail || adminEmail !== ADMIN_EMAIL) {
      return NextResponse.json(
        { error: 'Unauthorized: Admin access required' },
        { status: 403 }
      )
    }

    if (!bookId) {
      return NextResponse.json(
        { error: 'Book ID is required' },
        { status: 400 }
      )
    }

    // Create admin client with service role key (bypasses RLS)
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )

    // Double-check the book exists and has no quotes
    const { data: bookCheck, error: checkError } = await supabaseAdmin
      .from('books')
      .select(`
        id,
        title,
        author,
        quotes (id)
      `)
      .eq('id', bookId)
      .single()

    if (checkError) {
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
    const { error: deleteError, data: deleteData } = await supabaseAdmin
      .from('books')
      .delete()
      .eq('id', bookId)
      .select()

    if (deleteError) {
      console.error('Admin delete error:', deleteError)
      return NextResponse.json(
        { error: `Failed to delete book: ${deleteError.message}` },
        { status: 500 }
      )
    }

    console.log('Admin delete successful for book:', bookCheck.title)
    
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