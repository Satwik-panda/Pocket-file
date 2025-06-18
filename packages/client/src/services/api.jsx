import axios from 'axios';


const API_BASE_URL = import.meta.env.VITE_API_URL;

if (!API_BASE_URL) {
  console.error("VITE_API_URL is not defined. Please set it in your .env file (e.g., VITE_API_URL=http://localhost:3001/api) or environment variables.");
}


/**
 * Initiates the file compression process on the server.
 * Sends the file and options, and receives a job ID to track progress.
 * @param {File} file - The file to be compressed.
 * @param {object} options - Compression options specific to file type.
 * @param {function} onUploadProgress - Callback function to track upload progress.
 * @returns {Promise<{jobId: string}>} - A promise that resolves to an object containing the job ID.
 * @throws Will throw an error if the request fails or if the server returns an error.
 */


export const startCompressionProcess = async (file, options, onUploadProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('options', JSON.stringify(options));

  try {
    const response = await axios.post(`${API_BASE_URL}/compress/start`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    if (response.data && response.data.jobId) {
      return response.data;
    } else {
      throw new Error("Invalid response from server: Job ID not found.");
    }
  } catch (error) {
    if (error.response) {
     
      console.error("API Error Response:", error.response.data);
      throw new Error(error.response.data.error || `Server error: ${error.response.status}`);
    } else if (error.request) {
      
      console.error("API No Response:", error.request);
      throw new Error("No response from server. Please check network connection or server status.");
    } else {
    
      console.error("API Request Setup Error:", error.message);
      throw new Error(error.message || "Failed to start compression due to a client-side error.");
    }
  }
};
