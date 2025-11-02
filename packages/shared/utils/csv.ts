import fs from 'fs';
import { parse } from 'csv-parse';
import { stringify } from 'csv-stringify';

export class CSVService {
  async parseCSV<T>(filePath: string): Promise<T[]> {
    return new Promise((resolve, reject) => {
      const results: T[] = [];
      
      fs.createReadStream(filePath)
        .pipe(parse({ columns: true, skip_empty_lines: true }))
        .on('data', (data) => results.push(data))
        .on('end', () => resolve(results))
        .on('error', reject);
    });
  }

  async writeCSV(data: any[], filePath: string, headers?: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const stringifier = stringify({
        header: true,
        columns: headers,
      });

      const writableStream = fs.createWriteStream(filePath);
      
      stringifier.pipe(writableStream);
      
      data.forEach(row => stringifier.write(row));
      
      stringifier.end();

      writableStream.on('finish', resolve);
      writableStream.on('error', reject);
    });
  }

  async appendToCSV(data: any[], filePath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const stringifier = stringify({ header: false });
      const writableStream = fs.createWriteStream(filePath, { flags: 'a' });
      
      stringifier.pipe(writableStream);
      
      data.forEach(row => stringifier.write(row));
      
      stringifier.end();

      writableStream.on('finish', resolve);
      writableStream.on('error', reject);
    });
  }

  convertToCSV(data: any[], headers?: string[]): string {
    if (data.length === 0) return '';

    const cols = headers || Object.keys(data[0]);
    const rows = data.map(row => cols.map(col => row[col]));

    const csvContent = [
      cols.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    return csvContent;
  }

  parseCSVString<T>(csvString: string): T[] {
    const lines = csvString.split('\n').filter(line => line.trim());
    if (lines.length === 0) return [];

    const headers = lines[0].split(',');
    const results: T[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      const obj: any = {};
      
      headers.forEach((header, index) => {
        obj[header.trim()] = values[index]?.trim();
      });
      
      results.push(obj);
    }

    return results;
  }
}

export const csvService = new CSVService();
