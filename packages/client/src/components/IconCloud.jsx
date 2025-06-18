import React from 'react';
import { motion } from 'framer-motion';
import {
  FileImage, FileVideo, FileText, Archive, FileAudio, Code,
  FileSpreadsheet, FileJson, FileType, FileLock2
} from 'lucide-react';

const iconsData = [
  { id: 'fi', comp: FileImage, size: 'h-16 w-16', position: 'top-[10%] left-[15%]', duration: 5 + Math.random() * 3 },
  { id: 'fv', comp: FileVideo, size: 'h-20 w-20', position: 'top-[15%] right-[10%]', duration: 5 + Math.random() * 3 },
  { id: 'ft', comp: FileText, size: 'h-14 w-14', position: 'top-[40%] left-[5%]', duration: 5 + Math.random() * 3 },
  { id: 'ar', comp: Archive, size: 'h-16 w-16', position: 'bottom-[10%] right-[15%]', duration: 5 + Math.random() * 3 },
  { id: 'fa', comp: FileAudio, size: 'h-12 w-12', position: 'bottom-[15%] left-[20%]', duration: 5 + Math.random() * 3 },
  { id: 'co', comp: Code, size: 'h-10 w-10', position: 'top-[50%] right-[2%]', duration: 5 + Math.random() * 3 },
  { id: 'fj', comp: FileJson, size: 'h-12 w-12', position: 'bottom-[30%] right-[30%]', duration: 5 + Math.random() * 3 },
  { id: 'fs', comp: FileSpreadsheet, size: 'h-14 w-14', position: 'top-[5%] right-[35%]', duration: 5 + Math.random() * 3 },
  { id: 'fty',comp: FileType, size: 'h-10 w-10', position: 'bottom-[5%] left-[45%]', duration: 5 + Math.random() * 3 },
  { id: 'fl', comp: FileLock2, size: 'h-12 w-12', position: 'top-[70%] left-[25%]', duration: 5 + Math.random() * 3 },
];

export default function IconCloud() {
  return (
    <div className="absolute inset-0 w-full h-full -z-10 pointer-events-none">
      {iconsData.map((item) => {
        const IconComponent = item.comp;
        return (
          <motion.div
            key={item.id}
            className={`absolute ${item.position} text-muted-foreground/40 dark:text-muted-foreground/30`}
            initial={{ opacity: 1, scale: 1, y: 0 }}
            animate={{
              y: [0, -10, 0, 10, 0],
              opacity: 1, // Explicitly keep opacity at 1 during animation
              scale: 1,   // Explicitly keep scale at 1
            }}
            transition={{
              duration: item.duration,
              repeat: Infinity,
              ease: "linear", // Using linear to ensure no weird easing dips opacity
            }}
          >
            <IconComponent className={`${item.size}`} />
          </motion.div>
        );
      })}
    </div>
  );
}