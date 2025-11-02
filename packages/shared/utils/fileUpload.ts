import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';

export interface FileUploadOptions {
  destination?: string;
  maxSize?: number;
  allowedTypes?: string[];
  fieldName?: string;
}

export class FileUploadService {
  private uploadDir: string;

  constructor(uploadDir: string = 'uploads') {
    this.uploadDir = uploadDir;
    this.ensureUploadDirExists();
  }

  private ensureUploadDirExists(): void {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  createMulterStorage(subDir?: string): multer.StorageEngine {
    const destination = subDir ? path.join(this.uploadDir, subDir) : this.uploadDir;

    if (!fs.existsSync(destination)) {
      fs.mkdirSync(destination, { recursive: true });
    }

    return multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, destination);
      },
      filename: (req, file, cb) => {
        const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
      },
    });
  }

  createUploadMiddleware(options: FileUploadOptions = {}): multer.Multer {
    const {
      destination,
      maxSize = 5 * 1024 * 1024, // 5MB default
      allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
    } = options;

    const storage = this.createMulterStorage(destination);

    return multer({
      storage,
      limits: {
        fileSize: maxSize,
      },
      fileFilter: (req, file, cb) => {
        if (allowedTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error(`File type ${file.mimetype} not allowed`));
        }
      },
    });
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error(`Error deleting file: ${error}`);
      throw error;
    }
  }

  getFileUrl(filename: string, subDir?: string): string {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    const filePath = subDir ? `${subDir}/${filename}` : filename;
    return `${baseUrl}/uploads/${filePath}`;
  }

  validateFileSize(size: number, maxSize: number): boolean {
    return size <= maxSize;
  }

  validateFileType(mimetype: string, allowedTypes: string[]): boolean {
    return allowedTypes.includes(mimetype);
  }

  getFileExtension(filename: string): string {
    return path.extname(filename).toLowerCase();
  }

  generateUniqueFilename(originalName: string): string {
    const ext = path.extname(originalName);
    return `${uuidv4()}${ext}`;
  }
}

export const fileUploadService = new FileUploadService();
