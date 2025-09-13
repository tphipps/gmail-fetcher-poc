# Gmail Email Retriever CLI

A Node.js command-line application for retrieving emails from Gmail using the official Gmail API. This tool allows you to download email metadata and content within specified date ranges and save them as individual text files.

## Features

- 🔐 Secure OAuth2 authentication with Gmail API
- 📅 Configurable date range filtering
- 🔢 Maximum email limit with offset support for pagination
- 📁 Saves emails as individual text files with metadata
- 🚫 Skips attachments (metadata and body only)
- ⚙️ Environment-based configuration
- 🎨 Colored CLI output with progress indicators

## Prerequisites

- Node.js 16+ installed
- A Google Cloud Project with Gmail API enabled
- OAuth2 client credentials from Google Cloud Console

## Installation

1. Clone or download this project
2. Install dependencies:
```bash
npm install
```

3. Copy the environment template:
```bash
cp .env.example .env
```

## Gmail API Setup

### Step 1: Create a Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Gmail API:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Gmail API"
   - Click on it and press "Enable"

### Step 2: Create OAuth2 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. If prompted, configure the OAuth consent screen:
   - Choose "External" for user type
   - Fill in the required application information
   - Add your email as a test user
   - Add the scope: `https://www.googleapis.com/auth/gmail.readonly`
4. For the OAuth client ID:
   - Choose "Desktop application" as the application type
   - Give it a name (e.g., "Gmail Email Retriever")
   - Click "Create"

### Step 3: Configure Environment Variables

1. Download the OAuth2 credentials JSON file from Google Cloud Console
2. Update your `.env` file with the credentials:

```env
GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth2callback

# These will be populated after authentication
GOOGLE_ACCESS_TOKEN=
GOOGLE_REFRESH_TOKEN=

# Application Settings (optional - can be overridden via CLI)
OUTPUT_DIRECTORY=./emails
MAX_EMAILS=50
DATE_FROM=2024-01-01
DATE_TO=2024-12-31
OFFSET=0
```

### Step 4: Authenticate with Gmail

1. Run the authentication command:
```bash
npm start auth
```

2. Follow the URL provided in the terminal
3. Sign in with your Gmail account
4. Grant the requested permissions
5. Copy the authorization code from the redirect URL
6. Exchange the code for tokens:
```bash
npm start token YOUR_AUTH_CODE_HERE
```

7. Update your `.env` file with the access and refresh tokens provided

## Usage

### Basic Email Retrieval

Retrieve emails with default settings:
```bash
npm start retrieve
```

### Advanced Options

Retrieve emails with custom parameters:
```bash
npm start retrieve --max-emails 100 --date-from 2024-01-01 --date-to 2024-03-31 --offset 50 --output-dir ./my-emails
```

### Command Options

- `--max-emails` / `-m`: Maximum number of emails to retrieve (default: 50)
- `--date-from` / `-f`: Start date in YYYY-MM-DD format
- `--date-to` / `-t`: End date in YYYY-MM-DD format  
- `--offset` / `-o`: Number of emails to skip for pagination (default: 0)
- `--output-dir` / `-d`: Directory to save email files (default: ./emails)

### Pagination Example

To retrieve emails in batches:
```bash
# First 50 emails
npm start retrieve --max-emails 50 --offset 0

# Next 50 emails  
npm start retrieve --max-emails 50 --offset 50

# Next 50 emails
npm start retrieve --max-emails 50 --offset 100
```

## Output Format

Each email is saved as a text file with the following naming pattern:
```
YYYY-MM-DD_EMAIL-ID_SUBJECT-PREVIEW.txt
```

The file contains:
- Email metadata (Subject, From, To, CC, BCC, Date, etc.)
- Full email body (plain text preferred, HTML as fallback)
- Gmail-specific identifiers (Thread ID, Message ID)

## File Structure

```
gmail-email-retriever/
├── src/
│   ├── cli.js           # Command-line interface
│   ├── config.js        # Configuration management
│   └── gmail-service.js # Gmail API interactions
├── emails/              # Default output directory
├── .env                 # Environment configuration
├── .env.example         # Environment template
├── index.js             # Main entry point
├── package.json         # Node.js dependencies
└── README.md           # This file
```

## Troubleshooting

### Authentication Issues

- Ensure your OAuth2 credentials are correctly set in `.env`
- Check that the Gmail API is enabled in your Google Cloud project
- Verify your test user is added in the OAuth consent screen

### API Limits

- Gmail API has usage quotas - check the [Gmail API Usage Limits](https://developers.google.com/gmail/api/reference/quota)
- If you hit rate limits, try reducing the batch size or adding delays

### Token Refresh

- Refresh tokens automatically refresh access tokens
- If you encounter authentication errors, try re-running the auth flow

## Security Notes

- Keep your `.env` file secure and never commit it to version control
- The application only requests read-only access to Gmail
- Tokens are stored locally and not transmitted anywhere except to Google's APIs

## License

MIT License - feel free to modify and distribute as needed.
