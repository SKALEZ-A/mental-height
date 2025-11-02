import { parseString, Builder } from 'xml2js';

export interface XMLParseOptions {
  explicitArray?: boolean;
  ignoreAttrs?: boolean;
  mergeAttrs?: boolean;
  explicitRoot?: boolean;
  trim?: boolean;
  normalize?: boolean;
}

export interface XMLBuildOptions {
  rootName?: string;
  headless?: boolean;
  renderOpts?: {
    pretty?: boolean;
    indent?: string;
    newline?: string;
  };
}

export const parseXML = async (xml: string, options: XMLParseOptions = {}): Promise<any> => {
  return new Promise((resolve, reject) => {
    const defaultOptions: XMLParseOptions = {
      explicitArray: false,
      ignoreAttrs: false,
      mergeAttrs: false,
      explicitRoot: true,
      trim: true,
      normalize: true,
      ...options,
    };

    parseString(xml, defaultOptions, (err, result) => {
      if (err) {
        reject(err);
      } else {
        resolve(result);
      }
    });
  });
};

export const buildXML = (obj: any, options: XMLBuildOptions = {}): string => {
  const defaultOptions: XMLBuildOptions = {
    rootName: 'root',
    headless: false,
    renderOpts: {
      pretty: true,
      indent: '  ',
      newline: '\n',
    },
    ...options,
  };

  const builder = new Builder(defaultOptions);
  return builder.buildObject(obj);
};

export const xmlToJson = async (xml: string): Promise<string> => {
  const obj = await parseXML(xml);
  return JSON.stringify(obj, null, 2);
};

export const jsonToXml = (json: string, rootName: string = 'root'): string => {
  const obj = JSON.parse(json);
  return buildXML(obj, { rootName });
};

export const validateXML = (xml: string): boolean => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'text/xml');
    return !doc.querySelector('parsererror');
  } catch (error) {
    return false;
  }
};

export const escapeXML = (text: string): string => {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  };
  return text.replace(/[&<>"']/g, (char) => map[char]);
};

export const unescapeXML = (text: string): string => {
  const map: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&apos;': "'",
  };
  return text.replace(/&(?:amp|lt|gt|quot|apos);/g, (entity) => map[entity]);
};

export const extractXMLValue = (xml: string, path: string): string | null => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'text/xml');
    const element = doc.evaluate(path, doc, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    return element ? element.textContent : null;
  } catch (error) {
    return null;
  }
};

export const setXMLValue = (xml: string, path: string, value: string): string => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'text/xml');
    const element = doc.evaluate(path, doc, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    
    if (element) {
      element.textContent = value;
      const serializer = new XMLSerializer();
      return serializer.serializeToString(doc);
    }
    
    return xml;
  } catch (error) {
    return xml;
  }
};

export const prettifyXML = (xml: string): string => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'text/xml');
    const serializer = new XMLSerializer();
    return serializer.serializeToString(doc);
  } catch (error) {
    return xml;
  }
};

export const minifyXML = (xml: string): string => {
  return xml.replace(/>\s+</g, '><').trim();
};

export const xmlToObject = async (xml: string): Promise<any> => {
  return parseXML(xml, {
    explicitArray: false,
    ignoreAttrs: true,
    explicitRoot: false,
  });
};

export const objectToXml = (obj: any, rootName: string = 'root'): string => {
  return buildXML(obj, {
    rootName,
    renderOpts: {
      pretty: false,
    },
  });
};

export default {
  parseXML,
  buildXML,
  xmlToJson,
  jsonToXml,
  validateXML,
  escapeXML,
  unescapeXML,
  extractXMLValue,
  setXMLValue,
  prettifyXML,
  minifyXML,
  xmlToObject,
  objectToXml,
};
