import React, { useRef, useEffect, useState } from 'react'; 
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useNotification } from '../context/AppContext'; 
import { X } from 'lucide-react';

export default function SuccessBanner() {
  const { notification, hideNotification } = useNotification();
  const bannerRef = useRef(null);
  const [bannerDimensions, setBannerDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (notification && bannerRef.current) {
      const rect = bannerRef.current.getBoundingClientRect();
      setBannerDimensions({ width: rect.width, height: rect.height + 50 }); 
    }
  }, [notification]); 

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          ref={bannerRef} 
          initial={{ y: -150, opacity: 0 }} 
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -150, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 20 }} 
          className="fixed top-5 inset-x-4 sm:top-20 sm:left-1/2 sm:-translate-x-1/2 sm:inset-x-auto z-[100] w-auto sm:w-full sm:max-w-lg"
        
        >
          <div className="relative bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
            {bannerDimensions.width > 0 && (
              <Confetti
                recycle={false}
                numberOfPieces={100} 
                tweenDuration={6000}
                gravity={0.08}      
                width={bannerDimensions.width}
                height={bannerDimensions.height} 
                className="absolute top-0 left-0" 
                style={{ zIndex: 0 }} 
              />
            )}

            <div className="relative z-10 p-4 flex items-center space-x-3 sm:space-x-4"> 
              <div className="flex-shrink-0 bg-green-500/10 w-10 h-10 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              <div className="flex-grow min-w-0"> 
                <p className="font-semibold text-foreground truncate">{notification}</p> 
                <p className="text-sm text-muted-foreground">Your download has started.</p>
              </div>
              <button 
                onClick={hideNotification} 
                className="p-1.5 sm:p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors"
                aria-label="Close notification"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}