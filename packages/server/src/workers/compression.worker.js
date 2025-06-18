const { workerData, parentPort } = require('worker_threads');
const fs = require('fs'); // Correct: require 'fs'
const path = require('path'); // Correct: require 'path'
const archiver = require('archiver'); // Correct: require 'archiver'
const sharp = require('sharp'); // Correct: require 'sharp'
const { execFile } = require('child_process');
const ffmpeg = require('fluent-ffmpeg');

// --- START: Explicitly set FFmpeg and FFprobe paths ---
try {
  const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
  const ffprobePath = require('@ffprobe-installer/ffprobe').path;
  ffmpeg.setFfmpegPath(ffmpegPath);
  ffmpeg.setFfprobePath(ffprobePath);
  console.log('[PocketFile Worker] FFmpeg path explicitly set to:', ffmpegPath);
  console.log('[PocketFile Worker] FFprobe path explicitly set to:', ffprobePath);
} catch (error) {
  console.error('[PocketFile Worker] CRITICAL ERROR: Could not set FFmpeg/FFprobe paths from installers. Please ensure @ffmpeg-installer/ffmpeg and @ffprobe-installer/ffprobe are installed in your server project (npm install @ffmpeg-installer/ffmpeg @ffprobe-installer/ffprobe). Media processing will likely fail.', error);
}
// --- END: Explicitly set FFmpeg and FFprobe paths ---

const { filePath, originalName, mimetype, options } = workerData;
const tempDir = path.dirname(filePath); // This should now work
const safeBaseName = path.parse(filePath).name; // This should also now work

function checkAndRespond(outputPath) {
  try {
    const originalSize = fs.statSync(filePath).size;
    const newSize = fs.statSync(outputPath).size;
    if (newSize >= originalSize) {
      parentPort.postMessage({ type: 'stage', message: 'Compression did not reduce size. Using original.' });
      if (outputPath !== filePath && fs.existsSync(outputPath)) {
         fs.unlinkSync(outputPath);
      }
      parentPort.postMessage({ status: 'done', outputPath: filePath });
    } else {
      parentPort.postMessage({ type: 'stage', message: 'Compression successful!' });
      parentPort.postMessage({ status: 'done', outputPath });
    }
  } catch (err) {
    console.error("[PocketFile Worker] Error checking file sizes:", err);
    try {
        if (fs.existsSync(outputPath) && outputPath !== filePath) {
             fs.unlinkSync(outputPath);
        }
    } catch (cleanupError) {
        console.error("[PocketFile Worker] Error during cleanup after size check failure:", cleanupError);
    }
    parentPort.postMessage({ status: 'error', error: 'Could not verify compressed file size.' });
  }
}

async function compressImage() {
  parentPort.postMessage({ type: 'stage', message: 'Optimizing image with Sharp...' });
  const outputPath = path.join(tempDir, `compressed_${safeBaseName}.webp`);
  try {
    await sharp(filePath)
      .webp({ quality: options.quality || 75 })
      .toFile(outputPath);
    checkAndRespond(outputPath);
  } catch (error) {
    console.error("[PocketFile Worker] Sharp image processing error:", error);
    parentPort.postMessage({ status: 'error', error: `Image processing failed: ${error.message}` });
  }
}

function compressPDF() {
  parentPort.postMessage({ type: 'stage', message: 'Preparing PDF for compression...' });
  const outputPath = path.join(tempDir, `compressed_${safeBaseName}.pdf`);
  const preset = options.preset || 'ebook';
  const gsExecutable = process.platform === 'win32' ? 'gswin64c' : 'gs';

  console.log(`[PocketFile Worker] Attempting to use Ghostscript executable: ${gsExecutable} (from system PATH)`);

  const gsArgs = [
    '-sDEVICE=pdfwrite',
    '-dCompatibilityLevel=1.4',
    `-dPDFSETTINGS=/${preset}`,
    '-dNOPAUSE',
    '-dQUIET',
    '-dBATCH',
    `-sOutputFile=${outputPath}`,
    filePath
  ];
  
  parentPort.postMessage({ type: 'stage', message: `Compressing PDF with Ghostscript (Preset: ${preset})...` });
  
  execFile(gsExecutable, gsArgs, (error, stdout, stderr) => {
    if (error) {
      console.error(`[PocketFile Worker] Ghostscript Execution Error (using ${gsExecutable} from PATH):`, error);
      console.error("[PocketFile Worker] Ghostscript Stderr:", stderr);
      console.error("[PocketFile Worker] Ghostscript Stdout:", stdout);
      let userErrorMessage = 'PDF compression failed. Please ensure the file is a valid PDF.';
      if (error.message && error.message.toLowerCase().includes('enoent')) {
          userErrorMessage = `PDF compression failed: Could not find Ghostscript ('${gsExecutable}') in system PATH. Please ensure it's installed and configured correctly.`;
      } else if ((stderr && stderr.toLowerCase().includes("error")) || (stdout && stdout.toLowerCase().includes("error"))) {
          userErrorMessage = `PDF compression failed due to a Ghostscript processing error. The PDF might be corrupted, too complex, or password-protected. Check server logs for details.`;
      }
      parentPort.postMessage({ status: 'error', error: userErrorMessage });
      return;
    }
    checkAndRespond(outputPath);
  });
}

function compressMedia() {
  parentPort.postMessage({ type: 'stage', message: `Preparing media for compression...` });

  const isVideo = mimetype.startsWith('video/');
  const outputExtension = isVideo ? 'mp4' : 'mp3';
  const outputPath = path.join(tempDir, `compressed_${safeBaseName}.${outputExtension}`);
  
  let ffmpegCommand = ffmpeg(filePath);

  if (isVideo) {
    ffmpegCommand = ffmpegCommand
      .videoCodec('libx264')
      .outputOptions(['-crf 28', '-preset veryfast', '-movflags +faststart'])
      .audioCodec('aac')
      .outputOption("-vf scale='min(1920,iw)':-2");
  } else { 
    ffmpegCommand = ffmpegCommand
      .audioCodec('libmp3lame')
      .audioQuality(5);
  }
  
  ffmpegCommand
    .on('start', function(commandLine) {
        parentPort.postMessage({ type: 'stage', message: `FFMPEG processing started...` });
        console.log('[PocketFile Worker] Spawned Ffmpeg with command: ' + commandLine);
    })
    .on('progress', function(progress) {
      if (progress.percent) {
        parentPort.postMessage({ type: 'progress', value: Math.round(progress.percent) });
      } else if (progress.timemark) {
        parentPort.postMessage({ type: 'stage', message: `Processing media at ${progress.timemark}` });
      }
    })
    .on('error', function(err, stdout, stderr) {
      console.error('----------------------------------------------------------------');
      console.error('[PocketFile Worker] FFmpeg Full Error Object:', JSON.stringify(err, null, 2));
      console.error('[PocketFile Worker] FFmpeg Error Message:', err.message);
      console.error('[PocketFile Worker] FFmpeg stdout:', stdout);
      console.error('[PocketFile Worker] FFmpeg stderr:', stderr);
      console.error('----------------------------------------------------------------');

      let userErrorMessage = 'Media processing failed. The format may be unsupported or an issue with the file.';
      if (err.message && err.message.toLowerCase().includes('enoent')) { 
        userErrorMessage = 'Media processing failed: FFmpeg executable not found. Please check server configuration or installer packages.';
      } else if (stderr && (stderr.toLowerCase().includes("unknown encoder") || stderr.toLowerCase().includes("codec not found"))) {
        userErrorMessage = 'Media processing failed: Required codec (e.g., libx264 or aac) not available in this FFmpeg build.';
      } else if (stderr && stderr.toLowerCase().includes("invalid data found when processing input")) {
        userErrorMessage = 'Media processing failed: The input file may be corrupted or in an unsupported format variation.';
      }
      parentPort.postMessage({ status: 'error', error: userErrorMessage });
    })
    .on('end', function() {
      parentPort.postMessage({ type: 'stage', message: 'FFMPEG processing finished. Verifying output...' });
      checkAndRespond(outputPath);
    })
    .save(outputPath);
}

function createZipArchive() {
  parentPort.postMessage({ type: 'stage', message: 'Creating ZIP archive...' });
  const outputPath = path.join(tempDir, `compressed_${safeBaseName}.zip`);
  const output = fs.createWriteStream(outputPath);
  const archive = archiver('zip', { zlib: { level: 9 } });
  let totalBytes = 0;
  try {
      totalBytes = fs.statSync(filePath).size;
  } catch (e) { console.error("[PocketFile Worker] Could not get file size for ZIP progress", e)}
  archive.on('progress', (progressData) => {
    if (totalBytes > 0 && progressData.fs.processedBytes) {
        const percent = Math.round((progressData.fs.processedBytes / totalBytes) * 100);
        parentPort.postMessage({ type: 'progress', value: percent > 100 ? 100 : percent });
    } else if (progressData.entries.total > 0) {
        const percent = Math.round((progressData.entries.processed / progressData.entries.total) * 100);
        parentPort.postMessage({ type: 'progress', value: percent });
    }
  });
  output.on('close', () => checkAndRespond(outputPath));
  archive.on('error', (err) => {
    console.error("[PocketFile Worker] Archiving error:", err);
    parentPort.postMessage({ status: 'error', error: `Archiving failed: ${err.message}` });
  });
  archive.pipe(output);
  archive.file(filePath, { name: originalName });
  archive.finalize();
}

if (mimetype && mimetype.startsWith('image/')) {
  compressImage();
} else if (mimetype === 'application/pdf') {
  compressPDF();
} else if (mimetype && (mimetype.startsWith('video/') || mimetype.startsWith('audio/'))) {
  compressMedia();
} else {
  parentPort.postMessage({ type: 'stage', message: `Unknown or generic file type: '${mimetype || 'none'}'. Creating ZIP archive.`});
  createZipArchive();
}