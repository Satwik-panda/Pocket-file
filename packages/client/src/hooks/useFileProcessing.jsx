import { useState, useRef, useCallback } from 'react';
import { startCompressionProcess } from '../services/api'; 

const API_BASE_URL = import.meta.env.VITE_API_URL;

export const useFileProcessing = () => {
  const [status, setStatus] = useState('idle'); 
  const [uploadProgress, setUploadProgress] = useState(0);
  const [compressionStage, setCompressionStage] = useState('');
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [result, setResult] = useState(null); 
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
            setUploadProgress(0); 
        }
      };

      const { jobId } = await startCompressionProcess(file, options, onUploadProgressCallback);

      if (!jobId) {
        throw new Error("Failed to get Job ID from server.");
      }
      
      setStatus('compressing');
      setCompressionStage('Initializing compression...'); 

      const es = new EventSource(`${API_BASE_URL}/compress/progress/${jobId}`);
      eventSourceRef.current = es;

      es.onopen = () => {
      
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

      es.onerror = (err_event) => { 
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
      
        if (status !== 'success_pending_download' && status !== 'success' && status !== 'error') {
             setError("Connection to the server was lost during processing. Please try again.");
             setStatus('error');
        }
        console.error('EventSource connection error or closed by server:', err_event);
      };

    } catch (err) { 
      const errorMessage = typeof err === 'string' ? err : (err.message || "An unexpected error occurred before processing could start.");
      setError(errorMessage);
      setStatus('error');
      if (eventSourceRef.current) { 
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    }
  };

  const finalizeSuccess = () => {
    if (status === 'success_pending_download') {
      setStatus('success'); 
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
    finalizeSuccess 
  };
};