import { createClient } from '@/lib/supabase/server'
import { validateUsername } from '@/lib/constants/username'
import { NextResponse } from 'next/server'

// Simple in-memory rate limiter - 10 requests per minute per user
const rateLimitMap = new Map()
const RATE_LIMIT = 10
const RATE_WINDOW = 60000 // 1 minute

function checkRateLimit(userId) {
  const now = Date.now()
  const userRequests = rateLimitMap.get(userId) || []
  const recentRequests = userRequests.filter((t) => now - t < RATE_WINDOW)

  if (recentRequests.length >= RATE_LIMIT) {
    return false
  }

  recentRequests.push(now)
  rateLimitMap.set(userId, recentRequests)
  return true
}

// Clean up old entries periodically to prevent memory leaks
setInterval(() => {
  const now = Date.now()
  for (const [userId, requests] of rateLimitMap.entries()) {
    const validRequests = requests.filter((t) => now - t < RATE_WINDOW)
    if (validRequests.length === 0) {
      rateLimitMap.delete(userId)
    } else {
      rateLimitMap.set(userId, validRequests)
    }
  }
}, RATE_WINDOW)

export async function POST(request) {
  try {
    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check rate limit
    if (!checkRateLimit(user.id)) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a moment.' },
        { status: 429 }
      )
    }

    const { username } = await request.json()

    // Validate username format
    const validation = validateUsername(username)
    if (!validation.valid) {
      return NextResponse.json({
        available: false,
        error: validation.error,
      })
    }

    // Check if username exists in database (case-insensitive)
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', validation.normalized)
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = no rows found, which means username is available
      console.error('Error checking username:', error)
      return NextResponse.json({
        available: false,
        error: 'Failed to check username availability',
      }, { status: 500 })
    }

    // If data exists, username is taken
    if (data) {
      return NextResponse.json({
        available: false,
        error: 'This username is already taken',
      })
    }

    // Username is available
    return NextResponse.json({
      available: true,
      error: null,
    })
  } catch (error) {
    console.error('Error in username check:', error)
    return NextResponse.json({
      available: false,
      error: 'An error occurred while checking username',
    }, { status: 500 })
  }
}
