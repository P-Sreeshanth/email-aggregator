# Architecture Overview

## System Design

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (HTML/JS)                        │
│                   Email List, Search, Filters                    │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP REST API
┌────────────────────────────▼────────────────────────────────────┐
│                      Express.js Backend                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Email      │  │   Account    │  │   Health     │         │
│  │   Routes     │  │   Routes     │  │   Routes     │         │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘         │
│         │                  │                  │                  │
│  ┌──────▼──────────────────▼──────────────────▼───────────┐    │
│  │              Service Layer (Business Logic)             │    │
│  └─────────────────────────┬───────────────────────────────┘    │
└────────────────────────────┼────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼───────┐   ┌────────▼────────┐   ┌──────▼──────┐
│  IMAP Service │   │ Elasticsearch   │   │ AI Services │
│  (IDLE Mode)  │   │   (Search)      │   │ (OpenAI)    │
└───────┬───────┘   └─────────────────┘   └──────┬──────┘
        │                                          │
        │ Real-time                        ┌───────▼──────┐
        │ Push                             │  ChromaDB    │
        │                                  │  (RAG/Vector)│
┌───────▼───────┐                          └──────────────┘
│ Multiple IMAP │
│   Accounts    │                     ┌──────────────────┐
│ (Gmail, etc)  │                     │   Integrations   │
└───────────────┘                     │  • Slack         │
                                      │  • Webhooks      │
                                      └──────────────────┘
```

## Component Details

### 1. IMAP Service (`src/services/imap/`)

**Purpose:** Real-time email synchronization using persistent IMAP connections

**Key Features:**
- IDLE mode for push notifications (no polling)
- Connection pooling and automatic reconnection
- Multi-account support
- Historical email sync (30+ days)

**Flow:**
```
IMAP Server → IDLE notification → Fetch new emails → Parse → Emit event
```

**Error Handling:**
- Exponential backoff for reconnection
- Max 3 reconnection attempts
- Graceful degradation on failure

### 2. Elasticsearch Service (`src/services/elasticsearch/`)

**Purpose:** Fast, searchable storage for emails

**Index Schema:**
```json
{
  "messageId": "keyword",
  "from": "text",
  "to": "text",
  "subject": "text",
  "body": "text",
  "folder": "keyword",
  "accountId": "keyword",
  "receivedDate": "date",
  "aiCategory": "keyword"
}
```

**Query Capabilities:**
- Full-text search (subject, body, sender)
- Multi-field filtering
- Pagination
- Sorting by date

### 3. AI Categorization (`src/services/ai/categorizer.ts`)

**Purpose:** Classify emails using OpenAI GPT-4

**Categories:**
1. Interested - Shows interest in product/service
2. Meeting Booked - Confirms or schedules meeting
3. Not Interested - Declines explicitly
4. Spam - Promotional/irrelevant
5. Out of Office - Automated OOO replies

**Implementation:**
- Prompt engineering with clear instructions
- Temperature: 0.3 for consistent results
- Batch processing (5 emails at a time)
- Fallback to "Uncategorized" on errors

### 4. RAG Service (`src/services/ai/rag.ts`)

**Purpose:** Generate contextual email replies using Retrieval-Augmented Generation

**Architecture:**
```
Email Context → Vector Search (ChromaDB) → Retrieve Templates
                                          ↓
                        LLM (GPT-4) + Context → Personalized Reply
```

**Template Storage:**
- Embedded in ChromaDB vector database
- Semantic search for relevant context
- Pre-seeded with professional templates

**Example Flow:**
1. User receives: "Your resume is shortlisted. When can you interview?"
2. System queries vector DB with email context
3. Retrieves "interview scheduling" templates
4. GPT-4 generates: "Thank you! I'm available. Book here: cal.com/link"

### 5. Integration Services

#### Slack (`src/services/integrations/slack.ts`)
- Sends rich notifications for "Interested" emails
- Includes sender, subject, preview
- Error handling with graceful degradation

#### Webhooks (`src/services/integrations/webhook.ts`)
- Generic HTTP POST to webhook URL
- Payload includes full email metadata
- Compatible with webhook.site, Zapier, etc.

## Data Flow

### Initial Sync Flow
```
1. App Start
   ↓
2. Connect to IMAP (all accounts)
   ↓
3. Fetch last 30 days of emails
   ↓
4. Batch AI categorization (5 at a time)
   ↓
5. Bulk index to Elasticsearch
   ↓
6. Trigger integrations for "Interested"
   ↓
7. Enter IDLE mode (real-time)
```

### Real-Time Email Flow
```
1. IMAP IDLE notification
   ↓
2. Fetch new email(s)
   ↓
3. Parse with mailparser
   ↓
4. AI categorization (async)
   ↓
5. Index in Elasticsearch
   ↓
6. IF category == "Interested":
   - Send Slack notification
   - Trigger webhook
```

### Search Flow
```
1. User enters search query
   ↓
2. API receives request with filters
   ↓
3. Build Elasticsearch query
   ↓
4. Execute search
   ↓
5. Return paginated results
```

### RAG Reply Flow
```
1. User requests reply suggestion
   ↓
2. Extract email context (from, subject, body)
   ↓
3. Query ChromaDB for similar templates
   ↓
4. Retrieve top 3 relevant templates
   ↓
5. Send to GPT-4 with context
   ↓
6. Generate personalized reply
   ↓
7. Return to user
```

## Scalability Considerations

### Current (Single Instance)
- Handles 2-5 IMAP accounts
- ~1000 emails/hour processing
- Single Elasticsearch node
- In-memory email queue

### Production Scale
```
┌──────────────┐
│ Load Balancer│
└──────┬───────┘
       │
   ┌───▼────┬────────┐
   │ Node 1 │ Node 2 │ (Multiple backend instances)
   └───┬────┴───┬────┘
       │        │
   ┌───▼────────▼───┐
   │ Redis Queue    │ (Email processing queue)
   └───┬────────┬───┘
       │        │
   ┌───▼────┐ ┌▼──────────┐
   │   ES   │ │ ChromaDB  │ (Clustered)
   │Cluster │ │ Cluster   │
   └────────┘ └───────────┘
```

**Improvements:**
- Redis for email queue (persistence)
- Multiple worker processes
- Elasticsearch cluster (3+ nodes)
- Distributed vector DB
- Rate limiting per IP
- Caching layer (Redis)

## Performance Optimizations

### Implemented
- ✅ Bulk Elasticsearch indexing
- ✅ Batch AI categorization
- ✅ Connection keep-alive
- ✅ Async email processing
- ✅ Pagination for search results

### Future
- [ ] Redis caching for frequent queries
- [ ] WebSocket for real-time UI updates
- [ ] Background job queue (Bull)
- [ ] Database connection pooling
- [ ] CDN for frontend assets

## Security

### Current
- Environment variables for secrets
- App passwords for IMAP
- HTTPS ready (needs reverse proxy)
- Input validation on API

### Production Recommendations
- Add JWT authentication
- Rate limiting (express-rate-limit)
- CORS whitelist
- SQL injection prevention (using ES, not SQL)
- XSS protection
- Helmet.js for security headers
- API key rotation
- Encrypted storage for credentials

## Monitoring & Observability

### Implemented
- Winston logging (file + console)
- Health check endpoint
- Error tracking in logs

### Production Needs
- APM (New Relic, Datadog)
- Metrics (Prometheus + Grafana)
- Distributed tracing
- Alert system (PagerDuty)
- Log aggregation (ELK stack)

## Technology Choices

### Why IMAP IDLE?
- ✅ Real-time (no polling delay)
- ✅ Server-side push
- ✅ Lower resource usage
- ❌ Requires persistent connection

### Why Elasticsearch?
- ✅ Fast full-text search
- ✅ Flexible querying
- ✅ Scalable
- ✅ Analytics capabilities
- ❌ Resource intensive

### Why ChromaDB?
- ✅ Easy vector storage
- ✅ Built-in embeddings
- ✅ Python/JS client
- ✅ Local + cloud ready
- ❌ Relatively new

### Why OpenAI GPT-4?
- ✅ High accuracy
- ✅ Easy API
- ✅ Good for categorization + generation
- ❌ Cost per request
- ❌ API dependency

## Alternative Approaches

### Email Sync
- **Current:** IMAP IDLE
- **Alternative:** Webhook-based (Gmail API, Outlook Graph)
- **Trade-off:** More setup, but more reliable

### Search
- **Current:** Elasticsearch
- **Alternative:** PostgreSQL full-text search
- **Trade-off:** Simpler, but slower at scale

### AI
- **Current:** OpenAI GPT-4
- **Alternative:** Local LLM (Llama 3, Mistral)
- **Trade-off:** No API cost, but needs GPU

### Vector DB
- **Current:** ChromaDB
- **Alternative:** Pinecone, Weaviate, Qdrant
- **Trade-off:** Managed vs self-hosted
