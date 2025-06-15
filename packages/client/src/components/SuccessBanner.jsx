
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Confetti from 'react-confetti';
import { useNotification } from '../context/AppContext';
import { X } from 'lucide-react';

export default function SuccessBanner() {
  const { notification, hideNotification } = useNotification();

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 25 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-lg"
        >
          <div className="relative bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
            <Confetti
              recycle={false}
              numberOfPieces={150}
              tweenDuration={5000}
              gravity={0.12}
              width={500} 
              height={300} 
              className="absolute top-0 left-1/2 -translate-x-1/2"
            />

            <div className="relative z-10 p-4 flex items-center space-x-4">
              <div className="flex-shrink-0 bg-green-500/10 w-10 h-10 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              <div className="flex-grow">
                <p className="font-semibold text-foreground">{notification}</p>
                <p className="text-sm text-muted-foreground">Your download has started automatically.</p>
              </div>
              <button onClick={hideNotification} className="p-1 rounded-full hover:bg-muted">
                <X size={18} className="text-muted-foreground" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}