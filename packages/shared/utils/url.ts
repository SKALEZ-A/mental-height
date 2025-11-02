export class URLService {
  buildQueryString(params: Record<string, any>): string {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          value.forEach(v => searchParams.append(key, String(v)));
        } else {
          searchParams.append(key, String(value));
        }
      }
    });
    
    return searchParams.toString();
  }

  parseQueryString(queryString: string): Record<string, any> {
    const params = new URLSearchParams(queryString);
    const result: Record<string, any> = {};
    
    params.forEach((value, key) => {
      if (result[key]) {
        if (Array.isArray(result[key])) {
          result[key].push(value);
        } else {
          result[key] = [result[key], value];
        }
      } else {
        result[key] = value;
      }
    });
    
    return result;
  }

  buildURL(baseURL: string, path: string, params?: Record<string, any>): string {
    const url = new URL(path, baseURL);
    
    if (params) {
      const queryString = this.buildQueryString(params);
      if (queryString) {
        url.search = queryString;
      }
    }
    
    return url.toString();
  }

  extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return '';
    }
  }

  extractPath(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.pathname;
    } catch {
      return '';
    }
  }

  isValidURL(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  addQueryParams(url: string, params: Record<string, any>): string {
    try {
      const urlObj = new URL(url);
      const queryString = this.buildQueryString(params);
      
      if (urlObj.search) {
        urlObj.search += '&' + queryString;
      } else {
        urlObj.search = queryString;
      }
      
      return urlObj.toString();
    } catch {
      return url;
    }
  }

  removeQueryParams(url: string, paramsToRemove: string[]): string {
    try {
      const urlObj = new URL(url);
      const params = new URLSearchParams(urlObj.search);
      
      paramsToRemove.forEach(param => params.delete(param));
      
      urlObj.search = params.toString();
      return urlObj.toString();
    } catch {
      return url;
    }
  }
}

export const urlService = new URLService();
