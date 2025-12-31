# Railway Deployment Guide for Tradovate Webhook Platform

This guide will walk you through deploying the Tradovate Webhook Platform permanently on Railway.app.

---

## Why Railway?

Railway was selected as the optimal deployment platform for this application because it provides native MySQL support, usage-based pricing starting at just $5/month, automatic backups, and seamless GitHub integration. The platform offers a generous 30-day free trial with $5 in credits and requires no credit card to get started.

---

## Prerequisites

Before beginning the deployment process, ensure you have the following:

1. A **GitHub account** for repository hosting
2. A **Railway account** (sign up at https://railway.app)
3. The project code ready to push to GitHub

---

## Step 1: Push Code to GitHub

First, you need to create a GitHub repository and push your code.

### Create a new repository on GitHub

1. Visit https://github.com/new
2. Name your repository (e.g., `tradovate-webhook`)
3. Set visibility to **Private** (recommended for production apps)
4. Do **NOT** initialize with README, .gitignore, or license
5. Click **Create repository**

### Push your code from the sandbox

```bash
cd /home/ubuntu

# Initialize git repository (if not already done)
git init

# Add all files
git add .

# Commit the code
git commit -m "Initial commit: Tradovate Webhook Platform"

# Add your GitHub repository as remote
git remote add origin https://github.com/YOUR_USERNAME/tradovate-webhook.git

# Push to GitHub
git branch -M main
git push -u origin main
```

**Note:** You may need to authenticate with GitHub. Use a personal access token for authentication.

---

## Step 2: Create Railway Project

### Sign up for Railway

1. Go to https://railway.app
2. Click **Sign in** or **Deploy a new project**
3. Sign in with your GitHub account
4. Complete the onboarding process

### Deploy from GitHub

1. Click **New Project** on your Railway dashboard
2. Select **Deploy from GitHub repo**
3. Authorize Railway to access your GitHub repositories
4. Select the `tradovate-webhook` repository
5. Railway will automatically detect the Dockerfile and `railway.toml` configuration

---

## Step 3: Add MySQL Database

Your application requires a MySQL database to store user data, webhooks, and trade executions.

### Add MySQL service

1. In your Railway project dashboard, click **New**
2. Select **Database** → **Add MySQL**
3. Railway will provision a MySQL database instance
4. The database will be automatically connected to your application via private networking

### Get database connection details

Railway automatically injects database connection variables. The following environment variables will be available:

- `MYSQL_URL` - Full connection string
- `MYSQLHOST` - Database host
- `MYSQLPORT` - Database port
- `MYSQLUSER` - Database username
- `MYSQLPASSWORD` - Database password
- `MYSQLDATABASE` - Database name

---

## Step 4: Configure Environment Variables

You need to configure environment variables for your application to work properly.

### Required environment variables

In your Railway project, go to the **Variables** tab and add the following:

#### Database Configuration

```
DATABASE_URL=${{MYSQL_URL}}
```

**Note:** Railway automatically provides `MYSQL_URL` from the MySQL service. The `${{MYSQL_URL}}` syntax references it.

#### Security Configuration

```
JWT_SECRET=<generate-a-strong-random-secret>
```

**Generate a secure JWT secret:**
```bash
openssl rand -base64 32
```

#### Manus OAuth Configuration

```
VITE_APP_ID=tradovate-webhook-app
VITE_OAUTH_PORTAL_URL=https://manus.im
OAUTH_SERVER_URL=https://api.manus.im
OWNER_OPEN_ID=<your-manus-owner-open-id>
```

**Note:** You'll need to register your application with Manus to get proper OAuth credentials.

#### Node Environment

```
NODE_ENV=production
PORT=3000
```

### Optional environment variables

```
BUILT_IN_FORGE_API_URL=<forge-api-url>
BUILT_IN_FORGE_API_KEY=<forge-api-key>
```

---

## Step 5: Run Database Migrations

After the application is deployed, you need to run database migrations to create the necessary tables.

### Option A: Using Railway CLI (Recommended)

1. Install Railway CLI:
```bash
npm install -g @railway/cli
```

2. Login to Railway:
```bash
railway login
```

3. Link to your project:
```bash
railway link
```

4. Run migrations:
```bash
railway run pnpm db:push
```

### Option B: Using Railway Dashboard

1. Go to your service in Railway dashboard
2. Click on **Settings** → **Deploy**
3. Add a **Build Command**:
```
pnpm install && pnpm db:push && pnpm build
```

This will run migrations automatically on every deploy.

---

## Step 6: Configure Custom Domain (Optional)

Railway provides a default domain, but you can add your own custom domain for a professional appearance.

### Add custom domain

1. In your Railway project, select your web service
2. Go to **Settings** → **Networking**
3. Click **Generate Domain** to get a Railway subdomain (e.g., `tradovate-webhook.up.railway.app`)
4. Or click **Custom Domain** to add your own domain

### Configure DNS (for custom domain)

1. Add a CNAME record in your DNS provider:
   - **Name:** `webhook` (or your subdomain)
   - **Value:** Your Railway domain
   - **TTL:** 3600

2. Railway will automatically provision an SSL certificate

---

## Step 7: Verify Deployment

Once deployed, verify that your application is running correctly.

### Check deployment status

1. In Railway dashboard, check the **Deployments** tab
2. Ensure the build completed successfully
3. Check the **Logs** tab for any errors

### Test the application

1. Visit your Railway-provided URL (e.g., `https://tradovate-webhook.up.railway.app`)
2. You should see the Tradovate Webhook Platform homepage
3. Test the health check endpoint:
```bash
curl https://your-app.up.railway.app/api/webhook/health
```

Expected response:
```json
{
  "status": "ok",
  "timestamp": "2025-12-31T20:00:00.000Z",
  "service": "tradovate-webhook"
}
```

---

## Step 8: Monitor and Maintain

Railway provides built-in monitoring and logging capabilities to help you maintain your application.

### View logs

1. Go to your service in Railway dashboard
2. Click on **Logs** tab
3. View real-time application logs
4. Filter logs by severity or search for specific messages

### Monitor resource usage

1. Go to **Metrics** tab
2. View CPU, memory, and network usage
3. Set up alerts for high resource usage

### Set up automatic backups

Railway automatically backs up your MySQL database. To restore from a backup:

1. Go to your MySQL service
2. Click on **Backups** tab
3. Select a backup and click **Restore**

---

## Cost Estimation

Based on Railway's pricing model, here's an estimated cost breakdown for the Tradovate Webhook Platform:

### Free Trial (30 days)
- **Cost:** $0 (uses $5 in credits)
- **Includes:** Full access to all features
- **Limitations:** After credits are exhausted, you'll need to upgrade

### Hobby Plan
- **Base cost:** $5/month
- **Includes:** $5 in usage credits
- **Additional usage:**
  - Memory: $0.00000386 per GB/sec
  - CPU: $0.00000772 per vCPU/sec
  - Egress: $0.05 per GB

**Estimated monthly cost for light usage:** $5-10/month

### Pro Plan
- **Base cost:** $20/month
- **Includes:** $20 in usage credits
- **Better for:** Production apps with higher traffic

**Estimated monthly cost for moderate usage:** $20-40/month

---

## Troubleshooting

### Build fails

**Issue:** Docker build fails during deployment

**Solution:**
1. Check the build logs in Railway dashboard
2. Ensure all dependencies are listed in `package.json`
3. Verify the Dockerfile is correct
4. Try rebuilding: Click **Deploy** → **Redeploy**

### Database connection errors

**Issue:** Application cannot connect to MySQL

**Solution:**
1. Verify `DATABASE_URL` environment variable is set correctly
2. Ensure MySQL service is running in Railway
3. Check that the application and database are in the same project
4. Use `${{MYSQL_URL}}` syntax to reference the database URL

### Application crashes on startup

**Issue:** Application starts but immediately crashes

**Solution:**
1. Check logs for error messages
2. Verify all required environment variables are set
3. Ensure database migrations have been run
4. Check that `JWT_SECRET` is set

### OAuth authentication fails

**Issue:** Users cannot sign in

**Solution:**
1. Verify `VITE_APP_ID` and `OAUTH_SERVER_URL` are correct
2. Ensure your Railway domain is registered with Manus OAuth
3. Check that `OWNER_OPEN_ID` is set correctly
4. Clear browser cookies and try again

---

## Security Best Practices

To ensure your production deployment is secure, follow these recommendations:

### Environment variables
- Never commit `.env` files to Git
- Use Railway's environment variables for all secrets
- Rotate `JWT_SECRET` periodically
- Use strong, unique passwords for database

### Database security
- Enable IP whitelisting in application settings
- Use Railway's private networking (enabled by default)
- Regularly backup your database
- Monitor for suspicious activity in audit logs

### Application security
- Keep dependencies up to date: `pnpm update`
- Enable 2FA for all user accounts
- Configure IP whitelisting for webhooks
- Monitor application logs for security events

### Network security
- Use HTTPS only (Railway provides this automatically)
- Configure CORS properly for your domain
- Use Railway's DDoS protection
- Enable rate limiting for webhook endpoints

---

## Updating Your Application

When you need to update your application with new features or bug fixes:

### Automatic deployments

Railway automatically deploys when you push to your GitHub repository:

```bash
# Make your changes
git add .
git commit -m "Add new feature"
git push origin main
```

Railway will automatically:
1. Detect the push
2. Build the new Docker image
3. Run health checks
4. Deploy with zero downtime

### Manual deployments

You can also trigger manual deployments:

1. Go to Railway dashboard
2. Select your service
3. Click **Deploy** → **Redeploy**

### Rollback to previous version

If something goes wrong:

1. Go to **Deployments** tab
2. Find the previous working deployment
3. Click **Rollback**

---

## Additional Resources

- **Railway Documentation:** https://docs.railway.app
- **Railway Community:** https://discord.gg/railway
- **Railway Status:** https://status.railway.app
- **Tradovate API Docs:** https://api.tradovate.com
- **TradingView Webhooks:** https://www.tradingview.com/support/solutions/43000529348

---

## Support

If you encounter issues during deployment:

1. Check the Railway documentation
2. Search the Railway community Discord
3. Review application logs in Railway dashboard
4. Contact Railway support (priority support with Pro plan)

---

**Deployment Date:** December 31, 2025  
**Platform:** Railway.app  
**Estimated Setup Time:** 15-30 minutes  
**Estimated Monthly Cost:** $5-10 (Hobby) or $20-40 (Pro)
