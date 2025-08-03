# Supabase Database Setup Guide

## 🔍 Finding Your Supabase Database

### 1. Access Supabase Dashboard
- Go to [supabase.com](https://supabase.com)
- Sign in to your account
- Select your project

### 2. Database Access Options

#### Option A: SQL Editor (Recommended)
1. In your Supabase dashboard, click **"SQL Editor"** in the left sidebar
2. You can run SQL queries directly here
3. Use the provided SQL scripts from the `scripts/` folder

#### Option B: Table Editor
1. Click **"Table Editor"** in the left sidebar
2. View and edit tables visually
3. Create new tables using the UI

#### Option C: Direct Database Connection
1. Go to **Settings** → **Database**
2. Find connection details:
   - Host: `db.xxx.supabase.co`
   - Database: `postgres`
   - Port: `5432`
   - User: `postgres`
   - Password: [your project password]

### 3. Running the Setup Scripts

#### In Supabase SQL Editor:
1. Copy the content from `scripts/create-file-metadata-table.sql`
2. Paste it in the SQL Editor
3. Click **"Run"**
4. Repeat for `scripts/update-file-metadata-table.sql`

#### Check if Tables Exist:
\`\`\`sql
-- List all tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public';

-- Check file_metadata table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'file_metadata';
\`\`\`

## 🔧 Authentication Configuration

### 1. Email Settings
1. Go to **Authentication** → **Settings**
2. **Site URL**: Set to your domain (e.g., `https://your-domain.com`)
3. **Redirect URLs**: Add:
   - `https://your-domain.com/auth/callback`
   - `http://localhost:3000/auth/callback`

### 2. Email Confirmation
1. In **Authentication** → **Settings**
2. **Email Confirmation**: Toggle ON/OFF as needed
3. For testing, you can disable email confirmation

### 3. Google OAuth Setup
1. Go to **Authentication** → **Providers**
2. Enable **Google**
3. Add your Google OAuth credentials:
   - Client ID
   - Client Secret
4. Set authorized redirect URIs in Google Console:
   - `https://xxx.supabase.co/auth/v1/callback`

## 🛠️ Troubleshooting

### Email Not Received
1. Check spam folder
2. Verify email settings in Supabase
3. Use demo login for testing
4. Disable email confirmation temporarily

### Google OAuth CSP Error
1. Check domain configuration
2. Verify redirect URLs
3. Use demo login as alternative

### Database Connection Issues
1. Verify environment variables
2. Check Supabase project status
3. Ensure RLS policies are correct

## 📊 Viewing Data

### Check User Registrations:
\`\`\`sql
SELECT id, email, created_at, email_confirmed_at
FROM auth.users
ORDER BY created_at DESC;
\`\`\`

### Check File Uploads:
\`\`\`sql
SELECT id, filename, type, size, region, uploaded_at
FROM file_metadata
ORDER BY uploaded_at DESC;
\`\`\`

### Reset Demo Data:
\`\`\`sql
-- Clear all file metadata (be careful!)
DELETE FROM file_metadata WHERE user_id = 'demo-user-123';
