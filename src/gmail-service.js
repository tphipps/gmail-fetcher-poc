import { google } from 'googleapis';
import fs from 'fs/promises';
import path from 'path';
import { config } from './config.js';

export class GmailService {
  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      config.google.clientId,
      config.google.clientSecret,
      config.google.redirectUri
    );

    if (config.google.accessToken && config.google.refreshToken) {
      this.oauth2Client.setCredentials({
        access_token: config.google.accessToken,
        refresh_token: config.google.refreshToken,
      });
    }

    this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  generateAuthUrl() {
    const scopes = [
      'https://www.googleapis.com/auth/gmail.readonly',
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
    });
  }

  async getTokenFromCode(code) {
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);
    return tokens;
  }

  async listMessages(query, maxResults = 100) {
    try {
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults,
      });
      
      return response.data.messages || [];
    } catch (error) {
      throw new Error(`Failed to list messages: ${error.message}`);
    }
  }

  async getMessage(messageId) {
    try {
      const response = await this.gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full',
      });
      
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get message ${messageId}: ${error.message}`);
    }
  }

  buildQuery(dateFrom, dateTo) {
    let query = '';
    
    if (dateFrom) {
      query += `after:${dateFrom} `;
    }
    
    if (dateTo) {
      query += `before:${dateTo} `;
    }
    
    return query.trim();
  }

  extractEmailData(message) {
    const headers = message.payload.headers;
    const getHeader = (name) => headers.find(h => h.name.toLowerCase() === name.toLowerCase())?.value || '';

    const emailData = {
      id: message.id,
      threadId: message.threadId,
      subject: getHeader('Subject'),
      from: getHeader('From'),
      to: getHeader('To'),
      cc: getHeader('Cc'),
      bcc: getHeader('Bcc'),
      date: getHeader('Date'),
      messageId: getHeader('Message-ID'),
      body: this.extractBody(message.payload),
    };

    return emailData;
  }

  extractBody(payload) {
    let body = '';

    if (payload.body && payload.body.data) {
      body = Buffer.from(payload.body.data, 'base64').toString('utf-8');
    } else if (payload.parts) {
      for (const part of payload.parts) {
        if (part.mimeType === 'text/plain' && part.body && part.body.data) {
          body = Buffer.from(part.body.data, 'base64').toString('utf-8');
          break;
        } else if (part.mimeType === 'text/html' && part.body && part.body.data && !body) {
          // Fallback to HTML if no plain text found
          body = Buffer.from(part.body.data, 'base64').toString('utf-8');
        } else if (part.parts) {
          // Recursively search in nested parts
          const nestedBody = this.extractBody(part);
          if (nestedBody) {
            body = nestedBody;
            break;
          }
        }
      }
    }

    return body;
  }

  async saveEmailToFile(emailData, outputDir) {
    await fs.mkdir(outputDir, { recursive: true });

    const safeSubject = emailData.subject
      .replace(/[<>:"/\\|?*]/g, '_')
      .substring(0, 50);
    
    const timestamp = new Date(emailData.date).toISOString().split('T')[0];
    const filename = `${timestamp}_${emailData.id}_${safeSubject}.txt`;
    const filepath = path.join(outputDir, filename);

    const content = `Subject: ${emailData.subject}
From: ${emailData.from}
To: ${emailData.to}
CC: ${emailData.cc}
BCC: ${emailData.bcc}
Date: ${emailData.date}
Message-ID: ${emailData.messageId}
Thread-ID: ${emailData.threadId}
Gmail-ID: ${emailData.id}

--- EMAIL BODY ---

${emailData.body}
`;

    await fs.writeFile(filepath, content, 'utf-8');
    return filepath;
  }
}