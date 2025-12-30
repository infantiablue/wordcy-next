import { createClient } from '@supabase/supabase-js'

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'dangtruong@gmail.com'

function getSupabaseAdmin() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    throw new Error('Missing Supabase URL')
  }
  
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!key) {
    throw new Error('Missing Supabase keys')
  }
  
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key)
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const userEmail = searchParams.get('userEmail')

  // Verify admin access
  if (userEmail !== ADMIN_EMAIL) {
    return Response.json({ error: 'Unauthorized' }, { status: 403 })
  }

  const results = {
    env_check: {},
    connection_test: {},
    insert_test: {},
    rls_test: {}
  }

  // Test 1: Environment variables
  results.env_check = {
    has_url: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    has_anon_key: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    has_service_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    url_starts_with: process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 20),
    key_type: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'service_role' : 'anon'
  }

  try {
    const supabase = getSupabaseAdmin()

    // Test 2: Connection
    try {
      const { count, error: countError } = await supabase
        .from('crawled_quotes')
        .select('*', { count: 'exact', head: true })
        
      if (countError) {
        results.connection_test = { success: false, error: countError }
      } else {
        results.connection_test = { success: true, current_count: count }
      }
    } catch (connError) {
      results.connection_test = { success: false, error: connError.message }
    }

    // Test 3: Insert
    try {
      const { data, error } = await supabase
        .from('crawled_quotes')
        .insert({
          content: 'Test quote for debugging - DELETE ME',
          author: 'Test Author',
          book_title: 'Test Book',
          book_cover_url: 'https://picsum.photos/200/300',
          category: 'Business',
          goodreads_book_id: 'test-debug-' + Date.now()
        })
        .select()
        
      if (error) {
        results.insert_test = { 
          success: false, 
          error: {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
            full_error: error
          }
        }
      } else {
        results.insert_test = { success: true, inserted_id: data?.[0]?.id }
        
        // Clean up test data
        await supabase
          .from('crawled_quotes')
          .delete()
          .eq('id', data[0].id)
      }
    } catch (insertError) {
      results.insert_test = { success: false, error: insertError.message }
    }

    // Test 4: RLS policies
    try {
      // Try with anon client
      const anonClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      )
      
      const { count: anonCount, error: anonError } = await anonClient
        .from('crawled_quotes')
        .select('*', { count: 'exact', head: true })
        
      results.rls_test = {
        anon_can_read: !anonError,
        anon_error: anonError?.message,
        anon_count: anonCount
      }
    } catch (rlsError) {
      results.rls_test = { error: rlsError.message }
    }

  } catch (setupError) {
    results.setup_error = setupError.message
  }

  return Response.json(results)
}