export class TransformService {
  camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }

  snakeToCamel(str: string): string {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  camelToKebab(str: string): string {
    return str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  }

  kebabToCamel(str: string): string {
    return str.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  pascalToCamel(str: string): string {
    return str.charAt(0).toLowerCase() + str.slice(1);
  }

  camelToPascal(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  transformObjectKeys(
    obj: any,
    transformer: (key: string) => string
  ): any {
    if (Array.isArray(obj)) {
      return obj.map(item => this.transformObjectKeys(item, transformer));
    }

    if (obj !== null && typeof obj === 'object') {
      return Object.keys(obj).reduce((result, key) => {
        const transformedKey = transformer(key);
        result[transformedKey] = this.transformObjectKeys(obj[key], transformer);
        return result;
      }, {} as any);
    }

    return obj;
  }

  objectToCamelCase(obj: any): any {
    return this.transformObjectKeys(obj, this.snakeToCamel);
  }

  objectToSnakeCase(obj: any): any {
    return this.transformObjectKeys(obj, this.camelToSnake);
  }

  flattenObject(obj: any, prefix: string = ''): Record<string, any> {
    const flattened: Record<string, any> = {};

    Object.keys(obj).forEach(key => {
      const value = obj[key];
      const newKey = prefix ? `${prefix}.${key}` : key;

      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        Object.assign(flattened, this.flattenObject(value, newKey));
      } else {
        flattened[newKey] = value;
      }
    });

    return flattened;
  }

  unflattenObject(obj: Record<string, any>): any {
    const result: any = {};

    Object.keys(obj).forEach(key => {
      const keys = key.split('.');
      let current = result;

      keys.forEach((k, index) => {
        if (index === keys.length - 1) {
          current[k] = obj[key];
        } else {
          current[k] = current[k] || {};
          current = current[k];
        }
      });
    });

    return result;
  }
}

export const transformService = new TransformService();
