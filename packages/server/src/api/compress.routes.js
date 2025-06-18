const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Worker } = require('worker_threads');
const { v4: uuidv4 } = require('uuid'); 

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

const activeJobs = new Map(); 
const completedFiles = new Map(); 
router.post('/start', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  const options = req.body.options ? JSON.parse(req.body.options) : {};
  const jobId = uuidv4();

  const worker = new Worker(path.resolve(__dirname, '..', 'workers/compression.worker.js'), {
    workerData: {
      filePath: req.file.path,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      options: options,
    },
  });

  activeJobs.set(jobId, {
    worker,
    originalFilePath: req.file.path,
    originalName: req.file.originalname,
    clientResponse: null, 
  });

  worker.on('message', (message) => {
    const job = Array.from(activeJobs.entries()).find(([_, val]) => val.worker === worker)?.[1];
    if (!job || !job.clientResponse) { 
        if (message.status === 'done') {
            
            console.log(`Worker for a job (ID not fully tracked yet) finished with: ${message.outputPath}`);
        }
        return;
    }


    const { clientResponse } = job;

    if (message.type === 'stage') {
      clientResponse.write(`event: compression_stage\ndata: ${JSON.stringify({ message: message.message })}\n\n`);
    } else if (message.type === 'progress') {
      clientResponse.write(`event: compression_progress\ndata: ${JSON.stringify({ value: message.value })}\n\n`);
    } else if (message.status === 'done') {
      const originalBaseName = path.parse(job.originalName).name;
      const finalExtension = path.extname(message.outputPath);
      const sanitizedBaseName = originalBaseName.replace(/[^a-zA-Z0-9-._]/g, '_');
      const userDownloadName = `compressed-${sanitizedBaseName}${finalExtension}`;
      const fileToken = uuidv4();
      
      let originalSize = 0;
      try { originalSize = fs.statSync(job.originalFilePath).size; } catch(e) {/* ignore */}
      let newSize = 0;
      try { newSize = fs.statSync(message.outputPath).size; } catch(e) {/* ignore */}


      completedFiles.set(fileToken, {
        outputPath: message.outputPath,
        downloadName: userDownloadName,
        originalFilePath: job.originalFilePath, 
      });

      clientResponse.write(`event: compression_complete\ndata: ${JSON.stringify({
        fileToken,
        downloadName: userDownloadName,
        originalSize,
        newSize,
        savedPercentage: newSize > 0 && originalSize > 0 ? Math.round(100 - (newSize / originalSize) * 100) : 0,
      })}\n\n`);
      clientResponse.end(); 
      activeJobs.delete(jobId); 
    } else if (message.status === 'error') {
      clientResponse.write(`event: compression_error\ndata: ${JSON.stringify({ error: message.error || 'Compression failed on the server.' })}\n\n`);
      clientResponse.end();
      activeJobs.delete(jobId);
      fs.promises.unlink(job.originalFilePath).catch(err => console.error('Error unlinking original on worker error:', err));
    }
  });

  worker.on('error', (err) => {
    const jobData = Array.from(activeJobs.entries()).find(([_, val]) => val.worker === worker);
    if (jobData) {
        const [currentJobId, jobDetails] = jobData;
        if (jobDetails.clientResponse && !jobDetails.clientResponse.writableEnded) {
            jobDetails.clientResponse.write(`event: compression_error\ndata: ${JSON.stringify({ error: err.message || 'Worker thread error.' })}\n\n`);
            jobDetails.clientResponse.end();
        }
        activeJobs.delete(currentJobId);
        fs.promises.unlink(jobDetails.originalFilePath).catch(e => console.error('Error unlinking original on worker error event:', e));
    }
  });

  worker.on('exit', (code) => {
    const jobData = Array.from(activeJobs.entries()).find(([_, val]) => val.worker === worker);
    if (jobData) {
        const [currentJobId, jobDetails] = jobData;
        if (code !== 0 && jobDetails.clientResponse && !jobDetails.clientResponse.writableEnded) {
            jobDetails.clientResponse.write(`event: compression_error\ndata: ${JSON.stringify({ error: 'Processing worker exited unexpectedly.' })}\n\n`);
            jobDetails.clientResponse.end();
        }
        if (activeJobs.has(currentJobId)) {
            activeJobs.delete(currentJobId);
            fs.promises.unlink(jobDetails.originalFilePath).catch(e => console.error('Error unlinking original on worker exit:', e));
        }
    }
  });

  res.json({ jobId });
});

router.get('/progress/:jobId', (req, res) => {
  const { jobId } = req.params;
  const job = activeJobs.get(jobId);

  if (!job) {
    return res.status(404).json({ error: 'Job not found or already completed.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  job.clientResponse = res; 

  req.on('close', () => {
    if (job.worker) {
        
    }
    if(activeJobs.has(jobId)) activeJobs.get(jobId).clientResponse = null;
   
    console.log(`Client for job ${jobId} disconnected from SSE.`);
  });
});

router.get('/download/:fileToken', (req, res) => {
  const { fileToken } = req.params;
  const fileDetails = completedFiles.get(fileToken);

  if (!fileDetails) {
    return res.status(404).json({ error: 'File not found or token expired.' });
  }

  res.download(fileDetails.outputPath, fileDetails.downloadName, (err) => {
    if (err) {
      console.error(`Error sending file ${fileDetails.downloadName} to client:`, err);
      
    } else {
      console.log(`File ${fileDetails.downloadName} successfully sent. Deleting server copies.`);
      fs.promises.unlink(fileDetails.outputPath)
        .catch(delErr => console.error(`Error deleting compressed file ${fileDetails.outputPath}:`, delErr));
      
      if (fileDetails.originalFilePath && 
          fileDetails.originalFilePath !== fileDetails.outputPath && 
          fs.existsSync(fileDetails.originalFilePath)) {
        fs.promises.unlink(fileDetails.originalFilePath)
          .catch(delErr => console.error(`Error deleting original uploaded file ${fileDetails.originalFilePath}:`, delErr));
      }
    }
    completedFiles.delete(fileToken); 
  });
});

module.exports = router;