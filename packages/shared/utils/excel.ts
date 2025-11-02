import ExcelJS from 'exceljs';

export class ExcelService {
  async createWorkbook(data: any[], sheetName: string = 'Sheet1'): Promise<ExcelJS.Workbook> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(sheetName);

    if (data.length > 0) {
      const headers = Object.keys(data[0]);
      worksheet.columns = headers.map(header => ({
        header: header.toUpperCase(),
        key: header,
        width: 15,
      }));

      data.forEach(row => worksheet.addRow(row));

      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' },
      };
    }

    return workbook;
  }

  async writeToFile(workbook: ExcelJS.Workbook, filePath: string): Promise<void> {
    await workbook.xlsx.writeFile(filePath);
  }

  async readFromFile(filePath: string): Promise<any[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) return [];

    const data: any[] = [];
    const headers: string[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        row.eachCell(cell => {
          headers.push(cell.value?.toString() || '');
        });
      } else {
        const rowData: any = {};
        row.eachCell((cell, colNumber) => {
          rowData[headers[colNumber - 1]] = cell.value;
        });
        data.push(rowData);
      }
    });

    return data;
  }

  async createReportWorkbook(reportData: any): Promise<ExcelJS.Workbook> {
    const workbook = new ExcelJS.Workbook();

    workbook.creator = reportData.creator || 'System';
    workbook.created = new Date();
    workbook.modified = new Date();

    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.addRow(['Report Title', reportData.title]);
    summarySheet.addRow(['Generated', new Date().toISOString()]);
    summarySheet.addRow([]);

    if (reportData.summary) {
      Object.entries(reportData.summary).forEach(([key, value]) => {
        summarySheet.addRow([key, value]);
      });
    }

    if (reportData.sheets) {
      reportData.sheets.forEach((sheetData: any) => {
        const sheet = workbook.addWorksheet(sheetData.name);
        
        if (sheetData.data && sheetData.data.length > 0) {
          const headers = Object.keys(sheetData.data[0]);
          sheet.columns = headers.map(header => ({
            header: header.toUpperCase(),
            key: header,
            width: 15,
          }));

          sheetData.data.forEach((row: any) => sheet.addRow(row));

          sheet.getRow(1).font = { bold: true };
        }
      });
    }

    return workbook;
  }
}

export const excelService = new ExcelService();
