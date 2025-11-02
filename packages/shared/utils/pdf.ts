import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export interface PDFOptions {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
}

export class PDFGenerator {
  async generateInvoice(data: any, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(outputPath);

      doc.pipe(stream);

      doc.fontSize(20).text('INVOICE', { align: 'center' });
      doc.moveDown();

      doc.fontSize(12);
      doc.text(`Invoice Number: ${data.invoiceNumber}`);
      doc.text(`Date: ${data.date}`);
      doc.text(`Due Date: ${data.dueDate}`);
      doc.moveDown();

      doc.text('Bill To:');
      doc.text(data.customer.name);
      doc.text(data.customer.address);
      doc.text(data.customer.email);
      doc.moveDown();

      doc.text('Items:', { underline: true });
      doc.moveDown(0.5);

      data.items.forEach((item: any) => {
        doc.text(`${item.description} - $${item.amount}`);
      });

      doc.moveDown();
      doc.fontSize(14).text(`Total: $${data.total}`, { align: 'right' });

      doc.end();

      stream.on('finish', resolve);
      stream.on('error', reject);
    });
  }

  async generateReport(data: any, outputPath: string, options?: PDFOptions): Promise<void> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        margin: 50,
        info: {
          Title: options?.title || 'Report',
          Author: options?.author || 'System',
          Subject: options?.subject,
          Keywords: options?.keywords,
        },
      });

      const stream = fs.createWriteStream(outputPath);
      doc.pipe(stream);

      doc.fontSize(24).text(data.title || 'Report', { align: 'center' });
      doc.moveDown();

      doc.fontSize(12);
      if (data.date) {
        doc.text(`Generated: ${data.date}`);
        doc.moveDown();
      }

      if (data.sections) {
        data.sections.forEach((section: any) => {
          doc.fontSize(16).text(section.title, { underline: true });
          doc.moveDown(0.5);
          doc.fontSize(12).text(section.content);
          doc.moveDown();
        });
      }

      doc.end();

      stream.on('finish', resolve);
      stream.on('error', reject);
    });
  }

  async generateReceipt(data: any, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: [300, 600], margin: 20 });
      const stream = fs.createWriteStream(outputPath);

      doc.pipe(stream);

      doc.fontSize(16).text('RECEIPT', { align: 'center' });
      doc.moveDown();

      doc.fontSize(10);
      doc.text(`Receipt #: ${data.receiptNumber}`);
      doc.text(`Date: ${data.date}`);
      doc.text(`Time: ${data.time}`);
      doc.moveDown();

      doc.text('Items:');
      data.items.forEach((item: any) => {
        doc.text(`${item.name} x${item.quantity} - $${item.price}`);
      });

      doc.moveDown();
      doc.text(`Subtotal: $${data.subtotal}`);
      doc.text(`Tax: $${data.tax}`);
      doc.fontSize(12).text(`Total: $${data.total}`, { bold: true });

      doc.end();

      stream.on('finish', resolve);
      stream.on('error', reject);
    });
  }
}

export const pdfGenerator = new PDFGenerator();
