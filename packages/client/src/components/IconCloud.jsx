// File: src/components/IconCloud.jsx
import React from 'react';
import { motion } from 'framer-motion';
import { 
  FileImage, FileVideo, FileText, Archive, FileAudio, Code, 
  FileSpreadsheet, FileJson, FileType, FileLock2 
} from 'lucide-react';

const icons = [
  { icon: FileImage, size: 'h-16 w-16', position: 'top-[10%] left-[15%]', delay: 0.2, duration: 5 },
  { icon: FileVideo, size: 'h-20 w-20', position: 'top-[15%] right-[10%]', delay: 0.5, duration: 6 },
  { icon: FileText, size: 'h-14 w-14', position: 'top-[40%] left-[5%]', delay: 0.8, duration: 7 },
  { icon: Archive, size: 'h-16 w-16', position: 'bottom-[10%] right-[15%]', delay: 0.3, duration: 5.5 },
  { icon: FileAudio, size: 'h-12 w-12', position: 'bottom-[15%] left-[20%]', delay: 1, duration: 6.5 },
  { icon: Code, size: 'h-10 w-10', position: 'top-[50%] right-[2%]', delay: 0.6, duration: 8 },
  { icon: FileJson, size: 'h-12 w-12', position: 'bottom-[30%] right-[30%]', delay: 0.1, duration: 5 },
  { icon: FileSpreadsheet, size: 'h-14 w-14', position: 'top-[5%] right-[35%]', delay: 0.7, duration: 7.5 },
  { icon: FileType, size: 'h-10 w-10', position: 'bottom-[5%] left-[45%]', delay: 0.4, duration: 6 },
  { icon: FileLock2, size: 'h-12 w-12', position: 'top-[70%] left-[25%]', delay: 0.9, duration: 8.5 },
];

const iconVariants = {
  float: (custom) => ({
    y: [ '0rem', '-0.75rem', '0rem', '0.75rem', '0rem' ],
    x: [ '0rem', '0.3rem', '0rem', '-0.3rem', '0rem' ],
    opacity: [0.7, 0.9, 0.7, 0.5, 0.7],
    transition: {
      delay: custom.delay,
      duration: custom.duration,
      repeat: Infinity,
      ease: "easeInOut",
    },
  }),
  // Using "float" as both initial and animate target for continuous loop from start
};

export default function IconCloud() {
  return (
    <div className="absolute inset-0 w-full h-full -z-10 pointer-events-none">
      {icons.map((item, index) => {
        const IconComponent = item.icon;
        return (
          <motion.div
            key={`icon-cloud-item-${index}`}
            className={`absolute ${item.position} text-muted-foreground/40 dark:text-muted-foreground/30`}
            custom={{ delay: item.delay, duration: item.duration }}
            variants={iconVariants}
            initial="float" // Start in the 'float' state which defines the animation
            animate="float" // Keep it in the 'float' state to ensure loop
          >
            <IconComponent className={`${item.size}`} />
          </motion.div>
        );
      })}
    </div>
  );
}