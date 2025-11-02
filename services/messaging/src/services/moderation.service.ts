import axios from 'axios';
import logger from '../utils/logger';

export class ModerationService {
  private bannedWords: Set<string>;
  private suspiciousPatterns: RegExp[];

  constructor() {
    this.bannedWords = new Set([
      // Add banned words here
      'spam', 'scam', 'fraud'
    ]);

    this.suspiciousPatterns = [
      /\b\d{16}\b/, // Credit card numbers
      /\b\d{3}-\d{2}-\d{4}\b/, // SSN
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i // Email addresses
    ];
  }

  async moderateContent(content: string): Promise<{
    blocked: boolean;
    filteredContent?: string;
    reasons?: string[];
  }> {
    const reasons: string[] = [];
    let filteredContent = content;

    // Check for banned words
    const lowerContent = content.toLowerCase();
    for (const word of this.bannedWords) {
      if (lowerContent.includes(word)) {
        reasons.push(`Contains banned word: ${word}`);
        filteredContent = filteredContent.replace(new RegExp(word, 'gi'), '***');
      }
    }

    // Check for suspicious patterns
    for (const pattern of this.suspiciousPatterns) {
      if (pattern.test(content)) {
        reasons.push('Contains sensitive information');
        filteredContent = filteredContent.replace(pattern, '[REDACTED]');
      }
    }

    // Check for excessive caps
    const capsRatio = (content.match(/[A-Z]/g) || []).length / content.length;
    if (capsRatio > 0.7 && content.length > 10) {
      reasons.push('Excessive use of capital letters');
    }

    // Check for repeated characters
    if (/(.)\1{5,}/.test(content)) {
      reasons.push('Excessive repeated characters');
    }

    // Use AI moderation if available
    const aiModeration = await this.aiModerate(content);
    if (aiModeration.flagged) {
      reasons.push(...aiModeration.reasons);
    }

    const blocked = reasons.length > 0 && reasons.some(r => 
      r.includes('banned word') || r.includes('sensitive information')
    );

    if (reasons.length > 0) {
      logger.warn(`Content moderation triggered: ${reasons.join(', ')}`);
    }

    return {
      blocked,
      filteredContent: blocked ? undefined : filteredContent,
      reasons: reasons.length > 0 ? reasons : undefined
    };
  }

  private async aiModerate(content: string): Promise<{
    flagged: boolean;
    reasons: string[];
  }> {
    // Mock AI moderation - would integrate with OpenAI Moderation API or similar
    try {
      // const response = await axios.post('https://api.openai.com/v1/moderations', {
      //   input: content
      // }, {
      //   headers: {
      //     'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      //     'Content-Type': 'application/json'
      //   }
      // });

      // return {
      //   flagged: response.data.results[0].flagged,
      //   reasons: Object.entries(response.data.results[0].categories)
      //     .filter(([_, value]) => value)
      //     .map(([key]) => key)
      // };

      return { flagged: false, reasons: [] };
    } catch (error) {
      logger.error('AI moderation failed:', error);
      return { flagged: false, reasons: [] };
    }
  }

  async reportMessage(data: {
    messageId: string;
    reportedBy: string;
    reason: string;
    description?: string;
  }) {
    logger.info(`Message reported: ${data.messageId} by ${data.reportedBy}`);

    // Store report in database
    return {
      reportId: `rep_${Date.now()}`,
      status: 'pending',
      createdAt: new Date()
    };
  }

  async reviewReport(reportId: string, action: 'approve' | 'reject', reviewedBy: string) {
    logger.info(`Report ${reportId} ${action}ed by ${reviewedBy}`);

    return {
      reportId,
      action,
      reviewedBy,
      reviewedAt: new Date()
    };
  }
}
