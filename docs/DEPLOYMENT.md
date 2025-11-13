# Deployment Guide

## Local Development

See main [README.md](../README.md) for local setup.

## Production Deployment

### Option 1: VPS/Cloud Server (DigitalOcean, AWS EC2, etc.)

#### Prerequisites
- Ubuntu 20.04+ server
- 4GB RAM minimum
- 20GB disk space
- Domain name (optional, for HTTPS)

#### Step 1: Server Setup

```bash
# SSH into server
ssh user@your-server-ip

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install Git
sudo apt install -y git
```

#### Step 2: Clone and Setup

```bash
# Clone repository
git clone https://github.com/your-username/reachinbox-onebox.git
cd reachinbox-onebox

# Install dependencies
npm install

# Configure environment
cp .env.example .env
nano .env  # Edit with production values
```

#### Step 3: Start Services

```bash
# Start Docker services
docker-compose up -d

# Verify Elasticsearch
curl http://localhost:9200/_cluster/health

# Build backend
npm run build

# Start with PM2 (process manager)
sudo npm install -g pm2
pm2 start dist/index.js --name reachinbox
pm2 save
pm2 startup
```

#### Step 4: Nginx Reverse Proxy (Optional)

```bash
# Install Nginx
sudo apt install -y nginx

# Create Nginx config
sudo nano /etc/nginx/sites-available/reachinbox
```

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location / {
        root /var/www/reachinbox/frontend;
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/reachinbox /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Copy frontend
sudo mkdir -p /var/www/reachinbox
sudo cp -r frontend /var/www/reachinbox/
```

#### Step 5: SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo certbot renew --dry-run
```

#### Step 6: Firewall

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### Option 2: Docker Compose (Full Stack)

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
      - "ES_JAVA_OPTS=-Xms1g -Xmx1g"
    volumes:
      - es-data:/usr/share/elasticsearch/data
    restart: unless-stopped

  chromadb:
    image: chromadb/chroma:latest
    volumes:
      - chroma-data:/chroma/chroma
    restart: unless-stopped

  backend:
    build: .
    environment:
      - NODE_ENV=production
    env_file:
      - .env
    ports:
      - "3000:3000"
    depends_on:
      - elasticsearch
      - chromadb
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./frontend:/usr/share/nginx/html
      - ./certs:/etc/nginx/certs
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  es-data:
  chroma-data:
```

Create `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["node", "dist/index.js"]
```

Deploy:

```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

### Option 3: Heroku

```bash
# Install Heroku CLI
curl https://cli-assets.heroku.com/install.sh | sh

# Login
heroku login

# Create app
heroku create reachinbox-onebox

# Add Elasticsearch addon
heroku addons:create bonsai:sandbox-10

# Set environment variables
heroku config:set OPENAI_API_KEY=sk-...
heroku config:set IMAP_ACCOUNT_1_USER=user@gmail.com
# ... set all env vars

# Deploy
git push heroku main

# Open app
heroku open
```

### Option 4: Railway.app

1. Go to https://railway.app
2. Connect GitHub repository
3. Add Elasticsearch service
4. Configure environment variables
5. Deploy!

## Environment Variables for Production

```bash
# Required
NODE_ENV=production
PORT=3000
ELASTICSEARCH_NODE=http://elasticsearch:9200
OPENAI_API_KEY=sk-your-key

# IMAP Accounts
IMAP_ACCOUNT_1_USER=user1@gmail.com
IMAP_ACCOUNT_1_PASSWORD=app-password-1
# ... add more accounts

# Integrations
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
WEBHOOK_URL=https://your-webhook-endpoint.com

# Optional
LOG_LEVEL=info
SYNC_LAST_DAYS=30
```

## Monitoring & Logging

### PM2 Logs

```bash
# View logs
pm2 logs reachinbox

# Monitor
pm2 monit

# Restart
pm2 restart reachinbox
```

### Docker Logs

```bash
# Backend logs
docker logs -f reachinbox-backend

# Elasticsearch logs
docker logs -f reachinbox-elasticsearch
```

### Log Aggregation

Use services like:
- Papertrail
- Loggly
- DataDog
- New Relic

## Backup Strategy

### Elasticsearch Snapshots

```bash
# Create snapshot repository
curl -X PUT "localhost:9200/_snapshot/my_backup" -H 'Content-Type: application/json' -d'
{
  "type": "fs",
  "settings": {
    "location": "/backups"
  }
}'

# Create snapshot
curl -X PUT "localhost:9200/_snapshot/my_backup/snapshot_1?wait_for_completion=true"
```

### ChromaDB Backup

```bash
# Backup volume
docker run --rm \
  -v reachinbox_chroma-data:/data \
  -v $(pwd)/backups:/backup \
  alpine tar czf /backup/chroma-backup.tar.gz -C /data .
```

## Performance Tuning

### Elasticsearch

```yaml
# docker-compose.yml
environment:
  - "ES_JAVA_OPTS=-Xms2g -Xmx2g"  # Increase heap size
  - bootstrap.memory_lock=true
ulimits:
  memlock:
    soft: -1
    hard: -1
```

### Node.js

```bash
# Use cluster mode
pm2 start dist/index.js -i max --name reachinbox
```

### Nginx Caching

```nginx
# Cache static assets
location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

## Security Checklist

- [ ] Use environment variables for secrets
- [ ] Enable HTTPS (Let's Encrypt)
- [ ] Set up firewall (UFW)
- [ ] Use strong passwords
- [ ] Enable rate limiting
- [ ] Add CORS whitelist
- [ ] Regular security updates
- [ ] Monitor logs for suspicious activity
- [ ] Use API keys for authentication
- [ ] Encrypt sensitive data at rest

## Scaling

### Horizontal Scaling

```yaml
# docker-compose.scale.yml
backend:
  build: .
  deploy:
    replicas: 3
```

### Load Balancer

Use Nginx upstream:

```nginx
upstream backend {
    least_conn;
    server backend1:3000;
    server backend2:3000;
    server backend3:3000;
}
```

### Database Clustering

- Elasticsearch cluster (3+ nodes)
- Redis for caching
- Separate IMAP workers

## Cost Estimation

### DigitalOcean
- Basic Droplet (4GB): $24/month
- Managed Database: $15/month
- Total: ~$40/month

### AWS
- t3.medium EC2: $30/month
- OpenSearch: $50/month
- Total: ~$80/month

### Heroku
- Basic Dyno: $7/month
- Elasticsearch addon: $10/month
- Total: ~$17/month

### Plus:
- Domain: $10-15/year
- SSL: Free (Let's Encrypt)
- OpenAI API: Pay per use (~$5-20/month)

## Troubleshooting Production Issues

### High Memory Usage

```bash
# Check memory
free -h

# Restart services
docker-compose restart

# Optimize Elasticsearch
# Reduce heap size in docker-compose.yml
```

### IMAP Connection Issues

```bash
# Check logs
pm2 logs reachinbox | grep IMAP

# Verify credentials
# Check firewall rules
# Test IMAP manually
```

### Elasticsearch Slow

```bash
# Check cluster health
curl localhost:9200/_cluster/health

# Optimize indices
curl -X POST "localhost:9200/emails/_forcemerge?max_num_segments=1"
```

## Support & Maintenance

- Set up alerts (uptime monitoring)
- Regular backups (daily)
- Security updates (weekly)
- Performance monitoring
- Log rotation
- Database optimization (monthly)
