# ReachInbox Email Onebox 📧

A feature-rich, AI-powered email aggregator that synchronizes multiple IMAP accounts in real-time, categorizes emails using AI, and provides intelligent reply suggestions using RAG (Retrieval-Augmented Generation).

## 🌟 Features

### ✅ Core Features Implemented

1. **Real-Time Email Synchronization**
   - Persistent IMAP connections with IDLE mode (no polling!)
   - Support for multiple accounts (minimum 2)
   - Syncs last 30+ days of emails on startup
   - Automatic reconnection on connection drops

2. **Searchable Storage with Elasticsearch**
   - Locally hosted Elasticsearch via Docker
   - Full-text search on subject, body, sender
   - Filter by account, folder, and category
   - Efficient bulk indexing

3. **AI-Based Email Categorization**
   - Powered by OpenAI GPT-4
   - Categories: Interested, Meeting Booked, Not Interested, Spam, Out of Office
   - Batch processing for efficiency
   - Automatic recategorization available

4. **Slack & Webhook Integration**
   - Slack notifications for "Interested" emails
   - Generic webhook triggers (webhook.site compatible)
   - Rich notification format with email details

5. **Frontend Interface**
   - Clean, responsive UI
   - Email list with search and filters
   - Real-time statistics dashboard
   - AI categorization display
   - Email detail modal

6. **AI-Powered Reply Suggestions (RAG)** 🎯
   - ChromaDB vector database for templates
   - Contextual reply generation using RAG
   - Personalized responses based on email content
   - Pre-seeded with professional templates

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- IMAP email accounts (Gmail recommended with app passwords)
- OpenAI API key

### 1. Clone and Install

```bash
cd Reachin
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# IMAP Accounts (at least 2 required)
IMAP_ACCOUNT_1_USER=your-email-1@gmail.com
IMAP_ACCOUNT_1_PASSWORD=your-app-password-1
IMAP_ACCOUNT_1_HOST=imap.gmail.com
IMAP_ACCOUNT_1_PORT=993
IMAP_ACCOUNT_1_TLS=true

IMAP_ACCOUNT_2_USER=your-email-2@gmail.com
IMAP_ACCOUNT_2_PASSWORD=your-app-password-2
IMAP_ACCOUNT_2_HOST=imap.gmail.com
IMAP_ACCOUNT_2_PORT=993
IMAP_ACCOUNT_2_TLS=true

# OpenAI
OPENAI_API_KEY=sk-your-openai-api-key

# Optional: Slack & Webhooks
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
WEBHOOK_URL=https://webhook.site/your-unique-url
```

### 3. Start Services

```bash
# Start Elasticsearch and ChromaDB
docker-compose up -d

# Wait for services to be healthy (30 seconds)
sleep 30

# Verify Elasticsearch is running
curl http://localhost:9200/_cluster/health
```

### 4. Start Backend

```bash
# Development mode with auto-reload
npm run dev

# Or build and run production
npm run build
npm start
```

The API will be available at `http://localhost:3000`

### 5. Open Frontend

```bash
# Serve the frontend (use any static server)
cd frontend
python3 -m http.server 8080
# Or use: npx serve .
```

Open `http://localhost:8080` in your browser

## 📡 API Documentation

### Base URL: `http://localhost:3000/api`

### Endpoints

#### 1. Search Emails
```http
GET /api/emails?query=interview&account=account-1&category=Interested
```

**Query Parameters:**
- `query` (optional): Search term for subject/body/sender
- `account` (optional): Filter by account ID
- `folder` (optional): Filter by folder (default: INBOX)
- `category` (optional): Filter by AI category
- `from` (optional): Pagination offset (default: 0)
- `size` (optional): Results per page (default: 20)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "messageId": "unique-message-id",
      "from": "sender@example.com",
      "to": ["recipient@example.com"],
      "subject": "Job Interview Invitation",
      "body": "Email content...",
      "folder": "INBOX",
      "accountId": "account-1",
      "receivedDate": "2025-11-13T10:30:00.000Z",
      "aiCategory": "Interested"
    }
  ],
  "total": 42,
  "from": 0,
  "size": 20
}
```

#### 2. Get Single Email
```http
GET /api/emails/:messageId
```

#### 3. Update Email Category
```http
PUT /api/emails/:messageId/category
Content-Type: application/json

{
  "category": "Interested"
}
```

#### 4. Recategorize with AI
```http
POST /api/emails/:messageId/recategorize
```

#### 5. Get AI Reply Suggestion
```http
POST /api/emails/:messageId/suggest-reply
```

**Response:**
```json
{
  "success": true,
  "data": {
    "emailId": "message-id",
    "suggestedReply": "Thank you for your interest! I would be happy to schedule a meeting...",
    "confidence": 0.85,
    "context": ["Template 1", "Template 2"]
  }
}
```

#### 6. Get Statistics
```http
GET /api/stats
```

#### 7. List Accounts
```http
GET /api/accounts
```

#### 8. Health Check
```http
GET /api/health
```

## 🧪 Testing with Postman

### Import Collection

Use the provided Postman collection in `postman/ReachInbox-API.postman_collection.json`

Or manually create requests:

1. **Search All Emails**
   - GET `{{base_url}}/api/emails`

2. **Search Interested Emails**
   - GET `{{base_url}}/api/emails?category=Interested`

3. **Get Email by ID**
   - GET `{{base_url}}/api/emails/{{message_id}}`

4. **AI Reply Suggestion**
   - POST `{{base_url}}/api/emails/{{message_id}}/suggest-reply`

5. **Get Statistics**
   - GET `{{base_url}}/api/stats`

## 🏗️ Project Architecture

```
src/
├── config/              # Configuration management
│   └── index.ts         # Environment variables & validation
├── types/               # TypeScript interfaces
│   └── index.ts         # Email, Category, Config types
├── services/
│   ├── imap/            # IMAP sync with IDLE mode
│   │   ├── connection.ts   # Single account connection
│   │   └── index.ts        # Multi-account manager
│   ├── elasticsearch/   # Search & storage
│   │   └── index.ts     # ES client & queries
│   ├── ai/              # AI services
│   │   ├── categorizer.ts  # OpenAI categorization
│   │   └── rag.ts          # RAG reply suggestions
│   └── integrations/    # External integrations
│       ├── slack.ts     # Slack notifications
│       └── webhook.ts   # Generic webhooks
├── routes/              # Express API routes
│   ├── emails.ts        # Email CRUD & search
│   ├── accounts.ts      # Account management
│   └── health.ts        # Health checks
├── utils/               # Utilities
│   └── logger.ts        # Winston logger
└── index.ts             # Application entry point

frontend/
└── index.html           # Single-page UI
```

## 🔄 Email Processing Pipeline

```
1. IMAP fetches new email (IDLE notification)
   ↓
2. Parse email (mailparser)
   ↓
3. AI categorization (OpenAI GPT-4)
   ↓
4. Index in Elasticsearch
   ↓
5. If "Interested" → Trigger Slack + Webhook
```

## 🎯 Key Implementation Highlights

### IMAP IDLE Mode (No Polling!)

```typescript
// Real-time email notifications
this.imap.on('mail', (numNewMsgs) => {
  this.emit('new-mail', numNewMsgs);
});
```

### AI Categorization with Prompt Engineering

```typescript
const prompt = `Analyze this email and categorize into:
- Interested: Shows interest in product/service
- Meeting Booked: Confirms or schedules meeting
- Not Interested: Declines or shows no interest
- Spam: Promotional or irrelevant
- Out of Office: Automated OOO reply`;
```

### RAG Pipeline for Reply Suggestions

1. Query vector DB with email context
2. Retrieve relevant templates
3. Generate personalized reply with LLM + context

## 🐛 Troubleshooting

### Elasticsearch Connection Error

```bash
# Check if Elasticsearch is running
docker ps | grep elasticsearch

# Check logs
docker logs reachinbox-elasticsearch

# Restart if needed
docker-compose restart elasticsearch
```

### Gmail IMAP Issues

1. Enable IMAP in Gmail settings
2. Use App Passwords (not regular password)
3. Enable "Less secure app access" if needed

### IDLE Mode Not Working

- Verify IMAP server supports IDLE
- Check firewall/network settings
- Look for connection timeout errors in logs

## 📊 Performance Considerations

- **Connection Pooling**: Max 5 IMAP connections per account
- **Batch Processing**: AI categorization in batches of 5
- **Bulk Indexing**: Elasticsearch bulk API for multiple emails
- **Rate Limiting**: 1s delay between AI batches
- **Caching**: Vector DB queries cached for RAG

## 🔐 Security Notes

- Never commit `.env` file
- Use app-specific passwords for IMAP
- Secure webhook URLs
- Rate limit API endpoints in production
- Sanitize email content before display

## 📹 Demo Video

**Duration:** Under 5 minutes

**Covers:**
1. Docker services startup
2. Backend initialization & IMAP sync
3. Postman API demonstrations
4. Frontend UI walkthrough
5. AI categorization in action
6. Slack notification demo
7. RAG reply suggestion

## 🎓 Assignment Checklist

- [x] Real-time IMAP sync with IDLE mode (2+ accounts)
- [x] Last 30+ days email sync
- [x] Elasticsearch storage & search
- [x] Filter by folder & account
- [x] AI categorization (5 categories)
- [x] Slack notifications for "Interested"
- [x] Webhook integration (webhook.site)
- [x] Frontend interface
- [x] Email search functionality
- [x] AI-powered reply suggestions (RAG)

## 📦 Dependencies

### Core
- **express**: REST API framework
- **node-imap**: IMAP client with IDLE support
- **@elastic/elasticsearch**: Elasticsearch client
- **openai**: OpenAI API client
- **chromadb**: Vector database for RAG

### Integrations
- **@slack/webhook**: Slack notifications
- **axios**: HTTP client for webhooks

### Utilities
- **winston**: Logging
- **dotenv**: Environment variables
- **mailparser**: Email parsing

## 🚀 Production Deployment Tips

1. Use environment-specific configs
2. Set up proper logging (file rotation)
3. Implement health checks & monitoring
4. Use Redis for email queue (failure recovery)
5. Add authentication to API endpoints
6. Set up HTTPS/TLS
7. Use managed Elasticsearch (AWS OpenSearch)
8. Implement rate limiting
9. Add retry logic for external APIs
10. Set up automated backups

## 📝 License

MIT

## 👥 Credits

Built for ReachInbox Backend Engineer Assignment

**Features Implemented:** All 6 core features including bonus RAG feature!
