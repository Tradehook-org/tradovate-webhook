#!/bin/bash

# Tradovate Webhook Platform - Railway Deployment Script
# This script helps you deploy the application to Railway.app

set -e

echo "========================================="
echo "Tradovate Webhook Platform"
echo "Railway Deployment Helper"
echo "========================================="
echo ""

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI is not installed."
    echo ""
    echo "To install Railway CLI, run:"
    echo "  npm install -g @railway/cli"
    echo ""
    echo "Or visit: https://docs.railway.app/develop/cli"
    exit 1
fi

echo "✅ Railway CLI is installed"
echo ""

# Check if user is logged in
if ! railway whoami &> /dev/null; then
    echo "❌ You are not logged in to Railway."
    echo ""
    echo "Please run: railway login"
    echo ""
    exit 1
fi

echo "✅ Logged in to Railway as: $(railway whoami)"
echo ""

# Check if git repository is initialized
if [ ! -d .git ]; then
    echo "❌ Git repository not initialized."
    echo ""
    echo "Please run: git init"
    exit 1
fi

echo "✅ Git repository initialized"
echo ""

# Check if there are uncommitted changes
if [[ -n $(git status -s) ]]; then
    echo "⚠️  You have uncommitted changes."
    echo ""
    read -p "Do you want to commit them now? (y/n): " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git add .
        git commit -m "Update before Railway deployment"
        echo "✅ Changes committed"
    else
        echo "❌ Please commit your changes before deploying."
        exit 1
    fi
fi

echo "✅ No uncommitted changes"
echo ""

# Check if project is linked to Railway
if ! railway status &> /dev/null; then
    echo "❌ Project is not linked to Railway."
    echo ""
    echo "Options:"
    echo "  1. Create a new Railway project: railway init"
    echo "  2. Link to existing project: railway link"
    echo ""
    exit 1
fi

echo "✅ Project linked to Railway"
echo ""

# Display current Railway project
echo "Current Railway project:"
railway status
echo ""

# Ask if user wants to continue
read -p "Do you want to deploy to this project? (y/n): " -n 1 -r
echo ""
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Deployment cancelled."
    exit 0
fi

echo ""
echo "========================================="
echo "Starting deployment..."
echo "========================================="
echo ""

# Deploy to Railway
railway up

echo ""
echo "========================================="
echo "Deployment complete!"
echo "========================================="
echo ""

# Show deployment URL
echo "Your application is deployed at:"
railway domain
echo ""

echo "To view logs: railway logs"
echo "To open in browser: railway open"
echo ""

echo "✅ Deployment successful!"
