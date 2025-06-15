
import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ParticleIcon = ({ isAnimating }) => {
  const particleCount = 20;

  const particles = useMemo(() => {
    return Array.from({ length: particleCount }).map(() => ({
      x: (Math.random() - 0.5) * 150,
      y: (Math.random() - 0.5) * 150,
      scale: Math.random() * 0.5 + 0.5,
      duration: Math.random() * 0.4 + 0.3,
    }));
  }, []);

  return (
    <AnimatePresence>
      {isAnimating && (
        <>
          {particles.map((props, i) => (
            <motion.div
              key={i}
              className="absolute bg-primary rounded-full z-0" 
              style={{ width: '8px', height: '8px' }}
              initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              animate={{ x: props.x, y: props.y, scale: 0, opacity: 0 }}
              transition={{ duration: props.duration, ease: 'easeOut' }}
            />
          ))}
        </>
      )}
    </AnimatePresence>
  );
};

export default ParticleIcon;