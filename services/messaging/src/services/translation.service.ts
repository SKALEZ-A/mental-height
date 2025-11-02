import axios from 'axios';
import { ApiError } from '../utils/errors';
import logger from '../utils/logger';

export class TranslationService {
  private apiKey: string;
  private apiUrl: string;

  constructor() {
    this.apiKey = process.env.TRANSLATION_API_KEY || '';
    this.apiUrl = 'https://translation.googleapis.com/language/translate/v2';
  }

  async translateMessage(data: {
    messageId: string;
    targetLanguage: string;
    userId: string;
  }) {
    // Mock message content - would fetch from database
    const messageContent = 'Hello, how are you?';

    try {
      const translation = await this.translate(messageContent, data.targetLanguage);

      logger.info(`Message translated to ${data.targetLanguage}`);

      return {
        messageId: data.messageId,
        originalContent: messageContent,
        translatedContent: translation,
        targetLanguage: data.targetLanguage
      };
    } catch (error) {
      logger.error('Translation failed:', error);
      throw new ApiError(500, 'Translation failed');
    }
  }

  async translate(text: string, targetLanguage: string): Promise<string> {
    if (!this.apiKey) {
      // Return mock translation if no API key
      return `[${targetLanguage}] ${text}`;
    }

    try {
      const response = await axios.post(
        this.apiUrl,
        {
          q: text,
          target: targetLanguage,
          format: 'text'
        },
        {
          params: { key: this.apiKey }
        }
      );

      return response.data.data.translations[0].translatedText;
    } catch (error: any) {
      logger.error('Google Translate API error:', error);
      throw new ApiError(500, 'Translation service unavailable');
    }
  }

  async detectLanguage(text: string): Promise<string> {
    if (!this.apiKey) {
      return 'en';
    }

    try {
      const response = await axios.post(
        'https://translation.googleapis.com/language/translate/v2/detect',
        { q: text },
        {
          params: { key: this.apiKey }
        }
      );

      return response.data.data.detections[0][0].language;
    } catch (error) {
      logger.error('Language detection failed:', error);
      return 'en';
    }
  }

  async getSupportedLanguages(): Promise<Array<{ code: string; name: string }>> {
    return [
      { code: 'en', name: 'English' },
      { code: 'es', name: 'Spanish' },
      { code: 'fr', name: 'French' },
      { code: 'de', name: 'German' },
      { code: 'it', name: 'Italian' },
      { code: 'pt', name: 'Portuguese' },
      { code: 'ru', name: 'Russian' },
      { code: 'zh', name: 'Chinese' },
      { code: 'ja', name: 'Japanese' },
      { code: 'ko', name: 'Korean' },
      { code: 'ar', name: 'Arabic' },
      { code: 'hi', name: 'Hindi' }
    ];
  }
}
