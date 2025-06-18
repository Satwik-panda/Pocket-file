const { workerData, parentPort } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const sharp = require('sharp');
const { execFile } = require('child_process');
const ffmpeg = require('fluent-ffmpeg');

try {
  const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
  const ffprobePath = require('@ffprobe-installer/ffprobe').path;

  ffmpeg.setFfmpegPath(ffmpegPath);
  ffmpeg.setFfprobePath(ffprobePath); 
  console.log('[PocketFile Worker] FFmpeg path set to:', ffmpegPath);
  console.log('[PocketFile Worker] FFprobe path set to:', ffprobePath);
} catch (error) {
  console.error('[PocketFile Worker] Error setting FFmpeg/FFprobe paths from installers. Make sure @ffmpeg-installer/ffmpeg and @ffprobe-installer/ffprobe are installed:', error);
  
  parentPort.postMessage({ status: 'error', error: 'Critical: Could not initialize FFmpeg. Check server logs.' });

}

const { filePath, originalName, mimetype, options } = workerData;
const tempDir = path.dirname(filePath);
const safeBaseName = path.parse(filePath).name; 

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
      console.error("[PocketFile Worker] Ghostscript Error:", error);
      console.error("[PocketFile Worker] Ghostscript Stderr:", stderr);
      parentPort.postMessage({ status: 'error', error: 'PDF compression failed. Is Ghostscript installed and in your system PATH?' });
      return;
    }
    checkAndRespond(outputPath);
  });
}

function compressMedia() {
  const isVideo = mimetype.startsWith('video/');
  const outputExtension = isVideo ? 'mp4' : 'mp3';
  const outputPath = path.join(tempDir, `compressed_${safeBaseName}.${outputExtension}`);
  
  parentPort.postMessage({ type: 'stage', message: `Preparing ${isVideo ? 'video' : 'audio'} for compression...` });

  let ffmpegCommand = ffmpeg(filePath); 
  if (isVideo) {
    ffmpegCommand = ffmpegCommand
      .videoCodec('libx264')
      .outputOptions([
        '-crf 28',         
        '-preset veryfast', 
        '-movflags +faststart' 
      ])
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
    })
    .on('progress', function(progress) {
      if (progress.percent) {
        parentPort.postMessage({ type: 'progress', value: Math.round(progress.percent) });
      } else if (progress.timemark) {
        parentPort.postMessage({ type: 'stage', message: `Processing media at ${progress.timemark}` });
      }
    })
    .on('error', function(err, stdout, stderr) {
      console.error('[PocketFile Worker] FFmpeg Full Error Object:', err); 
      console.error('[PocketFile Worker] FFmpeg Error Message:', err.message); 
      console.error('[PocketFile Worker] FFmpeg stdout:', stdout); 
      console.error('[PocketFile Worker] FFmpeg stderr:', stderr); 
      parentPort.postMessage({ status: 'error', error: 'Media processing failed. Format may be unsupported or an issue with FFmpeg. Check server logs for details.' });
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
  const archive = archiver('zip', {
    zlib: { level: 9 } 
  });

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
  parentPort.postMessage({ type: 'stage', message: `Unknown or generic file type: ${mimetype}. Creating ZIP archive.`});
  createZipArchive();
}