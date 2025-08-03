-- Update file_metadata table to support storage classes and regional buckets
ALTER TABLE file_metadata 
ADD COLUMN IF NOT EXISTS bucket TEXT,
ADD COLUMN IF NOT EXISTS storage_class TEXT DEFAULT 'STANDARD';

-- Create index for storage class queries
CREATE INDEX IF NOT EXISTS idx_file_metadata_storage_class ON file_metadata(storage_class);
CREATE INDEX IF NOT EXISTS idx_file_metadata_bucket ON file_metadata(bucket);

-- Update existing records to have default values
UPDATE file_metadata 
SET storage_class = 'STANDARD' 
WHERE storage_class IS NULL;

UPDATE file_metadata 
SET bucket = CASE 
  WHEN region = 'us' THEN 'so-data-us-2025'
  WHEN region = 'eu' THEN 'so-data-eu-2025'
  WHEN region = 'asia' THEN 'so-data-asia-2025'
  ELSE 'so-data-us-2025'
END
WHERE bucket IS NULL;
