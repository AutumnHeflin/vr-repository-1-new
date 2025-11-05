const { google } = require('googleapis');
const credentials = require('../vr1data-1ca73c463136.json');

// Configure Google Sheets API
const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
});

const sheets = google.sheets({ version: 'v4', auth });

async function appendToSheet(spreadsheetId, values) {
    try {
        const response = await sheets.spreadsheets.values.append({
            spreadsheetId,
            range: 'Sheet1!A:O', // Adjust range based on your columns
            valueInputOption: 'RAW',
            resource: {
                values: values
            }
        });

        return response.data;
    } catch (error) {
        console.error('Error appending to sheet:', error);
        throw error;
    }
}

module.exports = {
    appendToSheet
};