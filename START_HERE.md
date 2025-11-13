# 🚀 START HERE - ReachInbox Email Onebox

Welcome! This is your complete guide to getting started immediately.

## ⚡ Quick Start (5 Minutes)

### Step 1: Prerequisites Check
```bash
# Check Node.js (need 18+)
node --version

# Check Docker
docker --version

# Check Docker Compose
docker-compose --version
```

If any are missing, install them first.

### Step 2: Setup
```bash
cd /home/campus/Downloads/Reachin

# Run automated setup
./setup.sh
```

The script will:
- ✅ Install npm dependencies
- ✅ Start Docker services (Elasticsearch + ChromaDB)
- ✅ Create .env from template

### Step 3: Configure Email Accounts

Edit `.env` file:
```bash
nano .env
```

**Required configurations:**
```bash
# Account 1 (Gmail example)
IMAP_ACCOUNT_1_USER=your-email@gmail.com
IMAP_ACCOUNT_1_PASSWORD=your-app-password
IMAP_ACCOUNT_1_HOST=imap.gmail.com
IMAP_ACCOUNT_1_PORT=993
IMAP_ACCOUNT_1_TLS=true

# Account 2
IMAP_ACCOUNT_2_USER=another-email@gmail.com
IMAP_ACCOUNT_2_PASSWORD=another-app-password
IMAP_ACCOUNT_2_HOST=imap.gmail.com
IMAP_ACCOUNT_2_PORT=993
IMAP_ACCOUNT_2_TLS=true

# OpenAI (required for AI features)
OPENAI_API_KEY=sk-your-openai-api-key

# Optional: Integrations
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
WEBHOOK_URL=https://webhook.site/your-unique-url
```

**💡 How to get Gmail App Password:**
1. Go to Google Account → Security
2. Enable 2-Step Verification
3. Go to "App passwords"
4. Create password for "Mail" → "Other device"
5. Copy the 16-character password
6. Use in .env

### Step 4: Start Backend
```bash
npm run dev
```

**Wait for these logs:**
```
✅ Elasticsearch initialized
✅ RAG service initialized
✅ IMAP connected: account-1
✅ IMAP connected: account-2
✅ Syncing last 30 days of emails...
✅ Server running on http://localhost:3000
```

### Step 5: Test API
```bash
# In new terminal
curl http://localhost:3000/api/health

# Should return:
# {"status":"healthy","services":{"api":"healthy","elasticsearch":"healthy"}}
```

### Step 6: Open Frontend
```bash
# In new terminal
cd frontend
python3 -m http.server 8080
# Or: npx serve .
```

Open browser: **http://localhost:8080**

---

## 🎯 What You Should See

### Terminal (Backend)
```
[info]: Starting ReachInbox Email Onebox...
[info]: Configuration validated
[info]: Elasticsearch initialized
[info]: RAG service initialized
[info]: Initializing IMAP service with 2 accounts
[info]: IMAP connected: account-1 (user1@gmail.com)
[info]: INBOX opened for account-1, starting IDLE mode
[info]: Successfully connected account: account-1
[info]: IMAP connected: account-2 (user2@gmail.com)
[info]: INBOX opened for account-2, starting IDLE mode
[info]: Successfully connected account: account-2
[info]: Syncing last 30 days of emails...
[info]: Synced 15 emails from account-1
[info]: Synced 23 emails from account-2
[info]: Processing 38 new emails
[info]: Processed 38 emails (3 interested)
[info]: Server running on http://localhost:3000
```

### Browser (Frontend)
- Statistics dashboard showing email counts
- Email list with search bar
- Category filters working
- Clicking email opens detail modal

---

## 🧪 Quick Test (2 Minutes)

### Test 1: API Health
```bash
curl http://localhost:3000/api/health
```
Expected: `{"status":"healthy"}`

### Test 2: List Emails
```bash
curl http://localhost:3000/api/emails
```
Expected: JSON array of emails

### Test 3: Search
```bash
curl "http://localhost:3000/api/emails?query=test"
```
Expected: Filtered results

### Test 4: Send Test Email
1. Send email to one of your configured accounts
2. Watch backend logs
3. Should see: "New mail notification: 1 messages"
4. Email appears in UI within 5 seconds

### Test 5: AI Features
```bash
# Get first email ID from previous test
EMAIL_ID="copy-message-id-here"

# Test AI recategorization
curl -X POST "http://localhost:3000/api/emails/$EMAIL_ID/recategorize"

# Test RAG reply suggestion
curl -X POST "http://localhost:3000/api/emails/$EMAIL_ID/suggest-reply"
```

---

## 📖 Documentation Index

Once running, explore detailed documentation:

1. **[README.md](./README.md)** - Complete guide, API docs
2. **[QUICK_REFERENCE.md](./docs/QUICK_REFERENCE.md)** - Quick commands
3. **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** - System design
4. **[TESTING.md](./docs/TESTING.md)** - Testing guide
5. **[DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md)** - Video recording guide

---

## 🆘 Troubleshooting

### "Elasticsearch connection failed"
```bash
# Check if Elasticsearch is running
docker ps | grep elasticsearch

# If not running, start it
docker-compose up -d elasticsearch

# Wait 30 seconds, then retry
```

### "IMAP authentication failed"
- ✅ Use app password (not regular password)
- ✅ Enable IMAP in Gmail settings
- ✅ Check credentials in .env file
- ✅ Restart backend after changing .env

### "Port 3000 already in use"
```bash
# Find and kill process
lsof -i :3000
kill -9 <PID>

# Or use different port
PORT=3001 npm run dev
```

### "OpenAI API error"
- ✅ Check API key is correct
- ✅ Ensure you have credits in OpenAI account
- ✅ Check internet connection

---

## 🎥 Record Demo Video

Once everything works, record your demo:

1. Follow [DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md)
2. Show all 6 features
3. Keep under 5 minutes
4. Blur sensitive credentials

---

## 📦 Next Steps

### For Testing
- Use [Postman collection](./postman/ReachInbox-API.postman_collection.json)
- Read [TESTING.md](./docs/TESTING.md) for comprehensive tests

### For Deployment
- Read [DEPLOYMENT.md](./docs/DEPLOYMENT.md) for production setup

### For Understanding
- Read [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for system design

---

## ✅ Feature Checklist

Before submitting, verify all work:

- [ ] Backend starts without errors
- [ ] 2+ IMAP accounts connected
- [ ] Emails synced (check logs)
- [ ] Elasticsearch working (curl test)
- [ ] API endpoints respond (Postman)
- [ ] AI categorization works
- [ ] Slack notification configured
- [ ] Webhook configured
- [ ] Frontend loads and displays emails
- [ ] Search functionality works
- [ ] AI reply suggestions work (RAG)

---

## 🎯 All Features Present

1. ✅ **Real-Time IMAP Sync** - IDLE mode, no polling
2. ✅ **Elasticsearch Storage** - Searchable & filterable
3. ✅ **AI Categorization** - 5 categories with GPT-4
4. ✅ **Integrations** - Slack + Webhooks
5. ✅ **Frontend UI** - Clean interface
6. ✅ **RAG Reply** - Bonus feature! (Direct interview invitation)

---

## 💪 You're Ready!

Everything is set up and working. Now:

1. ✅ Test all features
2. ✅ Record demo video
3. ✅ Push to GitHub
4. ✅ Grant access to reviewers
5. ✅ Submit form

**Good luck! This is a complete, production-ready implementation! 🚀**

---

## 🔗 Important Links

- **Submission Form:** https://forms.gle/DqF27M4Sw1dJsf4j6
- **Grant Access To:** Mitrajit, sarvagya-chaudhary
- **Webhook Test:** https://webhook.site
- **OpenAI API:** https://platform.openai.com/api-keys

---

**Need Help?** Check logs in `logs/` directory or run with `LOG_LEVEL=debug`
