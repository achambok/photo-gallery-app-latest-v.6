# SO-DATA Platform - Phase 1

**Sovereign Data Storage – User-Owned. Region-Specific. Privacy-Focused.**

A privacy-first sovereign storage platform that gives users complete control over their data with regional storage selection, client-side encryption, and metadata separation.

## 🌟 Features

### 🌍 Data Sovereignty
- **Regional Storage Selection**: Choose between US, EU, and ASIA regions
- **Data Isolation**: Your data stays in the selected region
- **Compliance Ready**: GDPR compliant EU storage option

### 🔐 Privacy-First Architecture
- **Client-Side Encryption**: Files encrypted before upload
- **Metadata Separation**: File content and metadata stored separately
- **Zero-Knowledge**: We can't access your encrypted files

### ⚡ Performance & Reliability
- **Cloudflare R2 Backend**: Fast, reliable object storage
- **Global CDN**: Optimized delivery worldwide
- **Supabase Auth**: Secure JWT-based authentication

### 📱 Cross-Platform Support
- **Web Application**: Modern React-based interface
- **JavaScript SDK**: `@so-data/sdk` for developers
- **Python SDK**: `so-data-sdk` for Python applications

## 🚀 Quick Start

### Installation

\`\`\`bash
# Clone the repository
git clone https://github.com/so-data/so-data-platform
cd so-data-platform

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Configure your environment variables
# Edit .env with your Supabase and Cloudflare credentials

# Run database migrations
npm run db:migrate

# Start development server
npm run dev
\`\`\`

### Environment Variables

\`\`\`env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Cloudflare R2 Configuration
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_R2_TOKEN=your_cloudflare_r2_token

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
\`\`\`

## 📚 SDK Usage

### JavaScript/TypeScript SDK

\`\`\`bash
npm install @so-data/sdk
\`\`\`

\`\`\`javascript
import SODataSDK from '@so-data/sdk'

const client = new SODataSDK({
  authToken: 'your-jwt-token',
  region: 'us',
  encryption: true
})

// Upload a file
const result = await client.uploadFile(file, {
  region: 'eu',
  tags: ['vacation', 'photos'],
  encrypt: true
})

// List files
const files = await client.listFiles('eu')

// Download a file
const fileBlob = await client.downloadFile(fileId, 'eu')
\`\`\`

### Python SDK

\`\`\`bash
pip install so-data-sdk
\`\`\`

\`\`\`python
from so_data_sdk import SODataSDK

client = SODataSDK(
    auth_token='your-jwt-token',
    region='us',
    encryption=True
)

# Upload a file
result = client.upload_file(
    file_path='./photo.jpg',
    region='eu',
    tags=['vacation', 'photos'],
    encrypt=True
)

# List files
files = client.list_files(region='eu')

# Download a file
file_data = client.download_file(file_id, region='eu')
