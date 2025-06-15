
const { workerData, parentPort } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const sharp = require('sharp');
const { execFile } = require('child_process');

const { filePath, originalName, mimetype, options } = workerData;
const tempDir = path.dirname(filePath);
const safeBaseName = path.parse(filePath).name;

function checkAndRespond(outputPath) {
  try {
    const originalSize = fs.statSync(filePath).size;
    const newSize = fs.statSync(outputPath).size;

    if (newSize >= originalSize) {
      console.log(`Compression resulted in a larger file. Sending original.`);
      fs.unlinkSync(outputPath);
      parentPort.postMessage({ status: 'done', outputPath: filePath });
    } else {
      parentPort.postMessage({ status: 'done', outputPath });
    }
  } catch (err) {
    parentPort.postMessage({ status: 'error', error: 'Could not verify compressed file size.' });
  }
}

async function compressImage() {
  const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.webp`);
  try {
    await sharp(filePath).webp({ quality: options.quality || 75 }).toFile(outputPath);
    checkAndRespond(outputPath);
  } catch (error) {
    parentPort.postMessage({ status: 'error', error: `Image processing failed: ${error.message}` });
  }
}

function compressPDF() {
  const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.pdf`);
  const preset = options.preset || 'ebook';
  const gsExecutable = process.platform === 'win32' ? 'gswin64c' : 'gs';
  const gsArgs = [ '-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.4', `-dPDFSETTINGS=/${preset}`, '-dNOPAUSE', '-dQUIET', '-dBATCH', `-sOutputFile=${outputPath}`, filePath ];
  execFile(gsExecutable, gsArgs, (error) => {
    if (error) { parentPort.postMessage({ status: 'error', error: 'PDF compression failed. Is Ghostscript installed?' }); return; }
    checkAndRespond(outputPath);
  });
}

function compressMedia() {
  const isVideo = mimetype.startsWith('video/');
  const outputExtension = isVideo ? 'mp4' : 'mp3';
  const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.${outputExtension}`);
  const ffmpegArgs = isVideo ? ['-i', filePath, '-vcodec', 'libx264', '-crf', '28', '-preset', 'medium', outputPath] : ['-i', filePath, '-codec:a', 'libmp3lame', '-qscale:a', '5', outputPath];
  execFile('ffmpeg', ffmpegArgs, (error) => {
    if (error) { parentPort.postMessage({ status: 'error', error: 'Media compression failed. Is FFmpeg installed?' }); return; }
    checkAndRespond(outputPath);
  });
}

function createZipArchive() {
  const outputPath = path.join(tempDir, `file_compressor_${safeBaseName}.zip`);
  const output = fs.createWriteStream(outputPath);
  const archive = archiver('zip', { zlib: { level: 9 } });
  output.on('close', () => checkAndRespond(outputPath));
  archive.on('error', (err) => parentPort.postMessage({ status: 'error', error: `Archiving failed: ${err.message}` }));
  archive.pipe(output);
  archive.file(filePath, { name: originalName });
  archive.finalize();
}

console.log(`Processing ${originalName} with MIME type: ${mimetype}`);
if (mimetype.startsWith('image/')) compressImage();
else if (mimetype === 'application/pdf') compressPDF();
else if (mimetype.startsWith('video/') || mimetype.startsWith('audio/')) compressMedia();
else createZipArchive();