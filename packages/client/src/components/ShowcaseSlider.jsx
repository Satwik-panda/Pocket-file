
import React from 'react';
import { ReactCompareSlider, ReactCompareSliderImage } from 'react-compare-slider';
import { motion } from 'framer-motion';
import { MoveHorizontal } from 'lucide-react';

const sliderVariants = {
  hidden: { y: 30, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
};

const CustomHandle = () => (
    <div className="w-12 h-12 rounded-full bg-card/80 backdrop-blur-sm shadow-xl border-2 border-primary/50 flex items-center justify-center absolute top-1/2 -translate-y-1/2 group cursor-ew-resize">
        <div className="absolute top-[-100vh] bottom-[-100vh] w-0.5 bg-primary/70 group-hover:bg-primary transition-colors" />
        <MoveHorizontal size={28} className="text-primary transition-transform duration-300 group-hover:scale-110" />
    </div>
);

export default function ShowcaseSlider() {
  return (
    <motion.div
      variants={sliderVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      className="rounded-xl border border-border shadow-2xl overflow-hidden"
    >
      <ReactCompareSlider
        handle={<CustomHandle />}
        
     
        itemOne={
          <div className="relative h-full w-full">
            <ReactCompareSliderImage 
              src="/image.png" 
              alt="Original Image" 
            />
            <div className="absolute top-4 left-4 bg-card/80 backdrop-blur-sm text-card-foreground px-3 py-1.5 rounded-lg shadow-md">
              <p className="font-semibold">Original</p>
              <p className="text-sm font-bold">2.4 MB</p>
            </div>
          </div>
        }
        itemTwo={
          <div className="relative h-full w-full">
            <ReactCompareSliderImage 
              src="/image_compressed.png" 
              alt="Compressed Image" 
            />
            <div className="absolute top-4 right-4 bg-card/80 backdrop-blur-sm text-card-foreground px-3 py-1.5 rounded-lg shadow-md text-right">
              <p className="font-semibold text-primary">Compressed</p>
              <p className="text-sm font-bold">46.5 KB</p>
            </div>
          </div>
        }

        style={{ height: 'clamp(300px, 50vh, 600px)' }}
      />
    </motion.div>
  );
}