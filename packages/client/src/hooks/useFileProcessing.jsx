
import { useState } from 'react';
import { uploadAndCompressFile } from '../services/api';

export const useFileProcessing = () => {
  const [status, setStatus] = useState('idle'); 
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null); 
  const [error, setError] = useState(null);

  const processFile = async (file, options = {}) => {
    if (!file) return;

    setStatus('uploading');
    setProgress(0);
    setError(null);
    setResult(null);

    try {
      const onUploadProgress = (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setProgress(percentCompleted);
      };

      const response = await uploadAndCompressFile(file, options, onUploadProgress);
      
      const originalSize = file.size;
      const newSize = response.data.size; 
      const savedPercentage = Math.round(100 - (newSize / originalSize) * 100);

      const detailedResult = {
        blob: response.data,
        downloadName: response.downloadName,
        originalSize,
        newSize,
        savedPercentage,
      };
      
      setStatus('success');
      setResult(detailedResult); 

    } catch (err) {
      const errorMessage = err.response?.data?.error || "An unexpected error occurred. Please try again.";
      setError(errorMessage);
      setStatus('error');
    }
  };

  const reset = () => {
    setStatus('idle');
    setProgress(0);
    setResult(null);
    setError(null);
  };

  return { status, progress, result, error, processFile, reset };
};