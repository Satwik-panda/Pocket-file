
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useFileProcessing } from '../hooks/useFileProcessing';
import { useNotification } from '../context/AppContext';
import { getFileTypeInfo } from '../utils/fileDetails';
import { formatBytes } from '../utils/formatBytes';

export default function FileUploader() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [options, setOptions] = useState({});
  const { status, progress, result, error, processFile, reset } = useFileProcessing();
  const { showNotification } = useNotification();
  const downloadTriggeredRef = useRef(false);

  const handleFileSelect = (file) => {
    if (file) {
      reset();
      downloadTriggeredRef.current = false;
      setSelectedFile(file);
      if (file.type.startsWith('image/')) setOptions({ quality: 75, mode: 'balanced' });
      else if (file.type === 'application/pdf') setOptions({ preset: 'ebook' });
      else setOptions({});
    }
  };

  const handleCompressClick = () => processFile(selectedFile, options);
  const handleReset = () => { setSelectedFile(null); setOptions({}); reset(); downloadTriggeredRef.current = false; };

  useEffect(() => {
    if (status === 'success' && result && !downloadTriggeredRef.current) {
      downloadTriggeredRef.current = true;
      if (result.savedPercentage > 0) showNotification('Compression Complete!');
      else showNotification('File is already optimized!');
      
      const url = window.URL.createObjectURL(new Blob([result.blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', result.downloadName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    }
  }, [status, result, showNotification]);

  return (
    <div className="w-full max-w-2xl mx-auto p-2">
      <AnimatePresence mode="wait">
        {!selectedFile ? (
          <IdleView key="idle" onFileSelect={handleFileSelect} />
        ) : (
          <motion.div key="content" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}}>
            {status === 'uploading' && <ProcessingView progress={progress} />}
            {(status === 'idle' || status === 'error') && <DetailsView file={selectedFile} options={options} setOptions={setOptions} onCompress={handleCompressClick} onClear={handleReset} error={error} />}
            {status === 'success' && <SuccessView result={result} onReset={handleReset} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const IdleView = ({ onFileSelect }) => { const [isDragging, setIsDragging] = useState(false); const handleDrop = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); onFileSelect(e.dataTransfer.files[0]); }; const handleDragEnter = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }; const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); }; const handleFileChange = (e) => onFileSelect(e.target.files[0]); return ( <motion.div initial={{opacity: 0, scale: 0.95}} animate={{opacity: 1, scale: 1}} exit={{opacity: 0, scale: 0.95}}><label htmlFor="file-upload" onDrop={handleDrop} onDragOver={(e) => e.preventDefault()} onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-all duration-300 shadow-inner group ${isDragging ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20' : 'border-muted-foreground/30 bg-muted/60 dark:bg-card/50 hover:border-primary/70'}`}><div className={`absolute inset-0 rounded-lg transition-all duration-300 ${isDragging ? 'bg-primary/10' : 'bg-transparent'}`} /><motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }} className="relative z-10"><svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground/80 group-hover:text-primary transition-colors duration-300"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg></motion.div><div className="relative z-10 text-muted-foreground mt-4"><p className="text-xl font-semibold text-foreground">{isDragging ? 'Drop Your File to Start!' : 'Drag & Drop file here'}</p><p className="my-2 text-sm">or</p><p className="bg-primary text-primary-foreground rounded-md px-6 py-2 inline-block hover:opacity-90 transition-opacity font-semibold">Browse Files</p></div><input type="file" id="file-upload" className="hidden" onChange={handleFileChange} /></label></motion.div> ); };
const DetailsView = ({ file, options, setOptions, onCompress, onClear, error }) => { const [previewUrl, setPreviewUrl] = useState(null); useEffect(() => { if (file && file.type.startsWith('image/')) { const url = URL.createObjectURL(file); setPreviewUrl(url); return () => URL.revokeObjectURL(url); } setPreviewUrl(null); }, [file]); const fileDetails = useMemo(() => file ? getFileTypeInfo(file.type) : null, [file]); const actionText = useMemo(() => { if (!fileDetails) return 'Compress'; if (fileDetails.name === 'Image') return 'Optimize Image'; if (fileDetails.name === 'PDF Document') return 'Compress PDF'; return 'Create ZIP Archive'; }, [fileDetails]); return ( <div className="bg-card border border-border p-6 rounded-lg text-card-foreground shadow-xl relative"><button onClick={onClear} className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-full"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button><div className="flex flex-col sm:flex-row items-center sm:items-start gap-6"><div className="flex-shrink-0 w-32 h-32 bg-muted rounded-md flex items-center justify-center border border-border">{previewUrl ? <img src={previewUrl} alt="Preview" className="w-full h-full object-cover rounded-md" /> : <span className="text-muted-foreground/80 scale-150">{fileDetails?.icon}</span>}</div><div className="flex-grow text-center sm:text-left"><h3 className="text-lg font-bold text-foreground break-all">{file.name}</h3><div className="text-sm text-muted-foreground mt-2 flex flex-col sm:flex-row gap-x-4 gap-y-1"><span>{formatBytes(file.size)}</span><span className="hidden sm:inline">•</span><span>{fileDetails?.name}</span></div></div></div><AnimatePresence>{(file.type.startsWith('image/') || file.type === 'application/pdf') && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="mt-6 pt-6 border-t border-border"><p className="text-base font-semibold text-foreground mb-4">Compression Options</p>{file.type.startsWith('image/') && <ImageOptions options={options} setOptions={setOptions} />}{file.type === 'application/pdf' && <PdfOptions options={options} setOptions={setOptions} />}</div></motion.div>)}</AnimatePresence>{error && <p className="text-red-500 text-sm mt-4 text-center">{error}</p>}<button onClick={onCompress} className="w-full bg-primary hover:opacity-90 text-primary-foreground font-bold py-3 px-4 rounded-lg mt-6 transition-opacity">{actionText}</button></div> ); };
const ImageOptions = ({ options, setOptions }) => { const imageModes = [ { mode: 'balanced', quality: 75, title: 'Balanced', description: 'Good quality, great compression.' }, { mode: 'quality', quality: 90, title: 'High Quality', description: 'Visually lossless, light compression.' }, { mode: 'compress', quality: 50, title: 'Max Compression', description: 'Smallest file size possible.' }, ]; return ( <div className="space-y-4"><p className="text-base font-semibold text-foreground">Image Optimization Mode</p><div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{imageModes.map(modeInfo => ( <button key={modeInfo.mode} onClick={() => setOptions({ ...options, quality: modeInfo.quality, mode: modeInfo.mode })} className={`text-left p-3 rounded-lg border transition-all duration-200 ${options.mode === modeInfo.mode ? 'bg-primary/10 border-primary ring-2 ring-primary' : 'bg-muted/60 hover:bg-muted'}`}><p className="font-semibold text-foreground">{modeInfo.title}</p><p className="text-xs text-muted-foreground mt-1">{modeInfo.description}</p></button>))}</div></div> ); };
const PdfOptions = ({ options, setOptions }) => ( <div className="space-y-2"><p className="text-base font-semibold text-foreground">PDF Compression Preset</p><div className="relative"><select id="preset" value={options.preset || 'ebook'} onChange={(e) => setOptions({ ...options, preset: e.target.value })} className="appearance-none block w-full pl-3 pr-10 py-2.5 text-base border-border bg-muted/60 dark:bg-muted/30 border rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background focus:ring-primary"><option value="screen">Screen (Smallest Size)</option><option value="ebook">eBook (Recommended)</option><option value="printer">Printer (High Quality)</option><option value="prepress">Prepress (Original Quality)</option></select><div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground"><svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg></div></div></div> );
const ProcessingView = ({ progress }) => ( <div className="bg-card border border-border p-8 rounded-lg text-card-foreground shadow-xl flex flex-col items-center justify-center text-center min-h-[340px]"><div className="relative w-24 h-24"><svg className="w-full h-full" viewBox="0 0 100 100"><circle className="text-muted" strokeWidth="10" stroke="currentColor" fill="transparent" r="45" cx="50" cy="50" /><motion.circle className="text-primary" strokeWidth="10" strokeLinecap="round" stroke="currentColor" fill="transparent" r="45" cx="50" cy="50" initial={{ strokeDashoffset: '283px' }} animate={{ strokeDashoffset: `calc(283px - (283px * ${progress}) / 100)` }} transition={{ duration: 0.5 }} style={{ strokeDasharray: '283px' }} transform="rotate(-90 50 50)" /></svg><span className="absolute inset-0 flex items-center justify-center text-xl font-bold">{progress < 100 ? `${progress}%` : <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>}</span></div><p className="text-xl font-semibold mt-6">{progress < 100 ? 'Uploading...' : 'Processing...'}</p></div> );

const SuccessView = ({ result, onReset }) => { 
  const wasCompressed = result && result.savedPercentage > 0; 
  const [showConfetti, setShowConfetti] = useState(false);
  const successCardRef = useRef(null);
  const [cardDimensions, setCardDimensions] = useState({ x: 0, y: 0, width: 0, height: 0 });

  useEffect(() => {
    if (successCardRef.current) {
      setShowConfetti(true);
      setCardDimensions(successCardRef.current.getBoundingClientRect());
      
      const timer = setTimeout(() => {
        setShowConfetti(false);
      }, 4000); // Stop confetti after 4 seconds

      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div ref={successCardRef} className="bg-card border border-border p-8 rounded-lg text-card-foreground shadow-xl text-center relative overflow-hidden">
      {showConfetti && (
        <Confetti
          recycle={false}
          numberOfPieces={150}
          tweenDuration={5000}
          gravity={0.1}
          width={cardDimensions.width}
          height={cardDimensions.height}
          className="absolute top-0 left-0" // Position it relative to the card
        />
      )}
      <div className="relative z-10"> {/* Ensure content is on top of confetti */}
        <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${wasCompressed ? 'bg-green-500/10' : 'bg-blue-500/10'}`}>
          {wasCompressed ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          )}
        </div>
        <h3 className="text-2xl font-bold mt-4">{wasCompressed ? 'Compression Complete!' : 'Already Optimized!'}</h3>
        <p className="text-muted-foreground mt-1">{wasCompressed ? 'Your optimized file has been downloaded.' : 'This file could not be compressed further. The original has been downloaded.'}</p>
        {wasCompressed && (
          <div className="my-6 p-4 bg-muted/60 dark:bg-muted/30 rounded-lg border border-border/50 text-left">
            <div className="flex justify-between items-center text-sm font-medium"><span className="text-muted-foreground">Original</span><span className="text-foreground">{result ? formatBytes(result.originalSize) : '...'}</span></div>
            <div className="relative h-2 w-full bg-muted-foreground/20 rounded-full my-2 overflow-hidden"><motion.div className="absolute top-0 left-0 h-full bg-green-500 rounded-full" initial={{ width: '100%' }} animate={{ width: `${100 - (result?.savedPercentage || 0)}%` }} transition={{ duration: 0.8, ease: 'easeOut' }}/></div>
            <div className="flex justify-between items-center text-sm font-medium"><span className="text-green-500 font-semibold">New Size</span><span className="text-green-500 font-semibold">{result ? formatBytes(result.newSize) : '...'}</span></div>
          </div>
        )}
        <button onClick={onReset} className="w-full bg-primary hover:opacity-90 text-primary-foreground font-bold py-3 px-4 rounded-lg transition-opacity mt-4">Compress Another File</button>
      </div>
    </div>
  );
};