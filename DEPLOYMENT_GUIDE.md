# 🚀 Complete Deployment Guide
## Deploy Any App / Website / Project to Azure — From Zero to Live

> **Who is this for?**
> Anyone who has built a local project (Node.js, Python, static HTML, etc.) and wants to deploy it
> professionally using Git, GitHub, and Microsoft Azure — step by step, with every command included.

---

## 📋 TABLE OF CONTENTS

1. [Prerequisites — What You Need Before Starting](#1-prerequisites)
2. [Phase 1 — Set Up Git Locally](#2-phase-1--set-up-git-locally)
3. [Phase 2 — Create a GitHub Repository](#3-phase-2--create-a-github-repository)
4. [Phase 3 — Connect Local Project to GitHub](#4-phase-3--connect-local-project-to-github)
5. [Phase 4 — Prepare Your App for Deployment](#5-phase-4--prepare-your-app-for-deployment)
6. [Phase 5 — Set Up Microsoft Azure Account & Resources](#6-phase-5--set-up-microsoft-azure-account--resources)
7. [Phase 6 — Create Azure App Service (Web Hosting)](#7-phase-6--create-azure-app-service)
8. [Phase 7 — Set Up GitHub Actions CI/CD Pipeline](#8-phase-7--github-actions-cicd-pipeline)
9. [Phase 8 — Configure Environment Variables (Secrets)](#9-phase-8--configure-environment-variables)
10. [Phase 9 — Deploy and Verify](#10-phase-9--deploy-and-verify)
11. [Phase 10 — Custom Domain (Optional)](#11-phase-10--custom-domain-optional)
12. [Phase 11 — Monitoring & Logs](#12-phase-11--monitoring--logs)
13. [Troubleshooting Common Errors](#13-troubleshooting-common-errors)
14. [Checklist Summary](#14-checklist-summary)

---

## 1. PREREQUISITES

### What You Need (Install These First)

| Tool | Why You Need It | Download |
|------|----------------|----------|
| **Git** | Version control — track and push code | https://git-scm.com/downloads |
| **Node.js** (if Node app) | Run your JavaScript server | https://nodejs.org |
| **VS Code** | Code editor (recommended) | https://code.visualstudio.com |
| **GitHub Account** | Host your code online for free | https://github.com |
| **Azure Account** | Cloud server to host your website | https://portal.azure.com |
| **Azure CLI** | Control Azure from your terminal | https://learn.microsoft.com/en-us/cli/azure/install-azure-cli |

### Verify Everything Is Installed

Open your terminal (PowerShell on Windows) and run:

```powershell
git --version
# Expected: git version 2.x.x

node --version
# Expected: v20.x.x or higher

npm --version
# Expected: 10.x.x

az --version
# Expected: azure-cli 2.x.x
```

If any command says "not found", install that tool first.

---

## 2. PHASE 1 — SET UP GIT LOCALLY

> **Why?** Git tracks every change you make to your code. It is the foundation of all deployment.

### Step 1.1 — Configure Git with Your Identity

```powershell
git config --global user.name "Your Name"
git config --global user.email "your@email.com"
```

Verify:
```powershell
git config --global --list
```

### Step 1.2 — Initialize Git in Your Project Folder

Navigate to your project folder:

```powershell
cd "D:\Your Project Folder"
```

Initialize Git:
```powershell
git init
```

You should see:
```
Initialized empty Git repository in D:/Your Project Folder/.git/
```

### Step 1.3 — Create a .gitignore File

This tells Git which files to NEVER upload (secrets, passwords, huge folders):

```powershell
# Create .gitignore file
New-Item .gitignore -ItemType File
```

Add these lines to `.gitignore`:

```
# Node.js
node_modules/
npm-debug.log*

# Environment secrets (NEVER upload these)
.env
.env.local
.env.production

# OS files
.DS_Store
Thumbs.db

# Build output
dist/
build/
.next/

# IDE files
.vscode/
.idea/
```

> ⚠️ **CRITICAL:** Never upload `.env` files. They contain passwords and API keys.

---

## 3. PHASE 2 — CREATE A GITHUB REPOSITORY

> **Why?** GitHub is the online home for your code. Azure will pull code from here to deploy.

### Step 2.1 — Create a New Repo on GitHub

1. Go to https://github.com
2. Click the green **"New"** button (top left)
3. Fill in:
   - **Repository name:** `my-app-name` (no spaces, use hyphens)
   - **Description:** Optional short description
   - **Visibility:** Public (free) or Private
   - ❌ Do NOT check "Add README" (we already have local files)
4. Click **"Create repository"**

GitHub will show you setup commands — we'll use them in Phase 3.

### Step 2.2 — Set Up SSH or HTTPS Authentication

**Option A — HTTPS (Easier for beginners):**

GitHub now requires a Personal Access Token instead of password.

1. Go to GitHub → Settings → Developer settings → Personal Access Tokens → Tokens (classic)
2. Click **"Generate new token"**
3. Name it: `my-deploy-token`
4. Expiration: 90 days
5. Scopes: Check **repo** (full control)
6. Click **Generate** and **COPY IT** — you won't see it again!

Store it safely — use it as your password when Git asks.

**Option B — SSH (More secure, recommended):**

```powershell
# Generate SSH key
ssh-keygen -t ed25519 -C "your@email.com"
# Press Enter for all prompts (use defaults)

# Show the public key
cat ~/.ssh/id_ed25519.pub
```

Copy the output, then:
1. GitHub → Settings → SSH and GPG Keys → **New SSH key**
2. Paste the key → Save

---

## 4. PHASE 3 — CONNECT LOCAL PROJECT TO GITHUB

> **Why?** This links your computer's code to your GitHub repository.

### Step 3.1 — Stage All Files

```powershell
# See what files Git will track
git status

# Add all files to staging
git add .

# Verify what's staged
git status
```

### Step 3.2 — Make Your First Commit

```powershell
git commit -m "Initial commit: Add project files"
```

A commit is like saving a snapshot of your code.

### Step 3.3 — Link to GitHub Repository

```powershell
# Replace with YOUR GitHub username and repo name
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

Verify remote is set:
```powershell
git remote -v
```

### Step 3.4 — Push Code to GitHub

```powershell
# Set main as the default branch and push
git branch -M main
git push -u origin main
```

Enter your GitHub username and Personal Access Token when prompted.

✅ **Checkpoint:** Go to `https://github.com/YOUR_USERNAME/YOUR_REPO_NAME` — you should see your files online.

---

## 5. PHASE 4 — PREPARE YOUR APP FOR DEPLOYMENT

> **Why?** Cloud servers are different from your laptop. Your app must be configured to run on any machine.

### Step 4.1 — Set the Port Dynamically

Cloud platforms (Azure) assign a random port. Your app must read it:

**Node.js / Express:**
```javascript
const port = parseInt(process.env.PORT || process.env.SERVER_PORT || "3000", 10);
server.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
```

### Step 4.2 — Check Your package.json Has a Start Script

```json
{
  "name": "my-app",
  "version": "1.0.0",
  "main": "app.js",
  "type": "module",
  "scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

> ⚠️ The `"start"` script is what Azure runs. It must exist.

### Step 4.3 — Create a .env.example File (Optional but Professional)

Document what environment variables your app needs (without real values):

```
# .env.example — Copy this to .env and fill in real values
PORT=3000
DATABASE_URL=your_database_connection_string_here
API_KEY=your_api_key_here
```

### Step 4.4 — Test the App Runs Cleanly

```powershell
npm install
npm start
```

Visit `http://localhost:3000` — it must work locally before deploying.

---

## 6. PHASE 5 — SET UP MICROSOFT AZURE ACCOUNT & RESOURCES

> **Why?** Azure is the cloud server where your app will run 24/7.

### Step 5.1 — Create an Azure Account

1. Go to https://azure.microsoft.com/free
2. Sign up (use a Microsoft or GitHub account)
3. **Students:** Use https://azure.microsoft.com/free/students for $100 free credit

### Step 5.2 — Log In via Azure CLI

```powershell
az login
```

A browser window will open. Sign in to your Azure account.

Verify login:
```powershell
az account show
```

### Step 5.3 — Create a Resource Group

A Resource Group is a folder that holds all your Azure resources for one project.

```powershell
az group create \
  --name "myapp-resource-group" \
  --location "eastus"
```

> **Available locations:** eastus, westus, westeurope, southeastasia, etc.
> Pick one closest to your users.

---

## 7. PHASE 6 — CREATE AZURE APP SERVICE

> **Why?** App Service is Azure's managed web hosting. It runs your Node.js/Python/etc. app automatically.

### Step 6.1 — Create an App Service Plan (Pricing Tier)

```powershell
az appservice plan create \
  --name "myapp-plan" \
  --resource-group "myapp-resource-group" \
  --sku F1 \
  --is-linux
```

**Pricing tiers explained:**

| Tier | Cost | Use For |
|------|------|---------|
| **F1** | FREE | Testing / Learning |
| **B1** | ~$13/month | Small production apps |
| **B2** | ~$26/month | Medium traffic |
| **S1** | ~$70/month | Production with scaling |

### Step 6.2 — Create the Web App

```powershell
az webapp create \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --plan "myapp-plan" \
  --runtime "NODE:20-lts"
```

> ⚠️ The `--name` must be globally unique across ALL Azure apps.
> Your app URL will be: `https://myapp-uniquename-123.azurewebsites.net`

**Supported runtimes:**
```powershell
# See all available runtimes
az webapp list-runtimes --os-type linux
```

Common ones:
- `NODE:20-lts` — Node.js 20
- `PYTHON:3.11` — Python 3.11
- `DOTNETCORE:8.0` — .NET 8
- `PHP:8.2` — PHP 8.2

### Step 6.3 — Configure Node.js Start Command

```powershell
az webapp config set \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --startup-file "node app.js"
```

### Step 6.4 — Enable WebSockets (Required for Socket.io / Real-time apps)

```powershell
az webapp config set \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --web-sockets-enabled true
```

---

## 8. PHASE 7 — GITHUB ACTIONS CI/CD PIPELINE

> **Why?** CI/CD (Continuous Integration / Continuous Deployment) means every time you push code to GitHub,
> it automatically deploys to Azure. No manual uploads needed.

### Step 7.1 — Get Azure Publish Profile

```powershell
az webapp deployment list-publishing-profiles \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --xml
```

Copy ALL the output (it's XML text).

### Step 7.2 — Add Publish Profile to GitHub Secrets

1. Go to your GitHub repository
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Click **"New repository secret"**
4. Name: `AZURE_WEBAPP_PUBLISH_PROFILE`
5. Value: Paste the entire XML you copied
6. Click **Add secret**

### Step 7.3 — Create the GitHub Actions Workflow File

Create this file in your project:

```powershell
mkdir -p .github/workflows
```

Create file: `.github/workflows/main_deploy.yml`

```yaml
# .github/workflows/main_deploy.yml
# This file runs automatically on every push to main branch

name: Deploy to Azure App Service

on:
  push:
    branches:
      - main          # Triggers when you push to main branch
  workflow_dispatch:  # Allows manual trigger from GitHub Actions tab

env:
  AZURE_WEBAPP_NAME: myapp-uniquename-123   # ← Change this to YOUR app name
  NODE_VERSION: '20.x'

jobs:
  build-and-deploy:
    name: Build and Deploy
    runs-on: ubuntu-latest

    steps:
      # Step 1: Download your code from GitHub
      - name: Checkout Code
        uses: actions/checkout@v4

      # Step 2: Set up the correct Node.js version
      - name: Set Up Node.js ${{ env.NODE_VERSION }}
        uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'

      # Step 3: Install all dependencies
      - name: Install Dependencies
        run: npm ci

      # Step 4: Run tests (if you have them)
      # - name: Run Tests
      #   run: npm test

      # Step 5: Deploy to Azure
      - name: Deploy to Azure Web App
        uses: azure/webapps-deploy@v3
        with:
          app-name: ${{ env.AZURE_WEBAPP_NAME }}
          publish-profile: ${{ secrets.AZURE_WEBAPP_PUBLISH_PROFILE }}
          package: .
```

> 📝 **What each step does:**
> - `checkout` — downloads your code onto the GitHub server
> - `setup-node` — installs Node.js on the deploy server
> - `npm ci` — installs packages (faster and cleaner than npm install)
> - `webapps-deploy` — uploads files to your Azure app

### Step 7.4 — Push the Workflow File to GitHub

```powershell
git add .github/
git commit -m "ci: add Azure deployment GitHub Actions workflow"
git push origin main
```

Watch the deployment at: `https://github.com/YOUR_USERNAME/YOUR_REPO/actions`

---

## 9. PHASE 8 — CONFIGURE ENVIRONMENT VARIABLES

> **Why?** Your `.env` file is never pushed to GitHub (it's in .gitignore).
> You must set environment variables directly in Azure.

### Step 9.1 — Set App Settings via Azure CLI

```powershell
az webapp config appsettings set \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --settings \
    NODE_ENV=production \
    PORT=8080 \
    DATABASE_URL="your_database_connection_string" \
    API_KEY="your_secret_api_key"
```

### Step 9.2 — Set via Azure Portal (GUI)

1. Go to https://portal.azure.com
2. Find your App Service → **Configuration** → **Application settings**
3. Click **+ New application setting**
4. Add each key-value pair
5. Click **Save**

> ⚠️ After saving, the app restarts automatically with new settings.

### Step 9.3 — View Current Settings

```powershell
az webapp config appsettings list \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group"
```

---

## 10. PHASE 9 — DEPLOY AND VERIFY

### Step 10.1 — Trigger Your First Deployment

Push any change to trigger the pipeline:

```powershell
git add .
git commit -m "deploy: first production deployment"
git push origin main
```

### Step 10.2 — Monitor the GitHub Actions Run

1. Go to your GitHub repo → **Actions** tab
2. You'll see a workflow run in progress
3. Click it to see live logs for each step
4. Green checkmark = success, Red X = failure (click to see error)

### Step 10.3 — Verify the App Is Running

```powershell
# Stream live logs from Azure
az webapp log tail \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group"
```

Visit your app at: `https://myapp-uniquename-123.azurewebsites.net`

### Step 10.4 — Check App Status

```powershell
az webapp show \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --query "{name:name, state:state, hostNames:hostNames}" \
  --output table
```

---

## 11. PHASE 10 — CUSTOM DOMAIN (OPTIONAL)

> **Why?** Replace the ugly `.azurewebsites.net` URL with your own domain like `myapp.com`

### Step 11.1 — Prerequisites

- Own a domain name (buy from Namecheap, GoDaddy, Google Domains, etc.)
- Your app must be on **B1 or higher** plan (not Free F1)

### Step 11.2 — Add Custom Domain in Azure

```powershell
az webapp config hostname add \
  --webapp-name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --hostname "www.mydomain.com"
```

### Step 11.3 — Create DNS Records at Your Domain Provider

Azure will give you verification values. Add these at your domain registrar:

| Type | Name | Value |
|------|------|-------|
| CNAME | www | myapp-uniquename-123.azurewebsites.net |
| TXT | asuid.www | (the verification ID Azure gives you) |

Wait 10–60 minutes for DNS to propagate.

### Step 11.4 — Enable Free HTTPS/SSL Certificate

```powershell
az webapp config ssl bind \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --ssl-type SNI
```

Or in Azure Portal: App Service → **Custom domains** → **Add binding** → **App Service Managed Certificate** (free!)

---

## 12. PHASE 11 — MONITORING & LOGS

> **Why?** Once live, you need to watch for errors and performance issues.

### View Real-Time Logs

```powershell
# Stream live server logs
az webapp log tail \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group"
```

### Download Log Files

```powershell
az webapp log download \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --log-file mylogs.zip
```

### Enable Application Logging

```powershell
az webapp log config \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group" \
  --application-logging filesystem \
  --level information
```

### Restart the App

```powershell
az webapp restart \
  --name "myapp-uniquename-123" \
  --resource-group "myapp-resource-group"
```

### Scale Up (Upgrade Plan)

```powershell
az appservice plan update \
  --name "myapp-plan" \
  --resource-group "myapp-resource-group" \
  --sku B1
```

---

## 13. TROUBLESHOOTING COMMON ERRORS

### ❌ "Application Error" on Azure Website

**Cause:** App crash, missing dependency, wrong start command
**Fix:**
```powershell
# Check live logs
az webapp log tail --name "myapp-name" --resource-group "myapp-rg"
```
Look for the error message. Common fixes:
- Add `"start": "node app.js"` to `package.json` scripts
- Make sure all packages are in `dependencies`, not just `devDependencies`
- Check environment variables are set in Azure

---

### ❌ "EADDRINUSE: address already in use"

**Cause:** App trying to use a hardcoded port that's taken
**Fix:** Use `process.env.PORT`:
```javascript
const port = process.env.PORT || 3000;
server.listen(port);
```

---

### ❌ GitHub Actions Failing — "No publish profile"

**Cause:** Secret not added correctly
**Fix:**
1. Re-download publish profile from Azure Portal
2. Delete old GitHub secret
3. Add new secret with exact name `AZURE_WEBAPP_PUBLISH_PROFILE`

---

### ❌ "Module not found" After Deploy

**Cause:** Package in `devDependencies` instead of `dependencies`
**Fix:** Move it to `dependencies` in package.json:
```json
{
  "dependencies": {
    "express": "^4.18.0",
    "socket.io": "^4.7.0"
  }
}
```

---

### ❌ WebSockets Not Working (Socket.io)

**Cause:** Azure has WebSockets disabled by default
**Fix:**
```powershell
az webapp config set \
  --name "myapp-name" \
  --resource-group "myapp-rg" \
  --web-sockets-enabled true
```

---

### ❌ Git Push Rejected — "Updates were rejected"

**Cause:** Remote has changes your local doesn't have
**Fix:**
```powershell
git pull origin main --rebase
git push origin main
```

---

### ❌ OIDC / Federated Identity Error in GitHub Actions

**Cause:** Trying to use OIDC without proper Azure App Registration
**Fix:** Use publish profile authentication instead (as described in Phase 7)

---

## 14. CHECKLIST SUMMARY

Use this before every deployment:

### Pre-Deployment Checklist

- [ ] Git is initialized (`git init`)
- [ ] `.gitignore` exists and includes `node_modules/` and `.env`
- [ ] All code changes committed (`git status` shows clean)
- [ ] `package.json` has `"start"` script
- [ ] App uses `process.env.PORT` for port binding
- [ ] App runs locally without errors (`npm start`)
- [ ] No hardcoded secrets in code (use env variables)

### GitHub Checklist

- [ ] Repository created on GitHub
- [ ] Local repo linked to GitHub (`git remote -v`)
- [ ] Code pushed to main branch
- [ ] `AZURE_WEBAPP_PUBLISH_PROFILE` secret added to GitHub repo

### Azure Checklist

- [ ] Resource Group created
- [ ] App Service Plan created
- [ ] Web App created with correct runtime
- [ ] `"start"` command configured in App Service
- [ ] Environment variables set in App Configuration
- [ ] WebSockets enabled (if using Socket.io)
- [ ] App accessible at `.azurewebsites.net` URL

### GitHub Actions Checklist

- [ ] `.github/workflows/main_deploy.yml` file created
- [ ] `AZURE_WEBAPP_NAME` updated to your app name
- [ ] Workflow triggered and shows green checkmark
- [ ] Live URL responds correctly

---

## 📌 QUICK REFERENCE — MOST USED COMMANDS

```powershell
# === GIT ===
git init                          # Start tracking a project
git add .                         # Stage all changes
git commit -m "message"           # Save a snapshot
git push origin main              # Upload to GitHub
git pull origin main              # Download from GitHub
git status                        # See what changed
git log --oneline                 # See commit history

# === AZURE ===
az login                          # Sign in to Azure
az group create --name "rg" --location "eastus"
az webapp create --name "app" --resource-group "rg" --plan "plan" --runtime "NODE:20-lts"
az webapp config appsettings set --name "app" --resource-group "rg" --settings KEY=VALUE
az webapp restart --name "app" --resource-group "rg"
az webapp log tail --name "app" --resource-group "rg"

# === DEPLOYMENT FLOW ===
git add .
git commit -m "fix: describe what you changed"
git push origin main
# → GitHub Actions automatically deploys to Azure
```

---

## 🎓 WHAT YOU LEARNED

| Concept | What It Does |
|---------|-------------|
| **Git** | Tracks every change to your code like a history book |
| **GitHub** | Online backup + collaboration platform for your code |
| **GitHub Actions** | Automates building and deploying on every push |
| **Azure Resource Group** | A folder that organizes all Azure resources for one project |
| **Azure App Service** | Managed cloud server that runs your app 24/7 |
| **CI/CD Pipeline** | Automated system: push code → tests run → auto-deploy |
| **Environment Variables** | Store secrets (passwords, API keys) outside your code |
| **SSL/HTTPS** | Encrypts the connection between browser and server |
| **Custom Domain** | Your own URL instead of `.azurewebsites.net` |

---

*Guide created for RandomConnect project deployment — applicable to any Node.js, Python, or static web app.*
*Version: 1.0 | Last Updated: 2026-07-23*
