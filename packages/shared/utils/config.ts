export class ConfigService {
  private config: Map<string, any> = new Map();
  private defaults: Map<string, any> = new Map();

  set(key: string, value: any): void {
    this.config.set(key, value);
  }

  get<T>(key: string, defaultValue?: T): T {
    if (this.config.has(key)) {
      return this.config.get(key) as T;
    }

    if (this.defaults.has(key)) {
      return this.defaults.get(key) as T;
    }

    if (defaultValue !== undefined) {
      return defaultValue;
    }

    throw new Error(`Configuration key "${key}" not found`);
  }

  has(key: string): boolean {
    return this.config.has(key) || this.defaults.has(key);
  }

  delete(key: string): boolean {
    return this.config.delete(key);
  }

  setDefault(key: string, value: any): void {
    this.defaults.set(key, value);
  }

  loadFromEnv(prefix: string = ''): void {
    Object.entries(process.env).forEach(([key, value]) => {
      if (!prefix || key.startsWith(prefix)) {
        const configKey = prefix ? key.slice(prefix.length) : key;
        this.set(configKey, value);
      }
    });
  }

  loadFromObject(obj: Record<string, any>, prefix: string = ''): void {
    Object.entries(obj).forEach(([key, value]) => {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        this.loadFromObject(value, fullKey);
      } else {
        this.set(fullKey, value);
      }
    });
  }

  getAll(): Record<string, any> {
    const result: Record<string, any> = {};
    
    this.defaults.forEach((value, key) => {
      result[key] = value;
    });
    
    this.config.forEach((value, key) => {
      result[key] = value;
    });
    
    return result;
  }

  clear(): void {
    this.config.clear();
  }

  clearDefaults(): void {
    this.defaults.clear();
  }
}

export const configService = new ConfigService();
