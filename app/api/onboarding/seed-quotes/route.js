import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

/**
 * POST /api/onboarding/seed-quotes
 * Seeds user's collection with high-quality quotes from selected topics
 * Called after user selects favorite topics in onboarding
 */
export async function POST(request) {
  try {
    const supabase = await createClient()

    // Verify authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Parse request body
    const body = await request.json()
    const { topics } = body

    if (!topics || !Array.isArray(topics) || topics.length === 0) {
      return NextResponse.json({ error: 'At least one topic is required' }, { status: 400 })
    }

    // Check if already seeded
    const { data: profile } = await supabase
      .from('profiles')
      .select('onboarding_quotes_seeded')
      .eq('id', user.id)
      .single()

    if (profile?.onboarding_quotes_seeded) {
      return NextResponse.json({
        success: true,
        message: 'Quotes already seeded',
        seeded: 0
      })
    }

    // Get top quotes for selected topics in a single query (avoids N+1)
    const selectedTopics = topics.slice(0, 3) // Max 3 topics
    const quotesPerTopic = Math.ceil(5 / selectedTopics.length)

    const { data: allQuotes } = await supabase
      .from('quotes')
      .select('id, primary_topic')
      .in('primary_topic', selectedTopics)
      .eq('is_public', true)
      .order('like_count', { ascending: false })
      .limit(selectedTopics.length * quotesPerTopic * 2) // Fetch extra for distribution

    // Group by topic and take quotesPerTopic from each, then flatten and limit to 5
    const quotesByTopic = {}
    for (const quote of allQuotes || []) {
      if (!quotesByTopic[quote.primary_topic]) {
        quotesByTopic[quote.primary_topic] = []
      }
      if (quotesByTopic[quote.primary_topic].length < quotesPerTopic) {
        quotesByTopic[quote.primary_topic].push(quote.id)
      }
    }

    // Flatten and deduplicate, limit to 5 quotes
    const uniqueQuoteIds = [...new Set(Object.values(quotesByTopic).flat())].slice(0, 5)

    if (uniqueQuoteIds.length === 0) {
      // No quotes to seed, mark as complete anyway
      await supabase
        .from('profiles')
        .update({
          favorite_topics: topics,
          onboarding_quotes_seeded: true
        })
        .eq('id', user.id)

      return NextResponse.json({
        success: true,
        message: 'No quotes available for selected topics',
        seeded: 0
      })
    }

    // Insert into user_saves
    const savesData = uniqueQuoteIds.map(quoteId => ({
      user_id: user.id,
      quote_id: quoteId
    }))

    const { error: insertError } = await supabase
      .from('user_saves')
      .upsert(savesData, {
        onConflict: 'user_id,quote_id',
        ignoreDuplicates: true
      })

    if (insertError) {
      console.error('Error seeding quotes:', insertError)
      // Don't fail - user can still continue
    }

    // Update profile with topics and seeded flag
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        favorite_topics: topics,
        onboarding_quotes_seeded: true
      })
      .eq('id', user.id)

    if (updateError) {
      console.error('Error updating profile:', updateError)
    }

    return NextResponse.json({
      success: true,
      message: 'Quotes seeded successfully',
      seeded: uniqueQuoteIds.length,
      topics: topics
    })

  } catch (error) {
    console.error('Error in seed-quotes API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
