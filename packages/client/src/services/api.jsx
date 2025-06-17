import axios from 'axios';

// Ensure your .env file or environment variables have VITE_API_URL set
// e.g., VITE_API_URL=http://localhost:3001/api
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
    // Assuming the server responds with { jobId: "some-uuid" }
    if (response.data && response.data.jobId) {
      return response.data;
    } else {
      throw new Error("Invalid response from server: Job ID not found.");
    }
  } catch (error) {
    // Enhance error handling to provide more specific messages
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error("API Error Response:", error.response.data);
      throw new Error(error.response.data.error || `Server error: ${error.response.status}`);
    } else if (error.request) {
      // The request was made but no response was received
      console.error("API No Response:", error.request);
      throw new Error("No response from server. Please check network connection or server status.");
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error("API Request Setup Error:", error.message);
      throw new Error(error.message || "Failed to start compression due to a client-side error.");
    }
  }
};

// The old `uploadAndCompressFile` function which directly returned a blob is
// no longer used with the SSE approach, as download is handled separately via a token.
// You can remove it or keep it commented out for reference if needed.
/*
export const uploadAndCompressFile = async (file, options = {}, onUploadProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('options', JSON.stringify(options));

  const response = await axios.post(`${API_BASE_URL}/compress`, formData, { // Assuming old single endpoint
    responseType: 'blob',
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });

  const contentDisposition = response.headers['content-disposition'];
  let downloadName = file.name;
  if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="(.+)"/);
      if (filenameMatch && filenameMatch.length > 1) {
          downloadName = filenameMatch[1];
      }
  }
  return { data: response.data, downloadName };
};
*/