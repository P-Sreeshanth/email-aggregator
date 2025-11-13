# Quick Reference - ReachInbox Email Onebox

## 🚀 Quick Start Commands

```bash
# Initial setup
./setup.sh

# Start development
npm run dev

# Build for production
npm run build

# Start production
npm start

# Docker services
docker-compose up -d        # Start
docker-compose down         # Stop
docker-compose logs -f      # View logs
docker-compose restart      # Restart
```

## 📡 API Endpoints Quick Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/stats` | Email statistics |
| GET | `/api/accounts` | List IMAP accounts |
| GET | `/api/emails` | List/search emails |
| GET | `/api/emails/:id` | Get single email |
| PUT | `/api/emails/:id/category` | Update category |
| POST | `/api/emails/:id/recategorize` | AI recategorize |
| POST | `/api/emails/:id/suggest-reply` | AI reply (RAG) |

## 🔍 Search Query Parameters

```bash
# All parameters optional
?query=text          # Search subject/body/sender
?account=account-1   # Filter by account
?folder=INBOX        # Filter by folder
?category=Interested # Filter by AI category
?from=0              # Pagination offset
?size=20             # Results per page
```

## 🏷️ Email Categories

1. **Interested** - Shows interest in product/service
2. **Meeting Booked** - Confirms/schedules meeting
3. **Not Interested** - Explicit decline
4. **Spam** - Promotional/irrelevant
5. **Out of Office** - Automated OOO reply

## 🔧 Environment Variables

### Required
```bash
# IMAP (minimum 2 accounts)
IMAP_ACCOUNT_1_USER=user@gmail.com
IMAP_ACCOUNT_1_PASSWORD=app-password
IMAP_ACCOUNT_1_HOST=imap.gmail.com
IMAP_ACCOUNT_1_PORT=993
IMAP_ACCOUNT_1_TLS=true

# AI
OPENAI_API_KEY=sk-your-key
```

### Optional
```bash
# Integrations
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
WEBHOOK_URL=https://webhook.site/...

# Configuration
PORT=3000
SYNC_LAST_DAYS=30
LOG_LEVEL=info
```

## 🐳 Docker Services

| Service | Port | URL |
|---------|------|-----|
| Elasticsearch | 9200 | http://localhost:9200 |
| ChromaDB | 8000 | http://localhost:8000 |
| API | 3000 | http://localhost:3000 |

## 📝 Common cURL Commands

### Search Emails
```bash
curl "http://localhost:3000/api/emails?query=interview"
```

### Get Statistics
```bash
curl http://localhost:3000/api/stats
```

### Recategorize Email
```bash
curl -X POST "http://localhost:3000/api/emails/MESSAGE_ID/recategorize"
```

### Get AI Reply
```bash
curl -X POST "http://localhost:3000/api/emails/MESSAGE_ID/suggest-reply"
```

### Update Category
```bash
curl -X PUT "http://localhost:3000/api/emails/MESSAGE_ID/category" \
  -H "Content-Type: application/json" \
  -d '{"category":"Interested"}'
```

## 🔍 Elasticsearch Commands

### Check Health
```bash
curl http://localhost:9200/_cluster/health
```

### List Indices
```bash
curl http://localhost:9200/_cat/indices
```

### Count Emails
```bash
curl http://localhost:9200/emails/_count?pretty
```

### Search Emails
```bash
curl "http://localhost:9200/emails/_search?pretty" \
  -H 'Content-Type: application/json' \
  -d '{"query":{"match":{"subject":"interview"}}}'
```

## 🐛 Troubleshooting

### Elasticsearch not starting
```bash
sudo sysctl -w vm.max_map_count=262144
docker-compose restart elasticsearch
```

### IMAP connection failed
- Use app password (not regular password)
- Enable IMAP in Gmail settings
- Check firewall/network

### Port already in use
```bash
# Find process using port
lsof -i :3000
# Kill it
kill -9 PID
```

### Clear and restart
```bash
docker-compose down -v  # Remove volumes
docker-compose up -d
npm run dev
```

## 📊 Log Locations

| Type | Location |
|------|----------|
| Application | `logs/combined.log` |
| Errors | `logs/error.log` |
| Console | Terminal output |
| Docker | `docker logs container-name` |

## 🎯 Testing Checklist

- [ ] Docker services running
- [ ] API health check passes
- [ ] IMAP connections established
- [ ] Emails synced (check logs)
- [ ] Search works (Postman)
- [ ] AI categorization works
- [ ] Integrations trigger
- [ ] Frontend loads
- [ ] RAG suggests replies

## 📦 Project Structure

```
Reachin/
├── src/
│   ├── config/           # Configuration
│   ├── services/         # Core services
│   │   ├── imap/         # Email sync
│   │   ├── elasticsearch/# Search
│   │   ├── ai/           # Categorization & RAG
│   │   └── integrations/ # Slack & Webhooks
│   ├── routes/           # API routes
│   ├── types/            # TypeScript types
│   └── utils/            # Utilities
├── frontend/             # UI
├── docs/                 # Documentation
├── postman/              # API collection
├── logs/                 # Log files
├── .env                  # Environment (create from .env.example)
├── docker-compose.yml    # Docker services
└── package.json          # Dependencies
```

## 🔗 Useful Links

- [README](../README.md) - Full documentation
- [Architecture](./ARCHITECTURE.md) - System design
- [Setup Guide](./SETUP_GUIDE.md) - Detailed setup
- [Testing](./TESTING.md) - Testing guide
- [Deployment](./DEPLOYMENT.md) - Production deployment
- [Demo Script](./DEMO_SCRIPT.md) - Video recording guide

## 🎓 Feature Checklist

- [x] Real-time IMAP sync (IDLE mode)
- [x] Elasticsearch storage & search
- [x] AI categorization (5 categories)
- [x] Slack notifications
- [x] Webhook integrations
- [x] Frontend interface
- [x] RAG reply suggestions (BONUS)

## 💡 Tips

1. **Use app passwords** for Gmail IMAP
2. **Monitor logs** for debugging
3. **Test with Postman** before frontend
4. **Start Docker first** before backend
5. **Blur credentials** in demo video
6. **Keep demo under 5 minutes**
7. **Show all 6 features** in demo

## 🆘 Support

Check these in order:
1. README.md
2. logs/error.log
3. docker logs container-name
4. GitHub Issues (if repository is public)

## 🎯 Assignment Submission

1. Create private GitHub repo
2. Grant access to: Mitrajit, sarvagya-chaudhary
3. Update README with setup instructions
4. Record demo video (< 5 min)
5. Fill submission form: https://forms.gle/DqF27M4Sw1dJsf4j6

---

**Built with:** TypeScript, Node.js, Express, Elasticsearch, OpenAI, ChromaDB, IMAP

**Features:** 6/6 (including bonus RAG feature!)
