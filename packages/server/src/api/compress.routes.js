const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Worker } = require('worker_threads');
const { v4: uuidv4 } = require('uuid'); // For generating unique IDs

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

// Temporary stores - In a real multi-server/scalable app, use Redis or a DB
const activeJobs = new Map(); // jobId -> { worker, res (for SSE), originalFilePath, originalName, options }
const completedFiles = new Map(); // fileToken -> { outputPath, downloadName, originalFilePath }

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
    clientResponse: null, // Will be set when /progress connects
  });

  worker.on('message', (message) => {
    const job = Array.from(activeJobs.entries()).find(([_, val]) => val.worker === worker)?.[1];
    if (!job || !job.clientResponse) { // If SSE client hasn't connected yet, or job is gone
        // If worker finishes before SSE connection, we might need to cache the result briefly
        // Or handle this by ensuring SSE connection is established quickly.
        if (message.status === 'done') {
            // If worker finished super fast, and client hasn't connected to SSE yet.
            // This is a race condition. For now, we assume SSE connects fast enough.
            // A more robust solution involves storing the result and letting SSE pick it up.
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
        originalFilePath: job.originalFilePath, // Keep track to delete later
      });

      clientResponse.write(`event: compression_complete\ndata: ${JSON.stringify({
        fileToken,
        downloadName: userDownloadName,
        originalSize,
        newSize,
        savedPercentage: newSize > 0 && originalSize > 0 ? Math.round(100 - (newSize / originalSize) * 100) : 0,
      })}\n\n`);
      clientResponse.end(); // End SSE stream
      activeJobs.delete(jobId); // Clean up job
    } else if (message.status === 'error') {
      clientResponse.write(`event: compression_error\ndata: ${JSON.stringify({ error: message.error || 'Compression failed on the server.' })}\n\n`);
      clientResponse.end();
      activeJobs.delete(jobId);
      // Clean up the initially uploaded file if an error occurs early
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
        // If not already cleaned by 'done' or 'error' message handling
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

  job.clientResponse = res; // Assign the response stream to the job

  req.on('close', () => {
    // Client closed connection
    if (job.worker) {
        // job.worker.terminate(); // Optionally terminate worker if client disconnects
                                // Be cautious with terminate, it can leave files in inconsistent states.
                                // The cleanup cron job is a safer bet for orphaned files.
    }
    // Remove clientResponse to stop trying to write to it
    if(activeJobs.has(jobId)) activeJobs.get(jobId).clientResponse = null;
    // Don't delete job from activeJobs here, worker might still be running.
    // Let worker completion or error handle job cleanup.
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
      // Don't delete files if there was an error sending, client might retry.
      // The cron job will eventually clean them up.
    } else {
      console.log(`File ${fileDetails.downloadName} successfully sent. Deleting server copies.`);
      // Delete compressed file
      fs.promises.unlink(fileDetails.outputPath)
        .catch(delErr => console.error(`Error deleting compressed file ${fileDetails.outputPath}:`, delErr));
      
      // Delete original uploaded file (if different from output and exists)
      if (fileDetails.originalFilePath && 
          fileDetails.originalFilePath !== fileDetails.outputPath && 
          fs.existsSync(fileDetails.originalFilePath)) {
        fs.promises.unlink(fileDetails.originalFilePath)
          .catch(delErr => console.error(`Error deleting original uploaded file ${fileDetails.originalFilePath}:`, delErr));
      }
    }
    completedFiles.delete(fileToken); // Remove token once download attempt is made
  });
});

module.exports = router;