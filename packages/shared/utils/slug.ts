export const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

export const slugifyWithDate = (text: string): string => {
  const slug = slugify(text);
  const timestamp = Date.now();
  return `${slug}-${timestamp}`;
};

export const slugifyWithRandom = (text: string, length: number = 6): string => {
  const slug = slugify(text);
  const random = Math.random().toString(36).substring(2, 2 + length);
  return `${slug}-${random}`;
};

export const unslugify = (slug: string): string => {
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const isValidSlug = (slug: string): boolean => {
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  return slugRegex.test(slug);
};

export const generateUniqueSlug = (text: string, existingSlugs: string[]): string => {
  let slug = slugify(text);
  let counter = 1;

  while (existingSlugs.includes(slug)) {
    slug = `${slugify(text)}-${counter}`;
    counter++;
  }

  return slug;
};

export const extractSlugParts = (slug: string): string[] => {
  return slug.split('-');
};

export const truncateSlug = (slug: string, maxLength: number): string => {
  if (slug.length <= maxLength) return slug;
  
  const parts = slug.split('-');
  let truncated = '';
  
  for (const part of parts) {
    if ((truncated + part).length > maxLength) break;
    truncated += (truncated ? '-' : '') + part;
  }
  
  return truncated || parts[0].substring(0, maxLength);
};

export const normalizeSlug = (slug: string): string => {
  return slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export default {
  slugify,
  slugifyWithDate,
  slugifyWithRandom,
  unslugify,
  isValidSlug,
  generateUniqueSlug,
  extractSlugParts,
  truncateSlug,
  normalizeSlug,
};
