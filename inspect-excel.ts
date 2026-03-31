import * as xlsx from 'xlsx';
import * as path from 'path';

try {
  const filePath = path.join(process.cwd(), 'FME Registrations WS2526.xlsx');
  console.log('Reading:', filePath);
  
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  console.log('Sheet Name:', sheetName);
  
  const worksheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });
  
  if (data.length > 0) {
    const headers = data[0];
    console.log('\n--- HEADERS ---');
    console.log(JSON.stringify(headers, null, 2));
    
    console.log('\n--- FIRST ROW DATA ---');
    if (data.length > 1) {
      console.log(JSON.stringify(data[1], null, 2));
    }
  } else {
    console.log('File is empty.');
  }
} catch (error) {
  console.error('Error reading Excel file:', error);
}
