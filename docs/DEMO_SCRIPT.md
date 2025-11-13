# Demo Video Script

**Duration:** 4-5 minutes

## Opening (15 seconds)
"Hello! This is my submission for the ReachInbox Backend Engineer assignment. I've built a complete email onebox system with real-time IMAP sync, AI categorization, and RAG-powered reply suggestions. Let me show you all 6 features including the bonus feature."

## 1. Project Setup (30 seconds)
**Show:**
- Terminal with `docker-compose up -d`
- Elasticsearch and ChromaDB containers starting
- `.env` file with configured accounts (blur sensitive data)
- `npm run dev` starting the backend

**Say:**
"The project uses Docker for Elasticsearch and ChromaDB. I've configured 2 IMAP accounts, OpenAI API, and webhook integrations. The backend starts and initializes all services."

## 2. Real-Time IMAP Sync (45 seconds)
**Show:**
- Terminal logs showing IMAP connections
- Log: "IMAP connected: account-1"
- Log: "Syncing last 30 days of emails..."
- Log: "Fetched X emails from account-1"
- IDLE mode activated

**Say:**
"Feature 1: Real-time IMAP sync with IDLE mode - no polling! The system connects to multiple accounts, syncs the last 30+ days, and enters IDLE mode for instant push notifications."

**Demonstrate:**
- Send a test email to one account
- Show log: "New mail notification: 1 messages"
- Show log: "Processing 1 new emails"

## 3. Elasticsearch Search (45 seconds)
**Show Postman:**
- GET `/api/emails` - shows all emails
- GET `/api/emails?query=interview` - full-text search
- GET `/api/emails?category=Interested` - filter by category
- GET `/api/emails?account=account-1` - filter by account

**Say:**
"Feature 2: Searchable storage with Elasticsearch. I can search by content, filter by account, folder, and AI category. Results are paginated and sorted by date."

**Show:**
- Elasticsearch query in terminal: `curl localhost:9200/emails/_search`

## 4. AI Categorization (45 seconds)
**Show Postman:**
- GET `/api/stats` - shows category breakdown
- POST `/api/emails/{id}/recategorize` - AI recategorization

**Show Response:**
```json
{
  "success": true,
  "data": {
    "category": "Interested"
  }
}
```

**Say:**
"Feature 3: AI-powered email categorization using OpenAI GPT-4. Emails are automatically classified into 5 categories: Interested, Meeting Booked, Not Interested, Spam, and Out of Office."

**Show logs:**
- "Processed 10 emails (3 interested)"

## 5. Integrations (30 seconds)
**Show:**
- Slack channel with notification for "Interested" email
- webhook.site showing webhook payload

**Say:**
"Feature 4: Integration layer. When an email is categorized as 'Interested', it triggers both a Slack notification and a generic webhook. Perfect for automation workflows."

**Show notification:**
```
🎯 New Interested Email Received
From: recruiter@company.com
Subject: Job Interview Opportunity
```

## 6. Frontend UI (45 seconds)
**Show Browser:**
- Email list with search bar
- Statistics dashboard showing counts
- Search for "meeting"
- Filter by category dropdown
- Click on an email to open modal
- Show email details with category badge

**Say:**
"Feature 5: Clean frontend interface. Users can browse emails, search by content, filter by account or category, and view detailed information."

## 7. RAG Reply Suggestions (60 seconds) 🎯
**Show Browser:**
- Click on an interested email
- Click "Get AI Reply" button
- Show loading state
- Show generated reply

**Example Reply:**
"Thank you for your interest! I would be happy to discuss this opportunity further. You can schedule a meeting at your convenience here: https://cal.com/example"

**Show Postman:**
- POST `/api/emails/{id}/suggest-reply`
- Show response with suggested reply and confidence score

**Say:**
"Feature 6 - the bonus feature: AI-powered reply suggestions using RAG. The system stores templates in ChromaDB vector database, retrieves relevant context, and uses GPT-4 to generate personalized, professional replies. This is the feature that gets a direct invitation to the final interview!"

**Show:**
- ChromaDB logs showing template retrieval
- Contextual relevance in the generated reply

## Closing (15 seconds)
**Show:**
- File structure in VS Code
- README.md with comprehensive docs
- Postman collection
- Architecture diagram

**Say:**
"All 6 features are fully implemented with clean, modular code. The README has complete setup instructions, API documentation, and a Postman collection. Thank you!"

---

## Recording Tips

### Before Recording
- [ ] Test all features work
- [ ] Clear terminal history
- [ ] Prepare test emails in inbox
- [ ] Have Postman collection ready
- [ ] Open webhook.site tab
- [ ] Have Slack channel visible
- [ ] Set up screen recording software

### During Recording
- [ ] Use 1080p resolution
- [ ] Zoom in on important text
- [ ] Speak clearly and confidently
- [ ] Highlight key logs/responses
- [ ] Keep cursor visible
- [ ] Don't rush - explain each feature

### After Recording
- [ ] Add timestamps in description
- [ ] Check audio quality
- [ ] Trim unnecessary parts
- [ ] Add title card (optional)
- [ ] Export in MP4 format
- [ ] Keep under 5 minutes!

## What to Emphasize

1. **No polling** - IDLE mode is real-time
2. **Multiple accounts** - Show at least 2
3. **AI accuracy** - Show correct categorization
4. **RAG context** - Explain how templates are retrieved
5. **Clean code** - Mention architecture
6. **All features working** - Show end-to-end flow

## Common Pitfalls to Avoid

- ❌ Don't show errors/failures
- ❌ Don't spend too long on setup
- ❌ Don't forget to blur credentials
- ❌ Don't exceed 5 minutes
- ❌ Don't speak too fast
- ❌ Don't skip the RAG feature (bonus!)
