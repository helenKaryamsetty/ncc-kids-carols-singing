// Paste this file into Extensions > Apps Script in your Google Sheet.
// Find the spreadsheet ID between /d/ and /edit in the sheet's URL.
const SPREADSHEET_ID = 'PASTE_YOUR_SPREADSHEET_ID_HERE';
const SHEET_NAME = 'Registrations';

function doPost(e) {
  try {
    const data = e && e.parameter;
    if (!data) throw new Error('Missing registration details.');

    const childName = requiredText(data.childName);
    const childClass = requiredText(data.childClass);
    const parentName = requiredText(data.parentName);
    const parentPhone = data.parentPhone;
    if (typeof parentPhone !== 'string' || !/^[0-9]{10}$/.test(parentPhone)) {
      throw new Error('Invalid phone number.');
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
      let sheet = spreadsheet.getSheetByName(SHEET_NAME);
      if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(['Submitted at', 'Child name', 'Class', 'Parent name', 'Parent phone']);
      }
      const row = sheet.getLastRow() + 1;
      sheet.getRange(row, 2, 1, 4).setNumberFormat('@');
      sheet.getRange(row, 1, 1, 5).setValues([[
        new Date(),
        sheetText(childName),
        sheetText(childClass),
        sheetText(parentName),
        sheetText(parentPhone)
      ]]);
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
    return resultResponse(true);
  } catch (error) {
    console.error('Registration failed:', error);
    return resultResponse(false);
  }
}

function requiredText(value, maxLength) {
  if (typeof value !== 'string') throw new Error('Missing registration field.');
  const text = value.trim();
  if (!text || text.length > (maxLength || 100)) throw new Error('Invalid registration field.');
  return text;
}

function sheetText(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function resultResponse(success) {
  return ContentService
    .createTextOutput(JSON.stringify({ success: success }))
    .setMimeType(ContentService.MimeType.JSON);
}
