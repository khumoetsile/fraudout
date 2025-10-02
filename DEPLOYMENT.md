# FraudOut Production Deployment Guide

## Prerequisites

- Node.js (v18 or higher)
- npm
- MySQL database
- PM2 (for process management)
- Nginx (for web server and reverse proxy)
- SSL certificates for your domains

## Database Setup

1. Create the MySQL database:
```sql
CREATE DATABASE khumocob_fraudout;
```

2. The application will automatically create tables on first run.

## Backend Deployment

1. **Install dependencies:**
```bash
cd server
npm install --production
```

2. **Install PM2 globally:**
```bash
npm install -g pm2
npm install -g ts-node
```

3. **Start the backend with PM2:**
```bash
pm2 start ecosystem.config.js
```

4. **Save PM2 configuration:**
```bash
pm2 save
pm2 startup
```

## Frontend Deployment

1. **Build for production:**
```bash
cd web
npm run build:prod
```

2. **The built files will be in:** `web/dist/web/browser/`

3. **Upload these files to your web server** (e.g., `/var/www/fraudout.khumo.co.bw/`)

## Nginx Configuration

1. **Copy the nginx configuration:**
```bash
sudo cp nginx.conf /etc/nginx/sites-available/fraudout
sudo ln -s /etc/nginx/sites-available/fraudout /etc/nginx/sites-enabled/
```

2. **Update the paths in the configuration:**
   - Change `/path/to/your/fraudout/web/dist/web/browser` to your actual frontend path
   - Add your SSL certificate paths

3. **Test and reload nginx:**
```bash
sudo nginx -t
sudo systemctl reload nginx
```

## SSL Certificates

1. **Install Certbot:**
```bash
sudo apt install certbot python3-certbot-nginx
```

2. **Get SSL certificates:**
```bash
sudo certbot --nginx -d fraudout.khumo.co.bw -d fraudback.khumo.co.bw
```

## Environment Configuration

The application uses `app-config.json` for configuration. Make sure it contains:

```json
{
  "envName": "production",
  "server": {
    "port": 8080,
    "origin": "https://fraudout.khumo.co.bw",
    "jwtSecret": "your-secure-jwt-secret",
    "uploadsDir": "./uploads"
  },
  "db": {
    "client": "mysql2",
    "host": "localhost",
    "port": 3306,
    "user": "khumocob_fraudout",
    "password": "WqE-3z;R@w78fqrH",
    "database": "khumocob_fraudout"
  },
  "frontend": {
    "apiBaseUrl": "https://fraudback.khumo.co.bw/api",
    "wsUrl": "wss://fraudback.khumo.co.bw"
  }
}
```

## Monitoring

1. **Check PM2 status:**
```bash
pm2 status
pm2 logs fraudout-backend
```

2. **Monitor nginx:**
```bash
sudo systemctl status nginx
sudo tail -f /var/log/nginx/error.log
```

## Troubleshooting

### Backend Issues
- Check PM2 logs: `pm2 logs fraudout-backend`
- Verify database connection
- Check if port 8080 is available

### Frontend Issues
- Verify nginx configuration: `sudo nginx -t`
- Check if static files are in the correct location
- Verify SSL certificates are valid

### Database Issues
- Check MySQL service: `sudo systemctl status mysql`
- Verify database credentials in `app-config.json`
- Check database permissions

## Security Considerations

1. **Change default JWT secret** in `app-config.json`
2. **Use strong database passwords**
3. **Enable firewall** and only allow necessary ports
4. **Keep dependencies updated**
5. **Monitor logs regularly**
6. **Use HTTPS everywhere**

## Backup

1. **Database backup:**
```bash
mysqldump -u khumocob_fraudout -p khumocob_fraudout > backup_$(date +%Y%m%d).sql
```

2. **File uploads backup:**
```bash
tar -czf uploads_backup_$(date +%Y%m%d).tar.gz uploads/
```

## Updates

1. **Stop the application:**
```bash
pm2 stop fraudout-backend
```

2. **Update code and rebuild:**
```bash
npm run build:prod
```

3. **Restart the application:**
```bash
pm2 restart fraudout-backend
```

## Domains

- **Frontend:** https://fraudout.khumo.co.bw
- **Backend API:** https://fraudback.khumo.co.bw
- **WebSocket:** wss://fraudback.khumo.co.bw
