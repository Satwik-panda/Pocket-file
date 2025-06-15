
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Worker } = require('worker_threads');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).send({ error: 'No file uploaded.' });

  const options = req.body.options ? JSON.parse(req.body.options) : {};

  const worker = new Worker(path.resolve(__dirname, '..', 'workers/compression.worker.js'), {
    workerData: {
      filePath: req.file.path,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      options: options,
    },
  });

  worker.on('message', (message) => {
    if (message.status === 'done') {
      const originalBaseName = path.parse(req.file.originalname).name;
      const finalExtension = path.extname(message.outputPath);
      const sanitizedBaseName = originalBaseName.replace(/[^a-zA-Z0-9-._]/g, '_');
      const userDownloadName = `compressed-${sanitizedBaseName}${finalExtension}`;
      
      res.download(message.outputPath, userDownloadName, (err) => {
        fs.promises.unlink(req.file.path).catch(err => {});
        fs.promises.unlink(message.outputPath).catch(err => {});
      });
    } else {
      fs.promises.unlink(req.file.path).catch(err => {});
      res.status(500).json({ error: message.error || 'Compression failed on the server.' });
    }
  });

  worker.on('error', (err) => {
    fs.promises.unlink(req.file.path).catch(err => {});
    res.status(500).json({ error: err.message });
  });
  
  worker.on('exit', (code) => {
    if (code !== 0 && !res.headersSent) {
      fs.promises.unlink(req.file.path).catch(err => {});
      res.status(500).json({ error: 'A critical error occurred during processing.' });
    }
  });
});

module.exports = router;