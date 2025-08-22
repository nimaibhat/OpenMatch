# OpenMatch Setup Guide 🚀

This guide will walk you through setting up the complete OpenMatch project on your local machine.

## Prerequisites

Before you begin, make sure you have the following installed:

- **Python 3.8+** - [Download Python](https://www.python.org/downloads/)
- **Node.js 16+** - [Download Node.js](https://nodejs.org/)
- **PostgreSQL 12+** - [Download PostgreSQL](https://www.postgresql.org/download/)
- **Git** - [Download Git](https://git-scm.com/)

## Step 1: Clone and Setup Project

```bash
# Clone the repository
git clone <your-repo-url>
cd OpenMatch

# Create virtual environment for Python
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate
```

## Step 2: Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Create environment file
# Copy the example and fill in your values
cp .env.example .env
```

### Environment Configuration

Edit the `.env` file with your configuration:

```env
# Flask Configuration
FLASK_ENV=development
FLASK_SECRET_KEY=your-super-secret-key-change-in-production

# Database Configuration
DATABASE_URL=postgresql://username:password@localhost/openmatch

# GitHub API Configuration
GITHUB_TOKEN=your_github_personal_access_token
```

### GitHub Personal Access Token

1. Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
2. Click "Generate new token (classic)"
3. Select scopes: `public_repo`, `read:user`, `read:email`
4. Copy the token and add it to your `.env` file

### DB Setup

```bash
# Create database (postgres)
psql -U postgres -c "CREATE DATABASE openmatch;"

# Initialize database with tables and sample data
python init_db.py
```

## Frontend Setup

```bash
# go to frontend
cd ../frontend

# Install Node.js dependencies
npm install

# Start development server
npm start
```

```bash
# in seperate terminal start backend
cd backend

# start venv
source venv/bin/activate

# start flask
python app.py
```

## API Endpoints

### Authentication
- `POST /api/auth/github` - GitHub authentication

### Issue Matching
- `POST /api/match` - Get personalized issue recommendations
- `GET /api/search` - Search for issues

### User Management
- `GET /api/user/{id}/profile` - Get user profile
- `PUT /api/user/{id}/skills` - Update user skills

### Data Collection
- `POST /api/collect/github` - Collect GitHub data
- `POST /api/ml/train` - Train ML model
