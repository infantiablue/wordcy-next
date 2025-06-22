-- Add missing UPDATE policy for books table
-- This allows authenticated users (including admins) to update book records

CREATE POLICY "Authenticated users can update books" ON public.books
  FOR UPDATE USING (auth.role() = 'authenticated');