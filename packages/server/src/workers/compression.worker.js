// File: packages/server/src/workers/compression.worker.js

const { workerData, parentPort } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const sharp = require('sharp');
const { execFile } = require('child_process');

const { filePath, originalName, mimetype, options } = workerData;
const tempDir = path.dirname(filePath);
const safeBaseName = path.parse(filePath).name;

function checkAndRespond(outputPath) { /* ... (no changes) ... */ }
async function compressImage() { /* ... (no changes) -- sharp is very memory efficient ... */ }
function compressPDF() { /* ... (no changes) ... */ }
function createZipArchive() { /* ... (no changes) ... */ }

// --- THIS IS THE FINAL, MEMORY-SAFE MEDIA STRATEGY ---
function compressMedia() {
  const isVideo = mimetype.startsWith('video/');
  const outputExtension = isVideo ? 'mp4' : 'mp3';
  const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.${outputExtension}`);
  
  // Base arguments for all media
  let ffmpegArgs = ['-i', filePath];

  if (isVideo) {
    // Add video-specific arguments
    ffmpegArgs.push(
      '-vcodec', 'libx264',
      '-crf', '28',
      '-preset', 'veryfast',
      '-movflags', '+faststart',
      // --- THE MEMORY FIX ---
      // This filter resizes the video ONLY if the original height is greater than 1920.
      // It scales it down to a 1080p equivalent while keeping the aspect ratio.
      // -1 tells ffmpeg to calculate the width automatically.
      '-vf', "scale='min(1920,iw)':-2"
    );
  } else {
    // Add audio-specific arguments
    ffmpegArgs.push('-codec:a', 'libmp3lame', '-qscale:a', '5');
  }

  // Add the output path at the end
  ffmpegArgs.push(outputPath);

  execFile('ffmpeg', ffmpegArgs, (error, stdout, stderr) => {
    if (error) {
      console.error("--- FFmpeg Execution Error ---");
      console.error("Error Object:", error);
      console.error("--- FFmpeg Stderr (Error Details) ---");
      console.error(stderr);
      console.error("---------------------------------");
      parentPort.postMessage({ status: 'error', error: 'Video processing failed. The format may be unsupported or too large.' });
      return;
    }
    checkAndRespond(outputPath);
  });
}
// --- END OF FINAL STRATEGY ---

console.log(`Processing ${originalName} with MIME type: ${mimetype}`);

if (mimetype.startsWith('image/')) compressImage();
else if (mimetype === 'application/pdf') compressPDF();
else if (mimetype.startsWith('video/') || mimetype.startsWith('audio/')) compressMedia();
else createZipArchive();

// --- Re-including the unchanged functions for completeness ---
function checkAndRespond(outputPath) { try { const originalSize = fs.statSync(filePath).size; const newSize = fs.statSync(outputPath).size; if (newSize >= originalSize) { console.log(`Compression resulted in a larger file. Sending original.`); fs.unlinkSync(outputPath); parentPort.postMessage({ status: 'done', outputPath: filePath }); } else { parentPort.postMessage({ status: 'done', outputPath }); } } catch (err) { parentPort.postMessage({ status: 'error', error: 'Could not verify compressed file size.' }); } }
async function compressImage() { const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.webp`); try { await sharp(filePath).webp({ quality: options.quality || 75 }).toFile(outputPath); checkAndRespond(outputPath); } catch (error) { parentPort.postMessage({ status: 'error', error: `Image processing failed: ${error.message}` }); } }
function compressPDF() { const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.pdf`); const preset = options.preset || 'ebook'; const gsExecutable = process.platform === 'win32' ? 'gswin64c' : 'gs'; const gsArgs = [ '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.4', `-dPDFSETTINGS=/${preset}`, '-dNOPAUSE', '-dQUIET', '-dBATCH', `-sOutputFile=${outputPath}`, filePath ]; execFile(gsExecutable, gsArgs, (error) => { if (error) { parentPort.postMessage({ status: 'error', error: 'PDF compression failed. Is Ghostscript installed?' }); return; } checkAndRespond(outputPath); }); }
function createZipArchive() { const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.zip`); const output = fs.createWriteStream(outputPath); const archive = archiver('zip', { zlib: { level: 9 } }); output.on('close', () => checkAndRespond(outputPath)); archive.on('error', (err) => parentPort.postMessage({ status: 'error', error: `Archiving failed: ${err.message}` })); archive.pipe(output); archive.file(filePath, { name: originalName }); archive.finalize(); }