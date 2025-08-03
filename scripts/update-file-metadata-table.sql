-- Update file_metadata table to support encryption and thumbnails
ALTER TABLE file_metadata 
ADD COLUMN IF NOT EXISTS thumbnail TEXT,
ADD COLUMN IF NOT EXISTS encrypted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS encryption_data JSONB;

-- Create additional indexes
CREATE INDEX IF NOT EXISTS idx_file_metadata_encrypted ON file_metadata(encrypted);
CREATE INDEX IF NOT EXISTS idx_file_metadata_thumbnail ON file_metadata(thumbnail) WHERE thumbnail IS NOT NULL;

-- Update RLS policies to include new columns
DROP POLICY IF EXISTS "Users can view their own files" ON file_metadata;
CREATE POLICY "Users can view their own files" ON file_metadata
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own files" ON file_metadata;
CREATE POLICY "Users can insert their own files" ON file_metadata
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own files" ON file_metadata;
CREATE POLICY "Users can update their own files" ON file_metadata
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own files" ON file_metadata;
CREATE POLICY "Users can delete their own files" ON file_metadata
  FOR DELETE USING (auth.uid() = user_id);
