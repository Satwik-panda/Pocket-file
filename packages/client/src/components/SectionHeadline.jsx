
import React from 'react';
import { motion } from 'framer-motion';

export const headlineVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: 'easeOut' } },
};

export default function SectionHeadline({ title, subtitle }) {
  return (
    <div className="text-center mb-16">
      <h2 className="text-4xl font-extrabold text-foreground sm:text-5xl tracking-tight">
        {title}
      </h2>
      <p className="mt-4 max-w-2xl mx-auto text-lg text-muted-foreground">
        {subtitle}
      </p>
    </div>
  );
}