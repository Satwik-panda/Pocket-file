
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const words = ["Images", "Videos", "PDFs", "Documents", "Archives"];

const wordVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.3, ease: 'easeIn' } },
};

export default function AnimatedHeadline() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prevIndex) => (prevIndex + 1) % words.length);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={words[index]}
        variants={wordVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="absolute inset-0 bg-clip-text text-transparent bg-gradient-to-r from-primary to-cyan-400"
      >
        {words[index]}
      </motion.span>
    </AnimatePresence>
  );
}