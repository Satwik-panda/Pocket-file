import React from 'react';
import { motion } from 'framer-motion'; 
export const headlineVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
};

export default function SectionHeadline({ title, subtitle }) {
  return (
    <div className="text-center mb-12 md:mb-16"> 
      
      <h2 className="text-3xl font-semibold tracking-tight text-foreground 
                     sm:text-4xl 
                     lg:text-5xl">
        {title}
      </h2>
     
      {subtitle && ( 
        <p className="mt-4 max-w-2xl mx-auto text-base text-muted-foreground 
                       sm:text-lg 
                       leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}