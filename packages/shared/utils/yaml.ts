import yaml from 'js-yaml';

export interface YAMLParseOptions {
  filename?: string;
  onWarning?: (warning: yaml.YAMLException) => void;
  schema?: yaml.Schema;
  json?: boolean;
}

export interface YAMLStringifyOptions {
  indent?: number;
  noArrayIndent?: boolean;
  skipInvalid?: boolean;
  flowLevel?: number;
  sortKeys?: boolean | ((a: any, b: any) => number);
  lineWidth?: number;
  noRefs?: boolean;
  noCompatMode?: boolean;
  condenseFlow?: boolean;
  quotingType?: '"' | "'";
  forceQuotes?: boolean;
}

export const parseYAML = (yamlString: string, options: YAMLParseOptions = {}): any => {
  try {
    return yaml.load(yamlString, options);
  } catch (error) {
    throw new Error(`Failed to parse YAML: ${error}`);
  }
};

export const stringifyYAML = (obj: any, options: YAMLStringifyOptions = {}): string => {
  try {
    const defaultOptions: YAMLStringifyOptions = {
      indent: 2,
      lineWidth: 80,
      noRefs: false,
      sortKeys: false,
      ...options,
    };
    return yaml.dump(obj, defaultOptions);
  } catch (error) {
    throw new Error(`Failed to stringify YAML: ${error}`);
  }
};

export const yamlToJson = (yamlString: string): string => {
  const obj = parseYAML(yamlString);
  return JSON.stringify(obj, null, 2);
};

export const jsonToYaml = (jsonString: string): string => {
  const obj = JSON.parse(jsonString);
  return stringifyYAML(obj);
};

export const validateYAML = (yamlString: string): boolean => {
  try {
    parseYAML(yamlString);
    return true;
  } catch (error) {
    return false;
  }
};

export const parseYAMLSafe = (yamlString: string): any => {
  try {
    return yaml.safeLoad(yamlString);
  } catch (error) {
    throw new Error(`Failed to safely parse YAML: ${error}`);
  }
};

export const stringifyYAMLSafe = (obj: any, options: YAMLStringifyOptions = {}): string => {
  try {
    return yaml.safeDump(obj, options);
  } catch (error) {
    throw new Error(`Failed to safely stringify YAML: ${error}`);
  }
};

export const parseAllYAML = (yamlString: string): any[] => {
  try {
    return yaml.loadAll(yamlString);
  } catch (error) {
    throw new Error(`Failed to parse all YAML documents: ${error}`);
  }
};

export const mergeYAML = (...yamlStrings: string[]): string => {
  const objects = yamlStrings.map(str => parseYAML(str));
  const merged = Object.assign({}, ...objects);
  return stringifyYAML(merged);
};

export const getYAMLValue = (yamlString: string, path: string): any => {
  const obj = parseYAML(yamlString);
  const keys = path.split('.');
  let value = obj;
  
  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      return undefined;
    }
  }
  
  return value;
};

export const setYAMLValue = (yamlString: string, path: string, value: any): string => {
  const obj = parseYAML(yamlString);
  const keys = path.split('.');
  const lastKey = keys.pop()!;
  let current = obj;
  
  for (const key of keys) {
    if (!current[key] || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key];
  }
  
  current[lastKey] = value;
  return stringifyYAML(obj);
};

export const deleteYAMLValue = (yamlString: string, path: string): string => {
  const obj = parseYAML(yamlString);
  const keys = path.split('.');
  const lastKey = keys.pop()!;
  let current = obj;
  
  for (const key of keys) {
    if (!current[key]) {
      return yamlString;
    }
    current = current[key];
  }
  
  if (current.hasOwnProperty(lastKey)) {
    delete current[lastKey];
  }
  
  return stringifyYAML(obj);
};

export const prettifyYAML = (yamlString: string): string => {
  const obj = parseYAML(yamlString);
  return stringifyYAML(obj, {
    indent: 2,
    lineWidth: 80,
    sortKeys: true,
  });
};

export const minifyYAML = (yamlString: string): string => {
  const obj = parseYAML(yamlString);
  return stringifyYAML(obj, {
    indent: 0,
    flowLevel: 0,
    lineWidth: -1,
  });
};

export const yamlToObject = (yamlString: string): any => {
  return parseYAML(yamlString);
};

export const objectToYaml = (obj: any): string => {
  return stringifyYAML(obj);
};

export const isYAML = (content: string): boolean => {
  return validateYAML(content);
};

export const convertYAMLEncoding = (yamlString: string, encoding: 'utf8' | 'base64'): string => {
  if (encoding === 'base64') {
    return Buffer.from(yamlString).toString('base64');
  } else {
    return Buffer.from(yamlString, 'base64').toString('utf8');
  }
};

export default {
  parseYAML,
  stringifyYAML,
  yamlToJson,
  jsonToYaml,
  validateYAML,
  parseYAMLSafe,
  stringifyYAMLSafe,
  parseAllYAML,
  mergeYAML,
  getYAMLValue,
  setYAMLValue,
  deleteYAMLValue,
  prettifyYAML,
  minifyYAML,
  yamlToObject,
  objectToYaml,
  isYAML,
  convertYAMLEncoding,
};
