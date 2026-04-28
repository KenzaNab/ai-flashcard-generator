const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

/**
 * Extract plain text from an uploaded file (PDF or .txt).
 * @param {string} filePath
 * @param {string} mimetype
 * @returns {Promise<string>}
 */
async function extractText(filePath, mimetype) {
  if (mimetype === 'application/pdf') {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    const text = data.text?.trim();
    if (!text) throw new Error('PDF appears to be empty or image-only. Please use a text-based PDF.');
    return text;
  }

  if (mimetype === 'text/plain') {
    const text = fs.readFileSync(filePath, 'utf-8').trim();
    if (!text) throw new Error('Text file is empty.');
    return text;
  }

  throw new Error(`Unsupported file type: ${mimetype}`);
}

module.exports = { extractText };
