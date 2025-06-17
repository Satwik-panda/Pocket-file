import React, { useRef, useEffect, useState } from 'react'; // Added useRef, useEffect, useState
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useNotification } from '../context/AppContext'; // Ensure this path is correct
import { X } from 'lucide-react';

export default function SuccessBanner() {
  const { notification, hideNotification } = useNotification();
  const bannerRef = useRef(null);
  const [bannerDimensions, setBannerDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (notification && bannerRef.current) {
      // Get dimensions of the banner itself for more accurate confetti
      const rect = bannerRef.current.getBoundingClientRect();
      setBannerDimensions({ width: rect.width, height: rect.height + 50 }); // Add some extra height for confetti to fall
    }
  }, [notification]); // Re-calculate when notification (and thus banner) appears

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          ref={bannerRef} // Add ref to the main motion div
          initial={{ y: -150, opacity: 0 }} // Increased initial y for a more noticeable entry
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -150, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 20 }} // Adjusted spring for smoother feel
          // Responsive positioning and width:
          // - Default: 20px from top, inset-x-4 (1rem padding on sides for small screens)
          // - sm and up: 80px from top (top-20), centered with max-width
          className="fixed top-5 inset-x-4 sm:top-20 sm:left-1/2 sm:-translate-x-1/2 sm:inset-x-auto z-[100] w-auto sm:w-full sm:max-w-lg"
          // z-[100] to ensure it's on top of most other elements
        >
          <div className="relative bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
            {/* Conditionally render Confetti and use bannerDimensions */}
            {bannerDimensions.width > 0 && (
              <Confetti
                recycle={false}
                numberOfPieces={100} // Reduced slightly for performance, adjust as needed
                tweenDuration={6000} // Slightly longer
                gravity={0.08}      // Softer gravity
                width={bannerDimensions.width} // Use actual banner width
                height={bannerDimensions.height} // Use calculated height
                className="absolute top-0 left-0" // Positioned within the banner
                style={{ zIndex: 0 }} // Ensure confetti is behind content
              />
            )}

            <div className="relative z-10 p-4 flex items-center space-x-3 sm:space-x-4"> {/* Reduced space-x for smaller screens */}
              <div className="flex-shrink-0 bg-green-500/10 w-10 h-10 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              <div className="flex-grow min-w-0"> {/* Added min-w-0 for better text wrapping */}
                <p className="font-semibold text-foreground truncate">{notification}</p> {/* Added truncate for very long messages */}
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