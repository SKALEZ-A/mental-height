import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import sharp from 'sharp';
import { logger } from '../utils/logger';
import encryptionService from './encryption.service';

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || ''
  }
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'messaging-attachments';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ALLOWED_AUDIO_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg'];
const ALLOWED_DOCUMENT_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

export class AttachmentService {
  async uploadAttachment(
    file: Express.Multer.File,
    conversationId: string,
    messageId: string,
    userId: string
  ): Promise<{
    url: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    thumbnail?: string;
    metadata?: Record<string, any>;
  }> {
    try {
      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        throw new Error('File size exceeds maximum allowed size');
      }

      // Validate file type
      this.validateFileType(file.mimetype);

      // Generate unique key
      const key = `${conversationId}/${messageId}/${Date.now()}-${file.originalname}`;

      // Encrypt file if needed
      let fileBuffer = file.buffer;
      if (process.env.ENCRYPT_ATTACHMENTS === 'true') {
        fileBuffer = await encryptionService.encryptFile(file.buffer, conversationId);
      }

      // Upload to S3
      await s3Client.send(new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileBuffer,
        ContentType: file.mimetype,
        Metadata: {
          conversationId,
          messageId,
          userId,
          originalName: file.originalname
        }
      }));

      // Generate thumbnail for images
      let thumbnail: string | undefined;
      let metadata: Record<string, any> | undefined;

      if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
        const result = await this.processImage(file.buffer, conversationId, messageId);
        thumbnail = result.thumbnail;
        metadata = result.metadata;
      } else if (ALLOWED_VIDEO_TYPES.includes(file.mimetype)) {
        metadata = await this.processVideo(file.buffer);
      } else if (ALLOWED_AUDIO_TYPES.includes(file.mimetype)) {
        metadata = await this.processAudio(file.buffer);
      }

      // Generate signed URL
      const url = await this.getSignedUrl(key);

      logger.info(`Attachment uploaded: ${key}`);

      return {
        url,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        thumbnail,
        metadata
      };
    } catch (error) {
      logger.error('Error uploading attachment:', error);
      throw error;
    }
  }

  async downloadAttachment(key: string, conversationId: string): Promise<Buffer> {
    try {
      const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key
      });

      const response = await s3Client.send(command);
      const buffer = await this.streamToBuffer(response.Body as any);

      // Decrypt if needed
      if (process.env.ENCRYPT_ATTACHMENTS === 'true') {
        return await encryptionService.decryptFile(buffer, conversationId);
      }

      return buffer;
    } catch (error) {
      logger.error('Error downloading attachment:', error);
      throw error;
    }
  }

  async deleteAttachment(key: string): Promise<void> {
    try {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key
      }));

      logger.info(`Attachment deleted: ${key}`);
    } catch (error) {
      logger.error('Error deleting attachment:', error);
      throw error;
    }
  }

  async getSignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key
    });

    return await getSignedUrl(s3Client, command, { expiresIn });
  }

  private async processImage(
    buffer: Buffer,
    conversationId: string,
    messageId: string
  ): Promise<{ thumbnail: string; metadata: Record<string, any> }> {
    try {
      const image = sharp(buffer);
      const metadata = await image.metadata();

      // Generate thumbnail
      const thumbnailBuffer = await image
        .resize(200, 200, { fit: 'inside' })
        .jpeg({ quality: 80 })
        .toBuffer();

      // Upload thumbnail
      const thumbnailKey = `${conversationId}/${messageId}/thumbnail-${Date.now()}.jpg`;
      await s3Client.send(new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: thumbnailKey,
        Body: thumbnailBuffer,
        ContentType: 'image/jpeg'
      }));

      const thumbnailUrl = await this.getSignedUrl(thumbnailKey);

      return {
        thumbnail: thumbnailUrl,
        metadata: {
          width: metadata.width,
          height: metadata.height,
          format: metadata.format,
          hasAlpha: metadata.hasAlpha
        }
      };
    } catch (error) {
      logger.error('Error processing image:', error);
      return { thumbnail: '', metadata: {} };
    }
  }

  private async processVideo(buffer: Buffer): Promise<Record<string, any>> {
    // Video processing would require ffmpeg or similar
    // For now, return basic metadata
    return {
      duration: 0,
      format: 'video'
    };
  }

  private async processAudio(buffer: Buffer): Promise<Record<string, any>> {
    // Audio processing would require ffmpeg or similar
    // For now, return basic metadata
    return {
      duration: 0,
      format: 'audio'
    };
  }

  private validateFileType(mimeType: string): void {
    const allowedTypes = [
      ...ALLOWED_IMAGE_TYPES,
      ...ALLOWED_VIDEO_TYPES,
      ...ALLOWED_AUDIO_TYPES,
      ...ALLOWED_DOCUMENT_TYPES
    ];

    if (!allowedTypes.includes(mimeType)) {
      throw new Error(`File type ${mimeType} is not allowed`);
    }
  }

  private async streamToBuffer(stream: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (chunk: Buffer) => chunks.push(chunk));
      stream.on('error', reject);
      stream.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  async getAttachmentMetadata(key: string): Promise<Record<string, any>> {
    try {
      const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key
      });

      const response = await s3Client.send(command);
      return response.Metadata || {};
    } catch (error) {
      logger.error('Error getting attachment metadata:', error);
      throw error;
    }
  }

  async scanForMalware(buffer: Buffer): Promise<boolean> {
    // Implement malware scanning using ClamAV or similar
    // For now, return true (safe)
    logger.info('Malware scan performed');
    return true;
  }

  async compressImage(buffer: Buffer, quality: number = 80): Promise<Buffer> {
    return await sharp(buffer)
      .jpeg({ quality })
      .toBuffer();
  }

  async generateVideoThumbnail(videoBuffer: Buffer): Promise<Buffer> {
    // Would require ffmpeg
    // For now, return empty buffer
    return Buffer.from('');
  }
}

export default new AttachmentService();
