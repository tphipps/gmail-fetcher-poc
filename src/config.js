import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/oauth2callback',
    accessToken: process.env.GOOGLE_ACCESS_TOKEN,
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
  },
  app: {
    outputDirectory: process.env.OUTPUT_DIRECTORY || './emails',
    maxEmails: parseInt(process.env.MAX_EMAILS) || 50,
    dateFrom: process.env.DATE_FROM,
    dateTo: process.env.DATE_TO,
    offset: parseInt(process.env.OFFSET) || 0,
  }
};

export function validateConfig() {
  const errors = [];
  
  if (!config.google.clientId) {
    errors.push('GOOGLE_CLIENT_ID is required');
  }
  
  if (!config.google.clientSecret) {
    errors.push('GOOGLE_CLIENT_SECRET is required');
  }
  
  return errors;
}