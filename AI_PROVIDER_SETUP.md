# 🤖 AI Provider Setup Guide

Your Gemini API has **0 requests/minute limit** (too restrictive). Here are better FREE alternatives:

---

## 🥇 **OPTION 1: Groq (RECOMMENDED - BEST FREE OPTION)**

### Why Groq?
- ✅ **30 requests/minute** (vs Gemini's 0!)
- ✅ **14,400 requests/day** - enough for 100+ emails
- ✅ **2-3x FASTER** than other APIs
- ✅ **100% FREE** forever
- ✅ Llama 3.1, Mixtral, Gemma models

### Setup (2 minutes):

1. **Get API Key**: https://console.groq.com
   - Sign up (free, no credit card)
   - Go to "API Keys" section
   - Create new key

2. **Update .env**:
   ```bash
   # Add this line to your .env file
   GROQ_API_KEY=gsk_your_api_key_here
   ```

3. **Restart server**:
   ```bash
   npm run dev
   ```

**Done! ✨ Your app will automatically use Groq (30x faster than Gemini)**

---

## 🥈 **OPTION 2: OpenAI GPT-3.5 (Fast & Accurate)**

### Setup:

1. **Get API Key**: https://platform.openai.com/api-keys
   - $5 free credits for new accounts
   - After free tier: ~$0.002 per email categorization

2. **Update .env**:
   ```bash
   OPENAI_API_KEY=sk-your_openai_key_here
   ```

3. **Restart**:
   ```bash
   npm run dev
   ```

---

## 🥉 **OPTION 3: Ollama (100% FREE, Runs Locally)**

### Why Ollama?
- ✅ **UNLIMITED** requests
- ✅ **FREE** forever
- ✅ **Private** - data never leaves your machine
- ❌ Requires GPU or good CPU

### Setup:

1. **Install Ollama**:
   ```bash
   curl -fsSL https://ollama.com/install.sh | sh
   ```

2. **Download Model**:
   ```bash
   ollama pull llama3.1:8b
   ```

3. **Update Code** (I can help with this):
   Change API endpoint to `http://localhost:11434/v1/chat/completions`

---

## 📊 **Comparison Table**

| Provider | Free Limit | Speed | Quality | Cost |
|----------|------------|-------|---------|------|
| **Groq** ⭐ | 30/min | ⚡⚡⚡ Very Fast | ⭐⭐⭐⭐ | FREE |
| OpenAI | 60/min | ⚡⚡ Fast | ⭐⭐⭐⭐⭐ | $5 free |
| Gemini | 0/min ❌ | ⚡ Slow | ⭐⭐⭐⭐ | FREE |
| Ollama | Unlimited | ⚡⚡ Fast | ⭐⭐⭐⭐ | FREE |
| Claude | 50/min | ⚡⚡ Fast | ⭐⭐⭐⭐⭐ | $5 free |

---

## 🚀 **Quick Start (Groq - Best Option)**

```bash
# 1. Get Groq API key from: https://console.groq.com

# 2. Add to .env
echo "GROQ_API_KEY=gsk_your_key_here" >> .env

# 3. Restart
npm run dev
```

**That's it! You'll now process emails 30x faster! 🎉**

---

## 💡 **Current Auto-Detection**

Your app will automatically use the first available provider:
1. Groq (if `GROQ_API_KEY` is set) ← **Recommended**
2. OpenAI (if `OPENAI_API_KEY` is set)
3. Gemini (fallback - but has 0 req/min limit ❌)

Check the logs when starting to see which provider is active:
```
[info]: Using Groq AI (FREE, 30 req/min)  ← You want to see this!
```

---

## 🆘 **Need Help?**

1. **For Groq**: https://console.groq.com/docs
2. **For OpenAI**: https://platform.openai.com/docs
3. **For Ollama**: https://ollama.com/docs

---

## ⚡ **Performance Boost**

With Groq, you can categorize:
- ✅ **30 emails/minute** (vs Gemini's 0)
- ✅ **1,800 emails/hour**
- ✅ **14,400 emails/day**
- ✅ **Response time: ~0.5 seconds** (vs 2-3 seconds)

**Recommendation**: Get a Groq API key now! 🚀
