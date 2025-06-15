import axios from 'axios';


const API_URL = import.meta.env.VITE_API_URL ;

export const uploadAndCompressFile = async (file, options = {}, onUploadProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('options', JSON.stringify(options));

  const response = await axios.post(`${API_URL}/compress`, formData, {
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