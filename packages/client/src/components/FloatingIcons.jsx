
import React from 'react';
import { motion } from 'framer-motion';
import { FileImage, FileVideo, FileText, Archive } from 'lucide-react';

const iconVariants = {
  float: (i) => ({
    y: [0, -8, 0, 8, 0],
    transition: {
      duration: 4 + i * 0.5, 
      repeat: Infinity,
      ease: "easeInOut",
    },
  }),
};

const icons = [
  { icon: <FileImage size={24} />, position: 'top-0 left-0', custom: 1 },
  { icon: <FileVideo size={28} />, position: 'top-1/4 right-0', custom: 2 },
  { icon: <FileText size={20} />, position: 'bottom-1/4 left-[-20px]', custom: 3 },
  { icon: <Archive size={26} />, position: 'bottom-0 right-[-10px]', custom: 4 },
];

export default function FloatingIcons() {
  return (
    <div className="absolute inset-0 w-full h-full -z-10 hidden lg:block">
      {icons.map((item, i) => (
        <motion.div
          key={i}
          className={`absolute text-muted-foreground/30 ${item.position}`}
          custom={item.custom}
          variants={iconVariants}
          animate="float"
        >
          {item.icon}
        </motion.div>
      ))}
    </div>
  );
}