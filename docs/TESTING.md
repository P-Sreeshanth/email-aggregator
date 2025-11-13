# Testing Guide

## Manual Testing

### 1. Setup Verification

```bash
# Check Docker services
docker ps

# Should show:
# - reachinbox-elasticsearch
# - reachinbox-chromadb

# Verify Elasticsearch
curl http://localhost:9200/_cluster/health
# Should return: {"status":"green"} or {"status":"yellow"}

# Verify ChromaDB
curl http://localhost:8000/api/v1/heartbeat
# Should return: {"status":"ok"}
```

### 2. Backend Health Check

```bash
# Start backend
npm run dev

# Check health endpoint
curl http://localhost:3000/api/health

# Expected response:
{
  "status": "healthy",
  "services": {
    "api": "healthy",
    "elasticsearch": "healthy"
  }
}
```

### 3. IMAP Connection Testing

**Terminal Output to Verify:**
```
[info]: Initializing IMAP service with 2 accounts
[info]: IMAP connected: account-1 (user1@gmail.com)
[info]: INBOX opened for account-1, starting IDLE mode
[info]: Successfully connected account: account-1
[info]: IMAP connected: account-2 (user2@gmail.com)
[info]: INBOX opened for account-2, starting IDLE mode
[info]: Successfully connected account: account-2
```

**Test Real-Time Sync:**
1. Send test email to configured account
2. Watch terminal logs
3. Should see: `[info]: New mail notification: 1 messages in account-1`

### 4. API Endpoint Testing

#### Test 1: List All Emails
```bash
curl http://localhost:3000/api/emails
```

Expected: JSON with array of emails

#### Test 2: Search Emails
```bash
curl "http://localhost:3000/api/emails?query=interview"
```

Expected: Emails matching "interview"

#### Test 3: Filter by Category
```bash
curl "http://localhost:3000/api/emails?category=Interested"
```

Expected: Only "Interested" emails

#### Test 4: Get Single Email
```bash
# First, get an email ID from list
EMAIL_ID="your-message-id"
curl "http://localhost:3000/api/emails/$EMAIL_ID"
```

Expected: Full email details

#### Test 5: AI Recategorization
```bash
curl -X POST "http://localhost:3000/api/emails/$EMAIL_ID/recategorize"
```

Expected:
```json
{
  "success": true,
  "data": {
    "category": "Interested"
  }
}
```

#### Test 6: RAG Reply Suggestion
```bash
curl -X POST "http://localhost:3000/api/emails/$EMAIL_ID/suggest-reply"
```

Expected:
```json
{
  "success": true,
  "data": {
    "emailId": "...",
    "suggestedReply": "Thank you for...",
    "confidence": 0.85,
    "context": [...]
  }
}
```

#### Test 7: Update Category
```bash
curl -X PUT "http://localhost:3000/api/emails/$EMAIL_ID/category" \
  -H "Content-Type: application/json" \
  -d '{"category":"Interested"}'
```

Expected: Success message

#### Test 8: Statistics
```bash
curl http://localhost:3000/api/stats
```

Expected:
```json
{
  "success": true,
  "data": {
    "total": 42,
    "byCategory": {
      "Interested": 5,
      "Meeting Booked": 3,
      "Not Interested": 2,
      "Spam": 10,
      "Out of Office": 1,
      "Uncategorized": 21
    }
  }
}
```

#### Test 9: List Accounts
```bash
curl http://localhost:3000/api/accounts
```

Expected: List of configured accounts

### 5. Integration Testing

#### Slack Integration
1. Configure `SLACK_WEBHOOK_URL` in .env
2. Categorize an email as "Interested"
3. Check Slack channel for notification
4. Verify notification contains:
   - Subject
   - Sender
   - Preview
   - Timestamp

#### Webhook Integration
1. Go to https://webhook.site and copy unique URL
2. Set as `WEBHOOK_URL` in .env
3. Restart backend
4. Categorize email as "Interested"
5. Check webhook.site for POST request
6. Verify payload structure

### 6. Frontend Testing

Open `frontend/index.html` in browser:

**Test Checklist:**
- [ ] Page loads without errors
- [ ] Statistics cards display correctly
- [ ] Email list populates
- [ ] Search bar works
- [ ] Account filter works
- [ ] Category filter works
- [ ] Clicking email opens modal
- [ ] Email details display correctly
- [ ] "Get AI Reply" button works
- [ ] "Recategorize" button works
- [ ] Modal closes properly

**Browser Console:**
- No JavaScript errors
- API calls return 200 status

### 7. Elasticsearch Verification

```bash
# Check index exists
curl http://localhost:9200/_cat/indices

# Should show 'emails' index

# Query all emails
curl "http://localhost:9200/emails/_search?pretty"

# Count emails
curl "http://localhost:9200/emails/_count?pretty"

# Search by term
curl -X POST "http://localhost:9200/emails/_search?pretty" \
  -H 'Content-Type: application/json' \
  -d '{
    "query": {
      "match": {
        "subject": "interview"
      }
    }
  }'
```

### 8. ChromaDB Verification

```bash
# List collections
curl http://localhost:8000/api/v1/collections

# Should show 'email_templates' collection

# Get collection details
curl "http://localhost:8000/api/v1/collections/email_templates"
```

## Automated Testing (Optional)

### Unit Tests Structure

```typescript
// Example: tests/services/categorizer.test.ts
import { aiCategorizer } from '../../src/services/ai/categorizer';
import { EmailCategory } from '../../src/types';

describe('AI Categorizer', () => {
  it('should categorize interested email correctly', async () => {
    const email = {
      subject: 'Love to work with you',
      body: 'I am very interested in your proposal...',
      // ... other fields
    };
    
    const category = await aiCategorizer.categorizeEmail(email);
    expect(category).toBe(EmailCategory.INTERESTED);
  });
});
```

### Integration Tests

```typescript
// Example: tests/integration/api.test.ts
import request from 'supertest';
import app from '../../src/index';

describe('Email API', () => {
  it('should return list of emails', async () => {
    const response = await request(app)
      .get('/api/emails')
      .expect(200);
      
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });
});
```

## Performance Testing

### Load Test with Apache Bench

```bash
# Install Apache Bench
sudo apt install apache2-utils

# Test search endpoint
ab -n 1000 -c 10 http://localhost:3000/api/emails

# Expected: 
# - Requests per second: 100+
# - Mean response time: < 100ms
```

### Email Processing Benchmark

```bash
# Monitor processing time
tail -f logs/combined.log | grep "Processed"

# Should see:
# Processed 10 emails in ~5-10 seconds (AI categorization)
```

## Error Testing

### Test 1: Invalid API Request
```bash
curl "http://localhost:3000/api/emails/invalid-id"
# Should return 404
```

### Test 2: Invalid Category Update
```bash
curl -X PUT "http://localhost:3000/api/emails/some-id/category" \
  -H "Content-Type: application/json" \
  -d '{"category":"InvalidCategory"}'
# Should return 400
```

### Test 3: Elasticsearch Down
```bash
# Stop Elasticsearch
docker stop reachinbox-elasticsearch

# Try API call
curl http://localhost:3000/api/emails
# Should return 503 or error message

# Check health
curl http://localhost:3000/api/health
# Should show elasticsearch: unhealthy

# Restart
docker start reachinbox-elasticsearch
```

### Test 4: IMAP Connection Failure
- Use invalid credentials in .env
- Watch logs for reconnection attempts
- Should attempt 3 times, then stop

## Test Data Preparation

### Sample Test Emails

Create test emails to cover all categories:

**Interested:**
```
Subject: Love your product!
Body: I'm very interested in learning more about your services. Can we schedule a call?
```

**Meeting Booked:**
```
Subject: Meeting Confirmation
Body: This confirms our meeting scheduled for tomorrow at 2 PM.
```

**Not Interested:**
```
Subject: Re: Partnership Proposal
Body: Thank you for reaching out, but we are not interested at this time.
```

**Spam:**
```
Subject: Buy now! 50% OFF!!!
Body: Limited time offer! Click here to claim your discount now!!!
```

**Out of Office:**
```
Subject: Automatic reply: Out of Office
Body: I am currently out of the office and will return on Monday.
```

### Bulk Test Data

```bash
# Use mailgen or similar tool to generate test emails
# Or send multiple test emails via Gmail
```

## Acceptance Criteria

### Feature 1: Real-Time IMAP Sync ✅
- [ ] Connects to at least 2 IMAP accounts
- [ ] Uses IDLE mode (no polling)
- [ ] Syncs last 30+ days on startup
- [ ] New emails appear instantly (< 5 seconds)
- [ ] Auto-reconnects on connection drop

### Feature 2: Elasticsearch Storage ✅
- [ ] All emails indexed successfully
- [ ] Full-text search works
- [ ] Filter by account works
- [ ] Filter by folder works
- [ ] Filter by category works
- [ ] Pagination works

### Feature 3: AI Categorization ✅
- [ ] Emails categorized into 5 categories
- [ ] Accuracy > 80%
- [ ] Batch processing works
- [ ] Recategorization on demand

### Feature 4: Integrations ✅
- [ ] Slack notification on "Interested"
- [ ] Webhook trigger on "Interested"
- [ ] Notifications contain email details
- [ ] Error handling graceful

### Feature 5: Frontend ✅
- [ ] Email list displays
- [ ] Search works
- [ ] Filters work
- [ ] Email modal opens
- [ ] Statistics update
- [ ] No console errors

### Feature 6: RAG Reply Suggestions ✅
- [ ] ChromaDB initialized
- [ ] Templates stored
- [ ] Context retrieval works
- [ ] Reply generation works
- [ ] Replies are contextual

## Bug Report Template

When reporting issues:

```markdown
**Environment:**
- OS: Ubuntu 20.04
- Node: v18.17.0
- Docker: 24.0.6

**Steps to Reproduce:**
1. Start backend
2. Send test email
3. Check logs

**Expected Behavior:**
Email should be processed and indexed

**Actual Behavior:**
Error: Connection timeout

**Logs:**
[error]: IMAP connection failed...

**Screenshots:**
(if applicable)
```

## Common Issues & Solutions

### Issue: Elasticsearch not starting
**Solution:** 
```bash
# Increase vm.max_map_count
sudo sysctl -w vm.max_map_count=262144
```

### Issue: IMAP authentication fails
**Solution:** 
- Use app password, not regular password
- Enable IMAP in Gmail settings
- Check credentials in .env

### Issue: AI categorization slow
**Solution:** 
- Reduce batch size
- Use gpt-3.5-turbo instead of gpt-4
- Implement caching

### Issue: Frontend can't connect to API
**Solution:** 
- Check CORS settings
- Verify API is running
- Check browser console for errors

## Pre-Deployment Checklist

Before submitting:
- [ ] All 6 features working
- [ ] No errors in logs
- [ ] README complete
- [ ] Postman collection tested
- [ ] Demo video recorded
- [ ] .env.example updated
- [ ] Sensitive data removed
- [ ] Code formatted
- [ ] Comments added
- [ ] Architecture documented

## Final Integration Test

Run this complete test flow:

1. **Setup:** `./setup.sh`
2. **Start:** `npm run dev`
3. **Sync:** Wait for initial sync to complete
4. **Test:** Send new email to account
5. **Verify:** Check logs for processing
6. **Search:** Use Postman to search emails
7. **Categorize:** Verify AI category
8. **Integrate:** Check Slack notification
9. **RAG:** Get AI reply suggestion
10. **Frontend:** Open UI and test all features

If all steps pass ✅ - **Ready for submission!**
