# OAuth Setup Guide for Wordcy

## Google OAuth Setup

### 1. Google Cloud Console Configuration

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google+ API:
   - Go to "APIs & Services" → "Library"
   - Search for "Google+ API" and enable it
4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth client ID"
   - Application type: "Web application"
   - Name: "Wordcy"
   - Authorized JavaScript origins:
     - `http://localhost:3000`
     - `https://zmzktpseroqnyogliobw.supabase.co`
   - Authorized redirect URIs:
     - `https://zmzktpseroqnyogliobw.supabase.co/auth/v1/callback`
     - `http://localhost:3000/api/auth/callback`
   - Copy the Client ID and Client Secret

### 2. Supabase Configuration

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard/project/zmzktpseroqnyogliobw/auth/providers)
2. Navigate to Authentication → Providers
3. Find Google and click "Enable"
4. Add your Google OAuth credentials:
   - Client ID: (paste from Google Cloud Console)
   - Client Secret: (paste from Google Cloud Console)
5. Save the configuration

### 3. Test the Setup

1. Go to http://localhost:3000/auth/login
2. Click the Google button
3. You should be redirected to Google's OAuth consent screen
4. After authorization, you'll be redirected back to your app

## Twitter/X OAuth Setup

1. Go to [Twitter Developer Portal](https://developer.twitter.com/)
2. Create a new app
3. In app settings, add callback URL:
   - `https://zmzktpseroqnyogliobw.supabase.co/auth/v1/callback`
4. Copy API Key and API Secret
5. Add to Supabase Dashboard → Authentication → Providers → Twitter

## Instagram OAuth Setup

Note: Instagram OAuth requires Facebook Developer account and app review.

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app
3. Add Instagram Basic Display product
4. Configure OAuth Redirect URI:
   - `https://zmzktpseroqnyogliobw.supabase.co/auth/v1/callback`
5. Submit for app review (required for production)

## Troubleshooting

### redirect_uri_mismatch Error
- Ensure the redirect URI in Google Cloud Console exactly matches Supabase's callback URL
- Wait 5-10 minutes after making changes for them to propagate
- Clear browser cache and cookies

### 401 Unauthorized
- Check that Client ID and Secret are correctly copied
- Ensure the Google+ API is enabled in Google Cloud Console
- Verify Supabase environment variables are set correctly