export class Base64Service {
  encode(data: string): string {
    return Buffer.from(data).toString('base64');
  }

  decode(encoded: string): string {
    return Buffer.from(encoded, 'base64').toString('utf-8');
  }

  encodeURL(data: string): string {
    return Buffer.from(data)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  decodeURL(encoded: string): string {
    let base64 = encoded
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    
    while (base64.length % 4) {
      base64 += '=';
    }
    
    return Buffer.from(base64, 'base64').toString('utf-8');
  }

  encodeJSON(obj: any): string {
    const json = JSON.stringify(obj);
    return this.encode(json);
  }

  decodeJSON<T>(encoded: string): T {
    const json = this.decode(encoded);
    return JSON.parse(json);
  }

  isValidBase64(str: string): boolean {
    try {
      return Buffer.from(str, 'base64').toString('base64') === str;
    } catch {
      return false;
    }
  }

  encodeImage(buffer: Buffer, mimeType: string): string {
    const base64 = buffer.toString('base64');
    return `data:${mimeType};base64,${base64}`;
  }

  decodeImage(dataURL: string): { buffer: Buffer; mimeType: string } | null {
    const matches = dataURL.match(/^data:([^;]+);base64,(.+)$/);
    
    if (!matches) return null;
    
    return {
      mimeType: matches[1],
      buffer: Buffer.from(matches[2], 'base64'),
    };
  }
}

export const base64Service = new Base64Service();
