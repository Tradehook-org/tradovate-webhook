# Tradovate Webhook Platform - Step-by-Step Deployment Walkthrough

This guide will walk you through deploying your Tradovate Webhook Platform permanently to Railway.app. Follow each step carefully.

---

## Overview

**Estimated Time:** 20-30 minutes  
**Cost:** Free for 30 days (trial), then $5-10/month  
**Requirements:** GitHub account, Railway account (free to create)

---

## Step 1: Create a GitHub Repository

Your code needs to be hosted on GitHub so Railway can access it.

### 1.1 Create a new repository

1. Open a new browser tab and go to: **https://github.com/new**
2. Fill in the repository details:
   - **Repository name:** `tradovate-webhook` (or any name you prefer)
   - **Description:** "Secure webhook bridge for TradingView to Tradovate trading automation"
   - **Visibility:** Choose **Private** (recommended for production apps)
   - **DO NOT** check "Initialize this repository with a README"
   - **DO NOT** add .gitignore or license (we already have them)
3. Click **Create repository**

### 1.2 Get your repository URL

After creating the repository, GitHub will show you a page with setup instructions. You'll see a URL that looks like:

```
https://github.com/YOUR_USERNAME/tradovate-webhook.git
```

**Copy this URL** - you'll need it in the next step.

---

## Step 2: Push Your Code to GitHub

Now you need to upload your code from the sandbox to GitHub.

### 2.1 Generate a GitHub Personal Access Token

Since you're pushing from a sandbox, you'll need a personal access token for authentication.

1. Go to: **https://github.com/settings/tokens/new**
2. Fill in the token details:
   - **Note:** "Railway Deployment Token"
   - **Expiration:** 30 days (or longer if you prefer)
   - **Select scopes:** Check **repo** (this gives full control of private repositories)
3. Scroll down and click **Generate token**
4. **IMPORTANT:** Copy the token immediately (it looks like `ghp_xxxxxxxxxxxx`)
   - You won't be able to see it again!
   - Save it somewhere safe temporarily

### 2.2 Push code to GitHub

I'll help you run the commands to push your code. You'll need to provide:
- Your GitHub username
- The personal access token you just created

**Are you ready to proceed with pushing the code?** If yes, please provide:
1. Your GitHub username: `________________`
2. Your repository name: `________________` (if different from `tradovate-webhook`)

Once you provide these, I'll execute the git push commands for you.

---

## Step 3: Sign Up for Railway

While we prepare the git push, you can sign up for Railway.

### 3.1 Create Railway account

1. Go to: **https://railway.app**
2. Click **Sign in** or **Get Started**
3. Choose **Sign in with GitHub**
4. Authorize Railway to access your GitHub account
5. Complete the onboarding questionnaire (optional)

### 3.2 Start free trial

1. Railway will prompt you to start a free trial
2. Click **Start Trial**
3. You'll get **$5 in credits** for 30 days
4. **No credit card required** for the trial

---

## Step 4: Deploy to Railway

Now you'll create a new project on Railway and connect it to your GitHub repository.

### 4.1 Create new project

1. On your Railway dashboard, click **New Project**
2. Select **Deploy from GitHub repo**
3. If prompted, authorize Railway to access your repositories
4. Select your **tradovate-webhook** repository from the list
5. Railway will automatically detect the Dockerfile and start building

### 4.2 Wait for initial build

The first build will take 3-5 minutes. You'll see:
- ⏳ Building... (Docker image is being created)
- ✅ Build successful
- 🚀 Deploying...

**Don't worry if it fails** - we still need to add the database and environment variables!

---

## Step 5: Add MySQL Database

Your application needs a MySQL database to store data.

### 5.1 Add MySQL service

1. In your Railway project, click the **+ New** button
2. Select **Database**
3. Choose **Add MySQL**
4. Railway will provision a MySQL instance (takes about 30 seconds)

### 5.2 Verify database connection

1. Click on the MySQL service in your project
2. You should see connection details like:
   - `MYSQL_URL`
   - `MYSQLHOST`
   - `MYSQLPORT`
   - `MYSQLUSER`
   - `MYSQLPASSWORD`
   - `MYSQLDATABASE`

These are automatically available to your application!

---

## Step 6: Configure Environment Variables

Your application needs several environment variables to function properly.

### 6.1 Navigate to variables

1. Click on your **web service** (not the database)
2. Go to the **Variables** tab
3. You'll see some variables are already set

### 6.2 Add required variables

Click **+ New Variable** for each of the following:

#### Database Connection
```
Variable: DATABASE_URL
Value: ${{MySQL.MYSQL_URL}}
```
**Note:** The `${{MySQL.MYSQL_URL}}` syntax references the MySQL service. If your MySQL service has a different name, adjust accordingly.

#### JWT Secret
```
Variable: JWT_SECRET
Value: [Generate a random secret - see below]
```

**To generate a secure JWT secret:**
- Open a terminal or use an online generator
- Run: `openssl rand -base64 32`
- Or use: https://generate-secret.vercel.app/32
- Copy the generated string

#### Manus OAuth Configuration
```
Variable: VITE_APP_ID
Value: tradovate-webhook-app

Variable: VITE_OAUTH_PORTAL_URL
Value: https://manus.im

Variable: OAUTH_SERVER_URL
Value: https://api.manus.im

Variable: OWNER_OPEN_ID
Value: [Leave empty for now - you'll need to register with Manus]
```

#### Node Environment
```
Variable: NODE_ENV
Value: production

Variable: PORT
Value: 3000
```

### 6.3 Save and redeploy

After adding all variables:
1. Railway will automatically redeploy your application
2. Wait for the deployment to complete (2-3 minutes)

---

## Step 7: Run Database Migrations

Your database tables need to be created.

### 7.1 Option A: Using Railway Dashboard (Easiest)

1. Click on your web service
2. Go to **Settings** → **Deploy**
3. Find **Build Command** and set it to:
   ```
   pnpm install && pnpm db:push && pnpm build
   ```
4. Click **Deploy** → **Redeploy**

This will run migrations automatically on every deployment.

### 7.2 Option B: Using Railway CLI

If you prefer using the CLI:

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

---

## Step 8: Get Your Application URL

Once deployment is successful, you need to expose your application to the internet.

### 8.1 Generate domain

1. Click on your web service
2. Go to **Settings** → **Networking**
3. Click **Generate Domain**
4. Railway will create a public URL like:
   ```
   https://tradovate-webhook-production.up.railway.app
   ```

### 8.2 Copy your URL

**Save this URL** - this is your permanent application address!

---

## Step 9: Verify Deployment

Let's make sure everything is working correctly.

### 9.1 Test the health endpoint

1. Open your browser
2. Visit: `https://YOUR-APP-URL.up.railway.app/api/webhook/health`
3. You should see:
   ```json
   {
     "status": "ok",
     "timestamp": "2025-12-31T20:00:00.000Z",
     "service": "tradovate-webhook"
   }
   ```

### 9.2 Test the homepage

1. Visit your main URL: `https://YOUR-APP-URL.up.railway.app`
2. You should see the Tradovate Webhook Platform homepage
3. Try clicking around to ensure it loads properly

### 9.3 Check the logs

1. In Railway dashboard, click on your web service
2. Go to **Logs** tab
3. Look for any errors (red text)
4. You should see: "Server running on http://localhost:3000/"

---

## Step 10: Configure OAuth (Important!)

For users to sign in, you need to register your application with Manus.

### 10.1 Register with Manus

1. Contact Manus support or visit their developer portal
2. Register your application
3. Provide your Railway URL as the callback URL:
   ```
   https://YOUR-APP-URL.up.railway.app/api/oauth/callback
   ```
4. You'll receive:
   - `VITE_APP_ID` (Application ID)
   - `OWNER_OPEN_ID` (Owner Open ID)

### 10.2 Update environment variables

1. Go back to Railway dashboard
2. Click on your web service → **Variables**
3. Update these variables with the values from Manus:
   - `VITE_APP_ID`
   - `OWNER_OPEN_ID`
4. Railway will automatically redeploy

---

## Step 11: Test Complete Functionality

Now test the full application flow.

### 11.1 Sign in

1. Visit your application URL
2. Click **Sign In**
3. You should be redirected to Manus OAuth
4. Sign in with your Manus account
5. You should be redirected back to your application

### 11.2 Connect Tradovate account

1. After signing in, go to **Account Settings**
2. Click **Connect Tradovate Account**
3. Choose **Demo** environment for testing
4. Enter your Tradovate credentials
5. Your account should connect successfully

### 11.3 Create a webhook

1. Go to **Webhooks** page
2. Click **Create Webhook**
3. Fill in the details:
   - Name: "Test Strategy"
   - Tradovate Account: Select your connected account
   - Order Type: Market
4. Click **Create**
5. Copy the webhook URL

### 11.4 Test with TradingView

1. Go to TradingView
2. Create an alert on any chart
3. Set the webhook URL to your copied URL
4. Use this JSON in the message:
   ```json
   {
     "ticker": "{{ticker}}",
     "action": "{{strategy.order.action}}",
     "sentiment": "{{strategy.market_position}}",
     "quantity": "{{strategy.order.contracts}}",
     "price": "{{close}}",
     "time": "{{timenow}}"
   }
   ```
5. Trigger the alert and check if the trade executes

---

## Step 12: Set Up Custom Domain (Optional)

If you have your own domain, you can use it instead of the Railway subdomain.

### 12.1 Add custom domain

1. In Railway dashboard, go to your web service
2. Go to **Settings** → **Networking**
3. Click **Custom Domain**
4. Enter your domain (e.g., `webhook.yourdomain.com`)
5. Railway will show you DNS records to add

### 12.2 Configure DNS

1. Go to your domain registrar (GoDaddy, Namecheap, Cloudflare, etc.)
2. Add a CNAME record:
   - **Name:** `webhook` (or your subdomain)
   - **Value:** Your Railway domain
   - **TTL:** 3600
3. Wait for DNS propagation (5-30 minutes)
4. Railway will automatically provision an SSL certificate

---

## Troubleshooting

### Build fails with "Cannot find module"

**Solution:** Make sure all dependencies are in `package.json`. Redeploy after adding missing packages.

### Database connection error

**Solution:** 
1. Check that `DATABASE_URL` is set to `${{MySQL.MYSQL_URL}}`
2. Verify MySQL service is running
3. Check that both services are in the same project

### OAuth redirect error

**Solution:**
1. Verify `VITE_OAUTH_PORTAL_URL` is set correctly
2. Make sure your Railway URL is registered with Manus
3. Check that callback URL matches exactly

### Application crashes on startup

**Solution:**
1. Check logs in Railway dashboard
2. Verify all environment variables are set
3. Make sure database migrations have run
4. Try redeploying

### "Service Unavailable" error

**Solution:**
1. Check if the service is running in Railway dashboard
2. Look for errors in the logs
3. Verify health check endpoint is responding
4. Try restarting the service

---

## Monitoring and Maintenance

### View logs
- Go to Railway dashboard → Your service → **Logs**
- Filter by severity or search for specific messages

### Monitor resource usage
- Go to **Metrics** tab
- View CPU, memory, and network usage
- Set up alerts if usage is high

### Update your application
1. Make changes to your code locally
2. Commit and push to GitHub:
   ```bash
   git add .
   git commit -m "Update feature"
   git push origin main
   ```
3. Railway will automatically detect the push and redeploy

### Backup database
- Railway automatically backs up your MySQL database
- To restore: Go to MySQL service → **Backups** → Select backup → **Restore**

---

## Cost Management

### Free Trial (30 days)
- **$5 in credits**
- No credit card required
- Full access to all features

### After Trial - Hobby Plan
- **$5/month base fee**
- Includes $5 in usage credits
- Additional usage charged at:
  - Memory: $0.00000386 per GB/sec
  - CPU: $0.00000772 per vCPU/sec
  - Egress: $0.05 per GB

### Estimated costs for your app
- **Light usage:** $5-10/month
- **Moderate usage:** $10-20/month
- **Heavy usage:** $20-40/month (consider Pro plan)

### Tips to reduce costs
1. Use vertical autoscaling (enabled by default)
2. Optimize Docker image size
3. Use Railway's private networking (free)
4. Monitor usage in the dashboard

---

## Next Steps

After successful deployment:

1. ✅ **Test thoroughly** with Tradovate Demo account
2. ✅ **Set up monitoring** and alerts
3. ✅ **Configure IP whitelisting** for security
4. ✅ **Enable 2FA** for all users
5. ✅ **Document your webhook URLs** for each strategy
6. ✅ **Create backups** of your database
7. ✅ **Monitor logs** regularly for errors
8. ✅ **Update dependencies** monthly

---

## Support Resources

- **Railway Documentation:** https://docs.railway.app
- **Railway Community:** https://discord.gg/railway
- **Railway Status:** https://status.railway.app
- **Tradovate API:** https://api.tradovate.com
- **TradingView Webhooks:** https://www.tradingview.com/support/solutions/43000529348

---

## Summary Checklist

Use this checklist to track your deployment progress:

- [ ] Created GitHub repository
- [ ] Generated GitHub personal access token
- [ ] Pushed code to GitHub
- [ ] Signed up for Railway
- [ ] Created Railway project from GitHub repo
- [ ] Added MySQL database service
- [ ] Configured all environment variables
- [ ] Ran database migrations
- [ ] Generated Railway domain
- [ ] Tested health endpoint
- [ ] Tested homepage
- [ ] Registered with Manus OAuth
- [ ] Updated OAuth environment variables
- [ ] Tested sign-in functionality
- [ ] Connected Tradovate account
- [ ] Created test webhook
- [ ] Tested with TradingView alert
- [ ] (Optional) Set up custom domain
- [ ] Verified all features working
- [ ] Set up monitoring and alerts

---

**Congratulations!** 🎉

Your Tradovate Webhook Platform is now permanently deployed and ready for production use!

**Deployment Date:** December 31, 2025  
**Platform:** Railway.app  
**Status:** ✅ Production Ready
