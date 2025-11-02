import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

export interface ImageProcessingOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'jpeg' | 'png' | 'webp';
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

export class ImageProcessor {
  async resize(
    inputPath: string,
    outputPath: string,
    options: ImageProcessingOptions
  ): Promise<void> {
    try {
      let image = sharp(inputPath);

      if (options.width || options.height) {
        image = image.resize(options.width, options.height, {
          fit: options.fit || 'cover',
        });
      }

      if (options.format) {
        image = image.toFormat(options.format, {
          quality: options.quality || 80,
        });
      }

      await image.toFile(outputPath);
    } catch (error) {
      console.error('Image processing error:', error);
      throw error;
    }
  }

  async createThumbnail(
    inputPath: string,
    outputPath: string,
    size: number = 200
  ): Promise<void> {
    await this.resize(inputPath, outputPath, {
      width: size,
      height: size,
      fit: 'cover',
      quality: 80,
    });
  }

  async compress(inputPath: string, outputPath: string, quality: number = 80): Promise<void> {
    await sharp(inputPath)
      .jpeg({ quality })
      .toFile(outputPath);
  }

  async convertFormat(
    inputPath: string,
    outputPath: string,
    format: 'jpeg' | 'png' | 'webp'
  ): Promise<void> {
    await sharp(inputPath)
      .toFormat(format)
      .toFile(outputPath);
  }

  async getMetadata(imagePath: string): Promise<sharp.Metadata> {
    return await sharp(imagePath).metadata();
  }

  async crop(
    inputPath: string,
    outputPath: string,
    left: number,
    top: number,
    width: number,
    height: number
  ): Promise<void> {
    await sharp(inputPath)
      .extract({ left, top, width, height })
      .toFile(outputPath);
  }

  async addWatermark(
    inputPath: string,
    watermarkPath: string,
    outputPath: string,
    position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center' = 'bottom-right'
  ): Promise<void> {
    const image = sharp(inputPath);
    const metadata = await image.metadata();
    const watermark = await sharp(watermarkPath)
      .resize({ width: Math.floor((metadata.width || 0) * 0.2) })
      .toBuffer();

    const gravity = this.getGravity(position);

    await image
      .composite([{ input: watermark, gravity }])
      .toFile(outputPath);
  }

  private getGravity(position: string): string {
    const gravityMap: Record<string, string> = {
      'top-left': 'northwest',
      'top-right': 'northeast',
      'bottom-left': 'southwest',
      'bottom-right': 'southeast',
      'center': 'center',
    };
    return gravityMap[position] || 'southeast';
  }

  async generateResponsiveImages(
    inputPath: string,
    outputDir: string,
    sizes: number[] = [320, 640, 1024, 1920]
  ): Promise<string[]> {
    const outputPaths: string[] = [];
    const ext = path.extname(inputPath);
    const basename = path.basename(inputPath, ext);

    for (const size of sizes) {
      const outputPath = path.join(outputDir, `${basename}-${size}w${ext}`);
      await this.resize(inputPath, outputPath, { width: size });
      outputPaths.push(outputPath);
    }

    return outputPaths;
  }
}

export const imageProcessor = new ImageProcessor();
