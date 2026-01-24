import { createClient } from '@/lib/supabase/server'
import { validateUsername } from '@/lib/constants/username'
import { NextResponse } from 'next/server'

/**
 * POST /api/username/set
 * Atomic username validation and save - prevents race conditions
 * between checking availability and saving
 */
export async function POST(request) {
  try {
    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { username } = await request.json()

    // Validate username format
    const validation = validateUsername(username)
    if (!validation.valid) {
      return NextResponse.json({
        success: false,
        error: validation.error,
      })
    }

    // Check if user already has a username (can only be set once)
    const { data: existingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', user.id)
      .single()

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Error fetching profile:', profileError)
      return NextResponse.json(
        { success: false, error: 'Failed to check profile' },
        { status: 500 }
      )
    }

    if (existingProfile?.username) {
      return NextResponse.json({
        success: false,
        error: 'Username has already been set and cannot be changed',
      })
    }

    // Attempt to set username (atomic operation)
    // The database unique constraint will prevent duplicates
    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        username: validation.normalized,
        onboarding_completed: true,
      })
      .eq('id', user.id)

    if (updateError) {
      // Handle unique constraint violation
      if (updateError.code === '23505') {
        return NextResponse.json({
          success: false,
          error: 'This username is already taken',
        })
      }

      console.error('Error setting username:', updateError)
      return NextResponse.json(
        { success: false, error: 'Failed to set username' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      username: validation.normalized,
    })
  } catch (error) {
    console.error('Error in username set:', error)
    return NextResponse.json(
      { success: false, error: 'An error occurred while setting username' },
      { status: 500 }
    )
  }
}
