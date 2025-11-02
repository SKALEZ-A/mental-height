import zlib from 'zlib';
import { promisify } from 'util';

const gzip = promisify(zlib.gzip);
const gunzip = promisify(zlib.gunzip);
const deflate = promisify(zlib.deflate);
const inflate = promisify(zlib.inflate);
const brotliCompress = promisify(zlib.brotliCompress);
const brotliDecompress = promisify(zlib.brotliDecompress);

export class CompressionService {
  async compressGzip(data: string | Buffer): Promise<Buffer> {
    const input = typeof data === 'string' ? Buffer.from(data) : data;
    return await gzip(input);
  }

  async decompressGzip(data: Buffer): Promise<Buffer> {
    return await gunzip(data);
  }

  async compressDeflate(data: string | Buffer): Promise<Buffer> {
    const input = typeof data === 'string' ? Buffer.from(data) : data;
    return await deflate(input);
  }

  async decompressDeflate(data: Buffer): Promise<Buffer> {
    return await inflate(data);
  }

  async compressBrotli(data: string | Buffer): Promise<Buffer> {
    const input = typeof data === 'string' ? Buffer.from(data) : data;
    return await brotliCompress(input);
  }

  async decompressBrotli(data: Buffer): Promise<Buffer> {
    return await brotliDecompress(data);
  }

  async compressJSON(obj: any): Promise<Buffer> {
    const json = JSON.stringify(obj);
    return await this.compressGzip(json);
  }

  async decompressJSON<T>(data: Buffer): Promise<T> {
    const decompressed = await this.decompressGzip(data);
    return JSON.parse(decompressed.toString());
  }

  getCompressionRatio(original: Buffer, compressed: Buffer): number {
    return (1 - compressed.length / original.length) * 100;
  }

  async compressString(str: string, algorithm: 'gzip' | 'deflate' | 'brotli' = 'gzip'): Promise<string> {
    let compressed: Buffer;

    switch (algorithm) {
      case 'gzip':
        compressed = await this.compressGzip(str);
        break;
      case 'deflate':
        compressed = await this.compressDeflate(str);
        break;
      case 'brotli':
        compressed = await this.compressBrotli(str);
        break;
    }

    return compressed.toString('base64');
  }

  async decompressString(str: string, algorithm: 'gzip' | 'deflate' | 'brotli' = 'gzip'): Promise<string> {
    const buffer = Buffer.from(str, 'base64');
    let decompressed: Buffer;

    switch (algorithm) {
      case 'gzip':
        decompressed = await this.decompressGzip(buffer);
        break;
      case 'deflate':
        decompressed = await this.decompressDeflate(buffer);
        break;
      case 'brotli':
        decompressed = await this.decompressBrotli(buffer);
        break;
    }

    return decompressed.toString();
  }
}

export const compressionService = new CompressionService();
