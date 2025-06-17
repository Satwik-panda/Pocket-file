import React from 'react';
import { motion } from 'framer-motion';
import FileUploader from '../components/FileUploader';
import Features from '../components/Features';
// import AnimatedHeadline from '../components/AnimatedHeadline'; // Assuming you removed this or replaced it
import IconCloud from '../components/IconCloud';
import ShowcaseSlider from '../components/ShowcaseSlider';
import SectionHeadline from '../components/SectionHeadline';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.2 } },
};
const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: "easeOut" } },
};

export default function HomePage() {
  return (
    // Reduced initial top padding of the entire page
    <div className="px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 md:pt-16">
      {/* SECTION 1: HERO */}
      <motion.div
        // Reduced vertical padding for the hero section
        className="flex flex-col items-center justify-center text-center py-12 md:py-16 lg:py-20"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div
          variants={itemVariants}
          className="mb-6 md:mb-8" // Slightly reduced bottom margin from h1
        >
          <h1 className="text-3xl font-bold tracking-tight text-foreground
                         sm:text-4xl
                         md:text-5xl
                         lg:text-[3.5rem]
                         leading-tight md:leading-snug">
            {/* Combined into a single span for simplicity if AnimatedHeadline is removed */}
            {/* If AnimatedHeadline is still there, revert to the two-span structure */}
            <span className="block">
              Tool to Compress <span className='text-primary'>Your Files!</span>
            </span>
          </h1>
        </motion.div>

        <motion.p
          variants={itemVariants}
          // Reduced top margin by reducing parent's mb and this element's effective top space
          className="max-w-xl mx-auto text-sm text-muted-foreground sm:text-base md:text-lg leading-relaxed"
        >
          No file size limits. No nonsense. Just a fast, free, and private way to optimize your files.
        </motion.p>

        <motion.div
          variants={itemVariants}
          className="mt-10 md:mt-12 w-full max-w-2xl relative" // Slightly reduced top margin
        >
          <IconCloud />
          <div className="relative z-10">
            <FileUploader />
          </div>
        </motion.div>
      </motion.div>

      {/* SECTION 2: FEATURES */}
      {/* Reduced vertical padding for sections */}
      <div className="max-w-7xl mx-auto py-12 md:py-16">
        <Features />
      </div>

      {/* SECTION 3: SHOWCASE */}
      {/* Reduced vertical padding for sections */}
      <div className="py-12 md:py-16">
        <SectionHeadline
          title={
            <>
              Powerful Compression, Visible <span className="text-primary">Quality</span>
            </>
          }
          subtitle="Slide to see the difference. Our algorithms maintain detail while drastically reducing file size."
        />
        {/* Slightly reduced top margin for the slider */}
        <div className="mt-8 md:mt-12 max-w-5xl mx-auto px-2 sm:px-0">
          <ShowcaseSlider />
        </div>
      </div>
    </div>
  );
}