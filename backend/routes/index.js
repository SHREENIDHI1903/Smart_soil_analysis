const express = require('express');
const multer = require('multer');
const ExcelJS = require('exceljs');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const prisma = require('../prisma/client');

// File storage config using multer
const upload = multer({ dest: 'uploads/' });

// Health check
router.get('/health', (req, res) => {
  res.json({ status: '✅ OK', time: new Date().toISOString() });
});

// Fetch all soil reports
router.get('/soil', async (req, res) => {
  try {
    const soilReports = await prisma.soilReport.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(soilReports);
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch soil data' });
  }
});

// Submit soil data manually
router.post('/soil', async (req, res) => {
  try {
    const { location, soilType, ph, moisture } = req.body;

    if (!location || !soilType || isNaN(ph) || isNaN(moisture)) {
      return res.status(400).json({ error: 'Invalid or missing input fields' });
    }

    const newEntry = await prisma.soilReport.create({
      data: {
        location,
        soilType,
        ph: parseFloat(ph),
        moisture: parseFloat(moisture),
      },
    });

    res.json(newEntry);
  } catch (error) {
    console.error('Database insert error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Upload & parse Excel or PDF
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const ext = path.extname(req.file.originalname).toLowerCase();
    const filePath = req.file.path;
    let extracted = {};

   if (ext === '.xlsx' || ext === '.xls') {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);
    const sheet = workbook.worksheets[0];

    const row = sheet.getRow(2); // assuming 1st row = headers, 2nd row = data
    extracted = {
      location: row.getCell(1).value?.toString(),
      soilType: row.getCell(2).value?.toString(),
      ph: parseFloat(row.getCell(3).value),
      moisture: parseFloat(row.getCell(4).value),
    };
  } else if (ext === '.pdf') {
      const fileBuffer = fs.readFileSync(req.file.path);
      const pdfData = await pdfParse(fileBuffer);

      // Extract data from PDF text (basic demo logic)
      const text = pdfData.text;
      //const location = text.match(/Location:\s*(.+)/i)?.[1];
      //const soilType = text.match(/Soil Type:\s*(.+)/i)?.[1];
      //const ph = parseFloat(text.match(/pH:\s*([\d.]+)/i)?.[1]);
     // const moisture = parseFloat(text.match(/Moisture:\s*([\d.]+)/i)?.[1]);

      // Simple RegEx to extract values
      const getField = (label) => {
        const match = text.match(new RegExp(`${label}:\\s*(.+)`));
        return match ? match[1].trim() : '';
      };


      extracted = {
        location: getField('Location'),
        soilType: getField('Soil Type'),
        ph: parseFloat(getField('pH')),
        moisture: parseFloat(getField('Moisture')),
      };
    }else {
      return res.status(400).json({ error: 'Unsupported file type' });
    }

    // Check if parsed values are valid
    if (!extracted.location || !extracted.soilType || isNaN(extracted.ph) || isNaN(extracted.moisture)) {
      return res.status(400).json({ error: 'Invalid or missing data in file.' });
    }

    const newEntry = await prisma.soilReport.create({ data: extracted });

    fs.unlinkSync(req.file.path); // Clean up uploaded file

    // Save to DB if data looks good
    if (
      extracted &&
      extracted.location &&
      extracted.soilType &&
      !isNaN(extracted.ph) &&
      !isNaN(extracted.moisture)
    ) {
      const newReport = await prisma.soilReport.create({
        data: {
          location: extracted.location,
          soilType: extracted.soilType,
          ph: parseFloat(extracted.ph),
          moisture: parseFloat(extracted.moisture),
        },
      });

      return res.json({ message: 'File parsed and data saved', data: newReport });
    } else {
      return res.status(400).json({ error: 'Failed to extract complete soil data from file' });
    }
  } catch (error) {
    console.error('Upload parse error:', error);
    res.status(500).json({ error: 'Failed to process uploaded file' });
  }
});

// GET /soil
router.get('/soil/latest', async (req, res) => {
  try {
    const latest = await prisma.soilReport.findFirst({
      orderBy: { createdAt: 'desc' },
    });
    res.json(latest);
  } catch (error) {
    console.error('Error fetching latest soil data:', error);
    res.status(500).json({ error: 'Failed to fetch latest soil data' });
  }
});


module.exports = router;
