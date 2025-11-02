export interface JWTConfig {
  secret: string;
  accessTokenExpiry: string;
  refreshTokenExpiry: string;
  issuer: string;
  audience: string;
  algorithm: 'HS256' | 'HS384' | 'HS512' | 'RS256' | 'RS384' | 'RS512';
}

export const jwtConfig: JWTConfig = {
  secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  issuer: process.env.JWT_ISSUER || 'local-service-exchange',
  audience: process.env.JWT_AUDIENCE || 'local-service-exchange-api',
  algorithm: (process.env.JWT_ALGORITHM as any) || 'HS256'
};

export function validateJWTConfig(): void {
  if (!jwtConfig.secret || jwtConfig.secret === 'your-secret-key-change-in-production') {
    console.warn('WARNING: Using default JWT secret. Please set JWT_SECRET environment variable.');
  }

  if (jwtConfig.secret.length < 32) {
    throw new Error('JWT secret must be at least 32 characters long');
  }
}

export function getTokenExpiry(type: 'access' | 'refresh'): string {
  return type === 'access' ? jwtConfig.accessTokenExpiry : jwtConfig.refreshTokenExpiry;
}
