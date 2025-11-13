# ReachInbox Email Onebox - AI Agent Instructions

## Project Overview
This is a feature-rich email aggregator backend system built with **TypeScript & Node.js** for the ReachInbox assignment. The system synchronizes multiple IMAP accounts in real-time, categorizes emails using AI, and provides searchable email storage with Elasticsearch.

## Architecture & Core Components

### 1. Real-Time IMAP Synchronization Layer
- Use **persistent IMAP connections with IDLE mode** (no polling/cron jobs)
- Support multiple accounts (minimum 2) with connection pooling
- Fetch last 30+ days of emails on initial sync
- Handle connection drops with automatic reconnection
- Libraries: `node-imap` or `imap-simple` for IDLE support
- Key pattern: Maintain separate connection handlers per account in `src/services/imap/`

### 2. Elasticsearch Storage Architecture
- Run Elasticsearch locally via **Docker** (docker-compose recommended)
- Index structure: One index per account or unified index with account field
- Required fields: `messageId`, `from`, `to`, `subject`, `body`, `folder`, `accountId`, `receivedDate`, `aiCategory`
- Search capabilities: Full-text search on subject/body, filtering by folder/account
- Location: Email indexing logic in `src/services/elasticsearch/`

### 3. AI Email Categorization Pipeline
- Categories: **Interested**, **Meeting Booked**, **Not Interested**, **Spam**, **Out of Office**
- Use LLM API (OpenAI, Anthropic, or local LLM) for classification
- Implement prompt engineering with few-shot examples
- Process emails asynchronously after fetch
- Store category in both Elasticsearch and vector DB if implementing feature #6
- Location: `src/services/ai/categorizer.ts`

### 4. Integration Layer
- **Slack**: Use Slack webhooks to notify on "Interested" emails
- **Generic Webhooks**: POST to webhook.site for external automation triggers
- Configuration: Store webhook URLs in `.env` (never hardcode)
- Location: `src/services/integrations/slack.ts`, `src/services/integrations/webhook.ts`

### 5. API & Frontend Interface
- RESTful API endpoints for email CRUD, search, filtering
- Key routes:
  - `GET /api/emails?account=&folder=&query=` - Search and filter
  - `GET /api/emails/:id` - Get single email
  - `PUT /api/emails/:id/category` - Update AI category
  - `GET /api/accounts` - List synced accounts
- Frontend: Simple React/Vue interface with email list, search bar, filters
- Location: `src/routes/`, `frontend/src/`

### 6. RAG-Powered Reply Suggestions (Bonus Feature)
- **Vector DB**: Use Pinecone, Weaviate, or ChromaDB for product/agenda embeddings
- **Training Data**: Store templates like "I am applying for a job. If interested, share meeting link: https://cal.com/example"
- **RAG Pipeline**:
  1. Extract email context (sender, subject, body)
  2. Query vector DB for relevant templates
  3. Use LLM with retrieved context to generate personalized reply
- Endpoint: `POST /api/emails/:id/suggest-reply`
- Location: `src/services/ai/rag.ts`, `src/services/vector-db/`

## Critical Developer Workflows

### Initial Setup
```bash
# Install dependencies
npm install

# Start Elasticsearch via Docker
docker-compose up -d elasticsearch

# Configure environment variables
cp .env.example .env
# Edit .env: Add IMAP credentials, OpenAI API key, Slack webhook URL

# Run database migrations (if using SQL for metadata)
npm run migrate

# Start development server
npm run dev
```

### Testing Email Sync
- Use test IMAP accounts (Gmail with app passwords or Ethereal for testing)
- Monitor logs for IDLE connection status and new email events
- Test with at least 2 accounts to validate multi-account handling

### Elasticsearch Verification
```bash
# Check cluster health
curl http://localhost:9200/_cluster/health

# View indexed emails
curl http://localhost:9200/emails/_search?pretty

# Test search query
curl -X POST http://localhost:9200/emails/_search -H 'Content-Type: application/json' -d '{"query": {"match": {"subject": "interview"}}}'
```

## Project-Specific Conventions

### Email Processing Pipeline
1. IMAP fetches new email → 2. Parse and normalize → 3. AI categorization → 4. Index in Elasticsearch → 5. Trigger integrations (Slack/webhooks) if "Interested"

### Error Handling Pattern
- IMAP errors: Log, wait 30s, attempt reconnect (max 3 retries)
- Elasticsearch errors: Queue emails in-memory/Redis, retry indexing
- AI API failures: Default to "Uncategorized", re-process in batch job
- Never crash the sync process due to downstream failures

### Configuration Management
- All credentials in `.env` (IMAP, API keys, webhook URLs)
- Use `dotenv` library, validate required vars on startup
- Example structure:
  ```
  IMAP_ACCOUNT_1_USER=user1@gmail.com
  IMAP_ACCOUNT_1_PASSWORD=apppassword
  IMAP_ACCOUNT_1_HOST=imap.gmail.com
  OPENAI_API_KEY=sk-...
  SLACK_WEBHOOK_URL=https://hooks.slack.com/...
  ```

### Code Organization
```
src/
├── services/
│   ├── imap/          # IMAP connection & sync logic
│   ├── elasticsearch/ # Indexing & search queries
│   ├── ai/            # Categorization & RAG
│   └── integrations/  # Slack, webhooks
├── routes/            # Express/Fastify API routes
├── models/            # Data models & types
├── utils/             # Helpers (email parsing, validation)
└── config/            # App configuration loader
```

## Key Implementation Notes

- **No Polling**: Use IMAP IDLE for push notifications, not interval-based fetches
- **Docker Required**: Elasticsearch must run in Docker (include `docker-compose.yml`)
- **TypeScript**: Strict mode enabled, use proper types for emails, IMAP responses
- **Demo-Ready**: Ensure Postman collection covers all backend features before frontend integration
- **Video Demo**: Keep under 5 minutes - show sync, search, AI categorization, and integrations

## Testing Checklist
- [ ] Multiple IMAP accounts sync correctly
- [ ] IDLE mode works (new emails appear without manual refresh)
- [ ] Elasticsearch indexes emails with all required fields
- [ ] Search returns accurate results with filters
- [ ] AI categorizes emails into correct buckets
- [ ] Slack notification sent for "Interested" emails
- [ ] Webhook triggers on categorization events
- [ ] Frontend displays emails with search and filters (if implemented)
- [ ] RAG suggests contextually relevant replies (bonus feature)

## External Dependencies
- **Elasticsearch**: Docker image `docker.elastic.co/elasticsearch/elasticsearch:8.x`
- **Node IMAP**: `node-imap` or `imap-simple` for persistent connections
- **AI APIs**: OpenAI GPT-4 or Anthropic Claude for categorization
- **Vector DB** (optional): Pinecone, Weaviate, or local ChromaDB for RAG
- **Slack SDK**: `@slack/webhook` for notifications

## Performance Considerations
- Connection pooling for IMAP (max 5 connections per account)
- Batch Elasticsearch indexing (bulk API for multiple emails)
- Async AI processing (don't block email fetch)
- Implement rate limiting on LLM API calls to avoid quota issues
- Use caching for vector DB queries in RAG pipeline

## Assignment Success Criteria
1. Real-time sync with persistent IMAP (no cron)
2. Searchable Elasticsearch storage with filtering
3. AI categorization accuracy
4. Slack/webhook integrations working
5. Clean, modular, documented code
6. Comprehensive README with setup steps
7. Demo video under 5 minutes

Focus on feature completion first, then optimize. The leaderboard ranks by number of features implemented!
