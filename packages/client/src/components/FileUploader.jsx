// src/components/FileUploader.js

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useFileProcessing } from '../hooks/useFileProcessing';
import { useNotification } from '../context/AppContext';
import { getFileTypeInfo } from '../utils/fileDetails';
import { formatBytes } from '../utils/formatBytes';
import { CheckCircle, AlertTriangle, UploadCloud, X as CloseIcon, Loader2 } from 'lucide-react'; // Added Loader2

const API_BASE_URL = import.meta.env.VITE_API_URL;

// --- IdleView Component --- (Keep as is)
const IdleView = ({ onFileSelect }) => {
    const [isDragging, setIsDragging] = useState(false);
    const handleDrop = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); if (e.dataTransfer.files && e.dataTransfer.files[0]) onFileSelect(e.dataTransfer.files[0]); };
    const handleDragEnter = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleFileChange = (e) => { if (e.target.files && e.target.files[0]) onFileSelect(e.target.files[0]); if (e.target) e.target.value = null; };

    return (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
            <label
                htmlFor="file-upload"
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-all duration-300 shadow-inner group ${isDragging ? 'border-primary bg-primary/10 shadow-lg shadow-primary/20' : 'border-muted-foreground/30 bg-muted/60 dark:bg-card/50 hover:border-primary/70'}`}
            >
                <div className={`absolute inset-0 rounded-lg transition-all duration-300 ${isDragging ? 'bg-primary/10' : 'bg-transparent'}`} />
                <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }} className="relative z-10">
                    <UploadCloud size={56} className="text-muted-foreground/80 group-hover:text-primary transition-colors duration-300" strokeWidth={1.5} />
                </motion.div>
                <div className="relative z-10 text-muted-foreground mt-4">
                    <p className="text-xl font-semibold text-foreground">{isDragging ? 'Drop Your File to Start!' : 'Drag & Drop file here'}</p>
                    <p className="my-2 text-sm">or</p>
                    <p className="bg-primary text-primary-foreground rounded-md px-6 py-2 inline-block hover:opacity-90 transition-opacity font-semibold">Browse Files</p>
                </div>
                <input type="file" id="file-upload" className="hidden" onChange={handleFileChange} />
            </label>
        </motion.div>
    );
};


// --- Helper: IntegratedProgressBar ---
const IntegratedProgressBar = ({ progress, statusText }) => {
    return (
        <motion.div
            initial={{ height: 0, opacity: 0, marginTop: 0 }}
            animate={{ height: 'auto', opacity: 1, marginTop: '1.5rem' }} // mt-6
            exit={{ height: 0, opacity: 0, marginTop: 0 }}
            className="overflow-hidden w-full"
        >
            <div className="flex justify-between text-sm text-muted-foreground mb-1.5">
                <span>{statusText}</span>
                {progress > 0 && progress < 100 && <span>{Math.round(progress)}%</span>}
            </div>
            <div className="relative w-full h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                    className="absolute top-0 left-0 h-full bg-primary rounded-full"
                    initial={{ width: "0%" }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4, ease: "circOut" }}
                />
            </div>
        </motion.div>
    );
};


// --- DetailsView Component --- (MODIFIED SIGNIFICANTLY)
const DetailsView = ({
    file,
    options,
    setOptions,
    onCompress,
    onClear,
    error,
    processingStatus, // new prop: 'idle', 'uploading', 'compressing'
    uploadProgress,   // new prop
    compressionProgress, // new prop
    compressionStage // new prop
}) => {
    const [previewUrl, setPreviewUrl] = useState(null);
    const isLoading = processingStatus === 'uploading' || processingStatus === 'compressing';

    useEffect(() => {
        if (file && file.type.startsWith('image/')) {
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        }
        setPreviewUrl(null);
    }, [file]);

    const fileDetails = useMemo(() => file ? getFileTypeInfo(file.type) : null, [file]);
    
    let actionText = useMemo(() => {
        if (!fileDetails) return 'Process File';
        if (fileDetails.name === 'Image') return 'Optimize Image';
        if (fileDetails.name === 'PDF Document') return 'Compress PDF';
        if (fileDetails.name.toLowerCase().includes('video')) return 'Compress Video';
        if (fileDetails.name.toLowerCase().includes('audio')) return 'Compress Audio';
        return 'Create ZIP Archive';
    }, [fileDetails]);

    let progressBarStatusText = "";
    let currentProgressForBar = 0;

    if (processingStatus === 'uploading') {
        actionText = "Uploading...";
        progressBarStatusText = "Uploading file";
        currentProgressForBar = uploadProgress;
    } else if (processingStatus === 'compressing') {
        actionText = "Processing...";
        currentProgressForBar = compressionProgress;
        const lowerStage = compressionStage?.toLowerCase() || "";
        if (lowerStage.includes("preparing")) progressBarStatusText = "Preparing...";
        else if (lowerStage.includes("optimizing image")) progressBarStatusText = "Optimizing image...";
        else if (lowerStage.includes("compressing pdf")) progressBarStatusText = "Compressing PDF...";
        else if (lowerStage.includes("processing media") || lowerStage.includes("ffmpeg")) progressBarStatusText = "Processing media...";
        else if (lowerStage.includes("verifying") || lowerStage.includes("successful")) progressBarStatusText = "Finalizing...";
        else progressBarStatusText = "Compressing";
    }


    return (
        <motion.div
            key="details-processing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="bg-card border border-border p-6 rounded-xl text-card-foreground shadow-xl relative" // rounded-xl for modern feel
        >
            <button onClick={onClear} disabled={isLoading} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors p-1 rounded-full disabled:opacity-50 disabled:cursor-not-allowed">
                <CloseIcon size={20} />
            </button>
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                <div className="flex-shrink-0 w-28 h-28 sm:w-32 sm:h-32 bg-muted rounded-lg flex items-center justify-center border border-border">
                    {previewUrl ? <img src={previewUrl} alt="Preview" className="w-full h-full object-contain rounded-lg p-1" /> : <span className="text-muted-foreground/80 scale-150">{fileDetails?.icon || '❓'}</span>}
                </div>
                <div className="flex-grow text-center sm:text-left pt-1">
                    <h3 className="text-lg font-semibold text-foreground break-all leading-tight">{file.name}</h3>
                    <div className="text-sm text-muted-foreground mt-1.5 flex flex-col sm:flex-row sm:items-center gap-x-3 gap-y-1">
                        <span>{formatBytes(file.size)}</span>
                        <span className="hidden sm:inline text-xs">•</span>
                        <span>{fileDetails?.name || 'Unknown file type'}</span>
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {(file.type.startsWith('image/') || file.type === 'application/pdf') && !isLoading && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="mt-6 pt-6 border-t border-border">
                            <p className="text-base font-medium text-foreground mb-3">Compression Options</p>
                            {file.type.startsWith('image/') && <ImageOptions options={options} setOptions={setOptions} disabled={isLoading} />}
                            {file.type === 'application/pdf' && <PdfOptions options={options} setOptions={setOptions} disabled={isLoading} />}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {error && !isLoading && ( // Only show error if not loading, to prevent clash with progress bar
                <motion.p
                    initial={{ opacity:0, y:5 }} animate={{ opacity:1, y:0 }}
                    className="text-red-500 text-sm mt-4 text-center flex items-center justify-center gap-2">
                    <AlertTriangle size={16}/> {error}
                </motion.p>
            )}

            <button
                onClick={onCompress}
                disabled={isLoading}
                className={`w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 px-4 rounded-lg mt-6 transition-all duration-200 ease-in-out flex items-center justify-center gap-2
                            ${isLoading ? 'opacity-70 cursor-wait' : 'hover:scale-[1.01] active:scale-[0.99]'}`}
            >
                {isLoading && <Loader2 size={18} className="animate-spin"/>}
                {actionText}
            </button>

            {/* INTEGRATED PROGRESS BAR - Appears when isLoading is true */}
            <AnimatePresence>
                {isLoading && (
                    <IntegratedProgressBar
                        progress={currentProgressForBar}
                        statusText={progressBarStatusText}
                    />
                )}
            </AnimatePresence>
        </motion.div>
    );
};


// --- ImageOptions, PdfOptions --- (Keep as they are, or ensure 'disabled' prop works)
const ImageOptions = ({ options, setOptions, disabled }) => { /* ... same as before ... */ 
    const imageModes = [
        { mode: 'balanced', quality: 75, title: 'Balanced', description: 'Good quality, great compression.' },
        { mode: 'quality', quality: 90, title: 'High Quality', description: 'Visually lossless, light compression.' },
        { mode: 'compress', quality: 50, title: 'Max Compression', description: 'Smallest file size possible.' },
    ];
    return (
        <div className="space-y-3"> {/* Reduced space-y */}
            {/* <p className="text-sm font-medium text-muted-foreground">Image Optimization Mode</p> */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"> {/* Reduced gap */}
                {imageModes.map(modeInfo => (
                    <button
                        key={modeInfo.mode}
                        disabled={disabled}
                        onClick={() => setOptions({ ...options, quality: modeInfo.quality, mode: modeInfo.mode })}
                        className={`text-left p-3 rounded-md border transition-all duration-200 
                                    ${options.mode === modeInfo.mode ? 'bg-primary/10 border-primary ring-1 ring-primary' : 'bg-muted/50 hover:bg-muted/80 dark:bg-muted/30 dark:hover:bg-muted/50'} 
                                    ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        <p className="font-semibold text-sm text-foreground">{modeInfo.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{modeInfo.description}</p>
                    </button>
                ))}
            </div>
        </div>
    );
};

const PdfOptions = ({ options, setOptions, disabled }) => ( /* ... same as before ... */ 
    <div className="space-y-2">
        {/* <p className="text-sm font-medium text-muted-foreground">PDF Compression Preset</p> */}
        <div className="relative">
            <select
                id="preset"
                value={options.preset || 'ebook'}
                disabled={disabled}
                onChange={(e) => setOptions({ ...options, preset: e.target.value })}
                className={`appearance-none block w-full pl-3 pr-10 py-2.5 text-sm border-border bg-muted/50 dark:bg-muted/30 border rounded-md focus:outline-none focus:ring-1 focus:ring-offset-0 focus:ring-primary ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`} // text-sm
            >
                <option value="screen">Screen (Smallest)</option>
                <option value="ebook">eBook (Balanced)</option>
                <option value="printer">Printer (High Quality)</option>
                <option value="prepress">Prepress (Original)</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-muted-foreground">
                <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
            </div>
        </div>
    </div>
);


// --- SuccessView Component --- (Keep as is, or your preferred version)
const SuccessView = ({ result, onReset }) => { /* ... same as your preferred version ... */ 
    const wasCompressed = result && result.savedPercentage > 0;
    const [showConfetti, setShowConfetti] = useState(false);
    const successCardRef = useRef(null);
    const [cardDimensions, setCardDimensions] = useState({ x: 0, y: 0, width: 0, height: 0 });

    useEffect(() => {
        if (successCardRef.current) {
            setShowConfetti(true);
            const rect = successCardRef.current.getBoundingClientRect();
            setCardDimensions({
                x: rect.left,
                y: rect.top,
                width: rect.width,
                height: rect.height,
            });

            const timer = setTimeout(() => setShowConfetti(false), 4000);
            return () => clearTimeout(timer);
        }
    }, [result]);

    if (!result) return null;

    return (
        <motion.div 
            ref={successCardRef} 
            key="success" 
            initial={{opacity: 0, scale: 0.95}} 
            animate={{opacity: 1, scale: 1}} 
            exit={{opacity: 0, scale: 0.95}}
            className="bg-card border border-border p-8 rounded-xl text-card-foreground shadow-xl text-center relative overflow-hidden"
        >
            {showConfetti && typeof window !== 'undefined' && (
                <Confetti
                    recycle={false}
                    numberOfPieces={wasCompressed ? 150 : 50} // Less if not compressed
                    gravity={0.1}
                    width={window.innerWidth}
                    height={window.innerHeight}
                    initialVelocityX={wasCompressed ? { min: -7, max: 7 } : { min: -2, max: 2 }}
                    initialVelocityY={wasCompressed ? { min: -10, max: -3 }: { min: -5, max: -1 }}
                    confettiSource={{
                        w: 10,
                        h: 10,
                        x: cardDimensions.x + cardDimensions.width / 2,
                        y: cardDimensions.y + cardDimensions.height / 3,
                    }}
                    style={{ position: 'fixed', top: 0, left: 0, zIndex: 50 }}
                />
            )}
            <div className="relative z-10">
                <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center ${wasCompressed ? 'bg-green-100 dark:bg-green-500/10' : 'bg-blue-100 dark:bg-blue-500/10'}`}>
                    {wasCompressed ? (
                        <CheckCircle className="h-8 w-8 text-green-500" />
                    ) : (
                        <AlertTriangle className="h-8 w-8 text-blue-500" /> // Or an info icon
                    )}
                </div>
                <h3 className="text-2xl font-semibold mt-5">{wasCompressed ? 'Compression Successful!' : 'File Optimized!'}</h3>
                <p className="text-muted-foreground mt-1.5 text-sm">
                    {`Your file "${result.downloadName}" has been processed and should be downloading.`}
                </p>
                {wasCompressed && (
                    <div className="my-6 p-4 bg-muted/60 dark:bg-muted/30 rounded-lg border border-border/50 text-left text-sm">
                        <div className="flex justify-between items-center font-medium">
                            <span className="text-muted-foreground">Original Size</span>
                            <span className="text-foreground">{formatBytes(result.originalSize)}</span>
                        </div>
                        <div className="relative h-1.5 w-full bg-muted-foreground/20 rounded-full my-2.5 overflow-hidden">
                            <motion.div
                                className="absolute top-0 left-0 h-full bg-green-500 rounded-full"
                                initial={{ width: '100%' }}
                                animate={{ width: `${100 - (result.savedPercentage || 0)}%` }}
                                transition={{ duration: 0.8, ease: 'easeOut' }}
                            />
                        </div>
                        <div className="flex justify-between items-center text-green-600 dark:text-green-400 font-semibold">
                            <span>New Size</span>
                            <span>{formatBytes(result.newSize)}</span>
                        </div>
                        <p className="text-xs text-center text-muted-foreground font-medium mt-2.5">
                            You saved {formatBytes(result.originalSize - result.newSize)} ({result.savedPercentage}%)
                        </p>
                    </div>
                )}
                <button onClick={onReset} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 px-4 rounded-lg transition-opacity mt-4">Compress Another File</button>
            </div>
        </motion.div>
    );
};


// --- Main FileUploader Component ---
export default function FileUploader() {
    const [selectedFile, setSelectedFile] = useState(null);
    const [options, setOptions] = useState({});
    const {
        status,
        uploadProgress,
        compressionStage,
        compressionProgress,
        result,
        error,
        processFile,
        reset: resetProcessing,
        finalizeSuccess
    } = useFileProcessing();
    const { showNotification } = useNotification(); // Still used for download notification
    const downloadTriggeredRef = useRef(false);

    const handleFileSelect = (file) => {
        if (file) {
            resetProcessing();
            downloadTriggeredRef.current = false;
            setSelectedFile(file);
            if (file.type.startsWith('image/')) setOptions({ quality: 75, mode: 'balanced' });
            else if (file.type === 'application/pdf') setOptions({ preset: 'ebook' });
            else setOptions({});
        }
    };

    const handleCompressClick = () => {
        if (selectedFile) {
            processFile(selectedFile, options); // This will change the 'status'
        }
    };

    const handleReset = () => {
        setSelectedFile(null);
        setOptions({});
        resetProcessing();
        downloadTriggeredRef.current = false;
    };

    useEffect(() => {
        if (status === 'success_pending_download' && result?.fileToken && !downloadTriggeredRef.current) {
            downloadTriggeredRef.current = true;
            if (result.savedPercentage > 0) showNotification('Compression Complete! Download starting...');
            else showNotification('File is already optimized! Download starting...');
            
            const downloadUrl = `${API_BASE_URL}/compress/download/${result.fileToken}`;
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.setAttribute('download', result.downloadName || (selectedFile ? selectedFile.name : 'downloaded-file'));
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            finalizeSuccess();
        }
    }, [status, result, showNotification, selectedFile, finalizeSuccess]);


    const currentView = useMemo(() => {
        if (!selectedFile) {
            return <IdleView key="idle" onFileSelect={handleFileSelect} />;
        }

        // If processing (uploading or compressing) or if there's an error but still on details view context
        if (status === 'uploading' || status === 'compressing' || (status === 'idle' && selectedFile) || (status === 'error' && selectedFile)) {
            return <DetailsView
                key="details-active"
                file={selectedFile}
                options={options}
                setOptions={setOptions}
                onCompress={handleCompressClick}
                onClear={handleReset}
                error={error}
                processingStatus={status} // Pass current status
                uploadProgress={uploadProgress}
                compressionProgress={compressionProgress}
                compressionStage={compressionStage}
            />;
        }
        
        if (status === 'success' && result) {
            return <SuccessView key="success" result={result} onReset={handleReset} />;
        }
        
        // Fallback, though ideally covered by above states
        return <IdleView key="idle-fallback" onFileSelect={handleFileSelect} />;

    }, [selectedFile, status, uploadProgress, compressionStage, compressionProgress, result, error, options, handleFileSelect, handleCompressClick, handleReset]);

    return (
        <div className="w-full max-w-2xl mx-auto p-4 sm:p-2"> {/* Reduced padding around uploader */}
            <AnimatePresence mode="wait">
                {currentView}
            </AnimatePresence>
        </div>
    );
}