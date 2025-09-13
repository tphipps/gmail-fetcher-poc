import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import chalk from 'chalk';
import { GmailService } from './gmail-service.js';
import { config, validateConfig } from './config.js';
import fs from 'fs/promises';
import path from 'path';

export class CLI {
  constructor() {
    this.gmailService = new GmailService();
  }

  async run() {
    const argv = yargs(hideBin(process.argv))
      .command('auth', 'Authenticate with Gmail API', {}, (argv) => this.handleAuth())
      .command('retrieve', 'Retrieve emails from Gmail', {
        'max-emails': {
          alias: 'm',
          type: 'number',
          description: 'Maximum number of emails to retrieve',
          default: config.app.maxEmails
        },
        'date-from': {
          alias: 'f',
          type: 'string',
          description: 'Start date (YYYY-MM-DD format)',
          default: config.app.dateFrom
        },
        'date-to': {
          alias: 't',
          type: 'string',
          description: 'End date (YYYY-MM-DD format)',
          default: config.app.dateTo
        },
        'offset': {
          alias: 'o',
          type: 'number',
          description: 'Number of emails to skip (for pagination)',
          default: config.app.offset
        },
        'output-dir': {
          alias: 'd',
          type: 'string',
          description: 'Output directory for email files',
          default: config.app.outputDirectory
        }
      }, (argv) => this.handleRetrieve(argv))
      .command('token <code>', 'Exchange authorization code for tokens', {
        code: {
          type: 'string',
          description: 'Authorization code from OAuth flow'
        }
      }, (argv) => this.handleTokenExchange(argv))
      .demandCommand(1, 'You must specify a command')
      .help()
      .argv;
  }

  async handleAuth() {
    console.log(chalk.blue('🔐 Gmail API Authentication'));
    console.log(chalk.yellow('Setting up OAuth2 authentication...'));

    const configErrors = validateConfig();
    if (configErrors.length > 0) {
      console.error(chalk.red('❌ Configuration errors:'));
      configErrors.forEach(error => console.error(chalk.red(`  - ${error}`)));
      console.log(chalk.yellow('\nPlease check your .env file and ensure all required values are set.'));
      return;
    }

    const authUrl = this.gmailService.generateAuthUrl();
    
    console.log(chalk.green('\n✅ Authentication URL generated successfully!'));
    console.log(chalk.white('\n📋 Follow these steps:'));
    console.log(chalk.white('1. Open the following URL in your browser:'));
    console.log(chalk.cyan(`\n${authUrl}\n`));
    console.log(chalk.white('2. Sign in with your Gmail account'));
    console.log(chalk.white('3. Grant the requested permissions'));
    console.log(chalk.white('4. Copy the authorization code from the redirect URL'));
    console.log(chalk.white('5. Run the following command with your code:'));
    console.log(chalk.green('\n   npm start token YOUR_AUTH_CODE_HERE\n'));
  }

  async handleTokenExchange(argv) {
    console.log(chalk.blue('🔑 Exchanging authorization code for tokens...'));
    
    try {
      const tokens = await this.gmailService.getTokenFromCode(argv.code);
      
      console.log(chalk.green('✅ Tokens obtained successfully!'));
      console.log(chalk.yellow('\n📝 Add these tokens to your .env file:'));
      console.log(chalk.white(`GOOGLE_ACCESS_TOKEN=${tokens.access_token}`));
      console.log(chalk.white(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`));
      
      console.log(chalk.blue('\n🚀 You can now run email retrieval with:'));
      console.log(chalk.green('   npm start retrieve\n'));
      
    } catch (error) {
      console.error(chalk.red('❌ Failed to exchange tokens:'), error.message);
    }
  }

  async handleRetrieve(argv) {
    console.log(chalk.blue('📧 Starting Gmail email retrieval...'));
    
    const configErrors = validateConfig();
    if (configErrors.length > 0) {
      console.error(chalk.red('❌ Configuration errors:'));
      configErrors.forEach(error => console.error(chalk.red(`  - ${error}`)));
      return;
    }

    if (!config.google.accessToken || !config.google.refreshToken) {
      console.error(chalk.red('❌ No authentication tokens found.'));
      console.log(chalk.yellow('Please run authentication first:'));
      console.log(chalk.green('   npm start auth\n'));
      return;
    }

    try {
      // Build search query
      const query = this.gmailService.buildQuery(argv.dateFrom, argv.dateTo);
      console.log(chalk.white(`🔍 Search query: ${query || '(all emails)'}`));
      console.log(chalk.white(`📊 Max emails: ${argv.maxEmails}, Offset: ${argv.offset}`));
      console.log(chalk.white(`📁 Output directory: ${argv.outputDir}`));

      // List messages
      console.log(chalk.yellow('\n📋 Fetching email list...'));
      const messages = await this.gmailService.listMessages(query, argv.maxEmails + argv.offset);
      
      if (!messages || messages.length === 0) {
        console.log(chalk.yellow('📭 No emails found matching the criteria.'));
        return;
      }

      // Apply offset and limit
      const messagesToProcess = messages.slice(argv.offset, argv.offset + argv.maxEmails);
      console.log(chalk.green(`✅ Found ${messages.length} total emails, processing ${messagesToProcess.length} emails`));

      // Create output directory
      await fs.mkdir(argv.outputDir, { recursive: true });

      // Process each email
      let processedCount = 0;
      for (const message of messagesToProcess) {
        try {
          console.log(chalk.blue(`📨 Processing email ${processedCount + 1}/${messagesToProcess.length}...`));
          
          const fullMessage = await this.gmailService.getMessage(message.id);
          const emailData = this.gmailService.extractEmailData(fullMessage);
          const filepath = await this.gmailService.saveEmailToFile(emailData, argv.outputDir);
          
          console.log(chalk.green(`  ✅ Saved: ${path.basename(filepath)}`));
          processedCount++;
          
        } catch (error) {
          console.error(chalk.red(`  ❌ Failed to process email ${message.id}: ${error.message}`));
        }
      }

      console.log(chalk.green(`\n🎉 Successfully processed ${processedCount} emails!`));
      console.log(chalk.white(`📁 Files saved to: ${path.resolve(argv.outputDir)}`));

    } catch (error) {
      console.error(chalk.red('❌ Error during email retrieval:'), error.message);
    }
  }
}