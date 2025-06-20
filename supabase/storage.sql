-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) 
VALUES 
  ('avatars', 'avatars', true),
  ('book-covers', 'book-covers', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for avatars
CREATE POLICY "Avatar images are publicly accessible" ON storage.objects 
FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Anyone can upload an avatar" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

CREATE POLICY "Anyone can update their own avatar" ON storage.objects 
FOR UPDATE USING (auth.uid()::text = (storage.foldername(name))[1] AND bucket_id = 'avatars');

CREATE POLICY "Anyone can delete their own avatar" ON storage.objects 
FOR DELETE USING (auth.uid()::text = (storage.foldername(name))[1] AND bucket_id = 'avatars');

-- Set up storage policies for book covers
CREATE POLICY "Book covers are publicly accessible" ON storage.objects 
FOR SELECT USING (bucket_id = 'book-covers');

CREATE POLICY "Anyone can upload a book cover" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'book-covers' AND auth.role() = 'authenticated');

CREATE POLICY "Anyone can update their own book cover" ON storage.objects 
FOR UPDATE USING (auth.uid()::text = (storage.foldername(name))[1] AND bucket_id = 'book-covers');

CREATE POLICY "Anyone can delete their own book cover" ON storage.objects 
FOR DELETE USING (auth.uid()::text = (storage.foldername(name))[1] AND bucket_id = 'book-covers');