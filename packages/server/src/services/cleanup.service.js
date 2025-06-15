
const fs = require('fs').promises; 
const path = require('path');
const cron = require('node-cron');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
const MAX_AGE_MS = 60 * 60 * 1000; 

const cleanupOldFiles = async () => {
  console.log('[Cleanup] Running scheduled job to delete files older than 1 hour...');
  
  try {
    const files = await fs.readdir(uploadsDir);
    if (files.length === 0) {
      console.log('[Cleanup] No files found in uploads directory.');
      return;
    }

    let deletedCount = 0;
    for (const file of files) {
      const filePath = path.join(uploadsDir, file);
      try {
        const stats = await fs.stat(filePath);
        if (Date.now() - stats.mtime.getTime() > MAX_AGE_MS) {
          await fs.unlink(filePath);
          console.log(`[Cleanup] Deleted old file: ${file}`);
          deletedCount++;
        }
      } catch (err) {
       
      }
    }

    if (deletedCount > 0) {
      console.log(`[Cleanup] Job complete. Deleted ${deletedCount} file(s).`);
    } else {
      console.log('[Cleanup] Job complete. No old files to delete.');
    }

  } catch (err) {
    if (err.code !== 'ENOENT') { 
      console.error('[Cleanup] Error reading uploads directory:', err);
    }
  }
};

const startCleanupJob = () => {
  cron.schedule('*/30 * * * *', cleanupOldFiles);
  console.log('✅ Automated file cleanup job scheduled to run every 30 minutes.');
};

module.exports = { startCleanupJob };