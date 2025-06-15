
import { File, FileImage, FileText, FileArchive, FileAudio, FileVideo, Code } from 'lucide-react';

export const getFileTypeInfo = (fileType) => {
  if (!fileType) return { icon: <File />, name: 'File' };

  if (fileType.startsWith('image/')) return { icon: <FileImage />, name: 'Image' };
  if (fileType === 'application/pdf') return { icon: <FileText />, name: 'PDF Document' };
  if (fileType.startsWith('audio/')) return { icon: <FileAudio />, name: 'Audio File' };
  if (fileType.startsWith('video/')) return { icon: <FileVideo />, name: 'Video File' };
  if (fileType.startsWith('text/')) return { icon: <Code />, name: 'Text/Code File' };
  if (fileType === 'application/zip' || fileType === 'application/x-rar-compressed' || fileType === 'application/x-7z-compressed' || fileType === 'application/gzip') {
    return { icon: <FileArchive />, name: 'Archive' };
  }
  
  return { icon: <File />, name: 'File' };
};