import { Request } from 'express';

export class IPService {
  getClientIP(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }
    
    if (Array.isArray(forwarded)) {
      return forwarded[0];
    }
    
    return req.socket.remoteAddress || 'unknown';
  }

  isPrivateIP(ip: string): boolean {
    const parts = ip.split('.').map(Number);
    
    if (parts.length !== 4) return false;
    
    if (parts[0] === 10) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 127) return true;
    
    return false;
  }

  isValidIPv4(ip: string): boolean {
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
    
    if (!ipv4Regex.test(ip)) return false;
    
    const parts = ip.split('.').map(Number);
    return parts.every(part => part >= 0 && part <= 255);
  }

  isValidIPv6(ip: string): boolean {
    const ipv6Regex = /^([\da-f]{1,4}:){7}[\da-f]{1,4}$/i;
    return ipv6Regex.test(ip);
  }

  normalizeIP(ip: string): string {
    if (ip.startsWith('::ffff:')) {
      return ip.substring(7);
    }
    return ip;
  }

  maskIP(ip: string, visibleOctets: number = 2): string {
    const parts = ip.split('.');
    
    if (parts.length !== 4) return ip;
    
    const masked = parts.map((part, index) => {
      return index < visibleOctets ? part : 'xxx';
    });
    
    return masked.join('.');
  }

  getIPRange(ip: string, cidr: number): { start: string; end: string } {
    const parts = ip.split('.').map(Number);
    const ipNum = (parts[0] << 24) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
    
    const mask = -1 << (32 - cidr);
    const startNum = ipNum & mask;
    const endNum = startNum + ~mask;
    
    const start = [
      (startNum >>> 24) & 255,
      (startNum >>> 16) & 255,
      (startNum >>> 8) & 255,
      startNum & 255,
    ].join('.');
    
    const end = [
      (endNum >>> 24) & 255,
      (endNum >>> 16) & 255,
      (endNum >>> 8) & 255,
      endNum & 255,
    ].join('.');
    
    return { start, end };
  }
}

export const ipService = new IPService();
