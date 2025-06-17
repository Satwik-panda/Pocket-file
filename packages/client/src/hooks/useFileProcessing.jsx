import { useState, useRef, useCallback } from 'react';
import { startCompressionProcess } from '../services/api'; // Ensure this path is correct

// Ensure VITE_API_URL is set in your .env, e.g., VITE_API_URL=http://localhost:3001/api
const API_BASE_URL = import.meta.env.VITE_API_URL;

export const useFileProcessing = () => {
  const [status, setStatus] = useState('idle'); // idle, uploading, compressing, success_pending_download, success, error
  const [uploadProgress, setUploadProgress] = useState(0);
  const [compressionStage, setCompressionStage] = useState(''); // Raw stage message from backend
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [result, setResult] = useState(null); // { fileToken, downloadName, originalSize, newSize, savedPercentage }
  const [error, setError] = useState(null);
  const eventSourceRef = useRef(null);

  const reset = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setStatus('idle');
    setUploadProgress(0);
    setCompressionStage('');
    setCompressionProgress(0);
    setResult(null);
    setError(null);
  }, []);

  const processFile = async (file, options = {}) => {
    if (!file) return;

    reset();
    setStatus('uploading');

    try {
      const onUploadProgressCallback = (progressEvent) => {
        if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
        } else {
            // Fallback for cases where total size isn't available (rare for uploads)
            setUploadProgress(0); // Or handle as indeterminate
        }
      };

      const { jobId } = await startCompressionProcess(file, options, onUploadProgressCallback);

      if (!jobId) {
        throw new Error("Failed to get Job ID from server.");
      }
      
      setStatus('compressing');
      setCompressionStage('Initializing compression...'); // Initial stage before SSE connects

      const es = new EventSource(`${API_BASE_URL}/compress/progress/${jobId}`);
      eventSourceRef.current = es;

      es.onopen = () => {
        // You could set a stage here, but specific events are better
        // setCompressionStage('Connected to compression server...');
      };

      es.addEventListener('compression_stage', (event) => {
        try {
            const data = JSON.parse(event.data);
            setCompressionStage(data.message || '');
        } catch (e) {
            console.error("Failed to parse compression_stage data:", event.data, e);
            setCompressionStage("Receiving updates...");
        }
      });

      es.addEventListener('compression_progress', (event) => {
        try {
            const data = JSON.parse(event.data);
            setCompressionProgress(Number(data.value) || 0);
        } catch (e) {
            console.error("Failed to parse compression_progress data:", event.data, e);
            setCompressionProgress(0);
        }
      });

      es.addEventListener('compression_complete', (event) => {
        if (eventSourceRef.current) eventSourceRef.current.close();
        eventSourceRef.current = null;
        try {
            const data = JSON.parse(event.data);
            setResult(data); 
            setStatus('success_pending_download');
        } catch (e) {
            console.error("Failed to parse compression_complete data:", event.data, e);
            setError("Received incomplete success data from server.");
            setStatus('error');
        }
      });

      es.addEventListener('compression_error', (event) => {
        if (eventSourceRef.current) eventSourceRef.current.close();
        eventSourceRef.current = null;
        try {
            const data = JSON.parse(event.data);
            setError(data.error || "Compression failed. Please try again or use a different file.");
        } catch (e) {
            console.error("Failed to parse compression_error data:", event.data, e);
            setError("An unknown compression error occurred.");
        }
        setStatus('error');
      });

      es.onerror = (err_event) => { // Renamed to err_event to avoid conflict with outer `err`
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
        // This often fires when the server closes the connection (e.g., after 'complete' or 'error' if not closed by client first)
        // or if the connection is genuinely lost.
        // Avoid setting an error if we already processed a 'complete' or specific 'error' event.
        if (status !== 'success_pending_download' && status !== 'success' && status !== 'error') {
             setError("Connection to the server was lost during processing. Please try again.");
             setStatus('error');
        }
        console.error('EventSource connection error or closed by server:', err_event);
      };

    } catch (err) { // Catches errors from startCompressionProcess or if jobId is missing
      const errorMessage = typeof err === 'string' ? err : (err.message || "An unexpected error occurred before processing could start.");
      setError(errorMessage);
      setStatus('error');
      if (eventSourceRef.current) { // Ensure cleanup if ES was somehow initiated
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    }
  };

  // Function to be called by FileUploader once download is initiated, to transition to final 'success' state
  const finalizeSuccess = () => {
    if (status === 'success_pending_download') {
      setStatus('success'); // UI can now fully reflect success
    }
  };


  return { 
    status, 
    uploadProgress, 
    compressionStage, 
    compressionProgress, 
    result, 
    error, 
    processFile, 
    reset,
    finalizeSuccess // Expose this function
  };
};