export interface StorageConfig {
  provider: 'local' | 's3' | 'gcs' | 'azure';
  local?: {
    uploadDir: string;
    publicUrl: string;
  };
  s3?: {
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
    publicUrl?: string;
  };
  gcs?: {
    projectId: string;
    bucket: string;
    keyFilename: string;
    publicUrl?: string;
  };
  azure?: {
    accountName: string;
    accountKey: string;
    containerName: string;
    publicUrl?: string;
  };
  maxFileSize: number;
  allowedMimeTypes: string[];
  imageOptimization?: {
    enabled: boolean;
    quality: number;
    maxWidth: number;
    maxHeight: number;
  };
}

export const storageConfig: StorageConfig = {
  provider: (process.env.STORAGE_PROVIDER as any) || 'local',
  local: {
    uploadDir: process.env.UPLOAD_DIR || './uploads',
    publicUrl: process.env.PUBLIC_URL || 'http://localhost:3000/uploads'
  },
  s3: {
    region: process.env.AWS_REGION || 'us-east-1',
    bucket: process.env.S3_BUCKET || '',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    publicUrl: process.env.S3_PUBLIC_URL
  },
  gcs: {
    projectId: process.env.GCS_PROJECT_ID || '',
    bucket: process.env.GCS_BUCKET || '',
    keyFilename: process.env.GCS_KEY_FILENAME || '',
    publicUrl: process.env.GCS_PUBLIC_URL
  },
  azure: {
    accountName: process.env.AZURE_STORAGE_ACCOUNT || '',
    accountKey: process.env.AZURE_STORAGE_KEY || '',
    containerName: process.env.AZURE_CONTAINER || '',
    publicUrl: process.env.AZURE_PUBLIC_URL
  },
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ],
  imageOptimization: {
    enabled: process.env.IMAGE_OPTIMIZATION === 'true',
    quality: parseInt(process.env.IMAGE_QUALITY || '80'),
    maxWidth: parseInt(process.env.IMAGE_MAX_WIDTH || '2000'),
    maxHeight: parseInt(process.env.IMAGE_MAX_HEIGHT || '2000')
  }
};

export function validateStorageConfig(): void {
  const { provider } = storageConfig;

  switch (provider) {
    case 's3':
      if (!storageConfig.s3?.bucket || !storageConfig.s3?.accessKeyId) {
        throw new Error('S3 configuration is incomplete');
      }
      break;
    case 'gcs':
      if (!storageConfig.gcs?.bucket || !storageConfig.gcs?.projectId) {
        throw new Error('GCS configuration is incomplete');
      }
      break;
    case 'azure':
      if (!storageConfig.azure?.accountName || !storageConfig.azure?.accountKey) {
        throw new Error('Azure Storage configuration is incomplete');
      }
      break;
  }
}
