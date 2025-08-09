# Wordcy - Book Quotes Collection App

A web application for saving and sharing your favorite quotes from books.

## Features

- 📚 Save quotes from your favorite books
- 🔍 Search books using Google Books API
- 👥 Social authentication (Google, Twitter, Instagram)
- 🌓 Dark/Light mode support
- 📱 Mobile responsive design
- 🔗 Share your public profile
- 🎨 Customizable quote fonts

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Supabase account
- Google Books API key

### Setup

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Set up Supabase:**
   - Create a new Supabase project at [supabase.com](https://supabase.com)
   - Run the SQL schema from `supabase/schema.sql` in your Supabase SQL editor
   - Enable social authentication providers (Google, Twitter, Instagram) in Supabase Auth settings

3. **Configure environment variables:**
   - Copy `.env.local.example` to `.env.local`
   - Fill in your Supabase and Google Books API credentials:
     ```
     NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
     NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
     NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY=your_google_books_api_key
     # Server-only (never ship to client)
     SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
     ```
   - Important: `SUPABASE_SERVICE_ROLE_KEY` must only be used on the server (API routes, server components, edge functions). Never expose it to the browser.

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open [http://localhost:3000](http://localhost:3000) in your browser**

## Project Structure

- `/app` - Next.js 13+ app directory
- `/components` - Reusable React components
- `/lib` - Utility functions and API clients
- `/public` - Static assets
- `/supabase` - Database schema and migrations

## Tech Stack

- **Frontend:** Next.js 15, React 19, Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Authentication, Storage)
- **APIs:** Google Books API
- **Styling:** Tailwind CSS with dark mode support

## Development

```bash
npm run dev    # Start development server
npm run build  # Build for production
npm run start  # Start production server
```

## License

MIT
