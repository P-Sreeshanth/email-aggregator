# Setup Instructions

## Gmail IMAP Configuration

### Enable IMAP in Gmail
1. Go to Gmail Settings → See all settings
2. Click "Forwarding and POP/IMAP" tab
3. Enable IMAP
4. Save changes

### Generate App Password
1. Go to Google Account → Security
2. Enable 2-Step Verification (if not already enabled)
3. Go to "App passwords"
4. Select "Mail" and "Other device"
5. Name it "ReachInbox"
6. Copy the 16-character password
7. Use this as `IMAP_ACCOUNT_X_PASSWORD` in .env

### Common Issues

**"Invalid credentials"**
- Make sure you're using app password, not regular password
- Verify email and password are correct

**"Connection timeout"**
- Check firewall settings
- Ensure port 993 is open
- Try different network

**"IMAP not enabled"**
- Enable IMAP in Gmail settings
- Wait a few minutes for changes to propagate

## OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Create new secret key
3. Copy and save securely
4. Add to .env as `OPENAI_API_KEY`

## Slack Webhook (Optional)

1. Go to https://api.slack.com/apps
2. Create new app or select existing
3. Enable "Incoming Webhooks"
4. Add new webhook to workspace
5. Copy webhook URL
6. Add to .env as `SLACK_WEBHOOK_URL`

## Generic Webhook (Optional)

1. Go to https://webhook.site
2. Copy your unique URL
3. Add to .env as `WEBHOOK_URL`
4. Monitor webhook calls on the site

## Testing with Test Email Accounts

### Ethereal Email (Fake SMTP for testing)
1. Go to https://ethereal.email/
2. Create a new account
3. Use credentials in .env
4. Good for testing without real emails

### Gmail + Test Account
1. Create a new Gmail account for testing
2. Send test emails to it
3. Use it as one of your IMAP accounts
