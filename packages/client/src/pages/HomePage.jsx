// File: src/pages/HomePage.jsx
import React from 'react';
import { motion } from 'framer-motion';
import FileUploader from '../components/FileUploader';
import Features from '../components/Features';
import IconCloud from '../components/IconCloud'; // This is our static, always-animating background
import ShowcaseSlider from '../components/ShowcaseSlider';
import SectionHeadline from '../components/SectionHeadline';
import AboutPage from "../pages/AboutPage";

// Variants for content items (headline, uploader)
const contentItemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

// Variants for a container that staggers its direct motion children
const staggerContainerVariants = {
  hidden: {}, // Parent container doesn't need to be hidden itself if page handles initial fade
  visible: {
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.3, // Delay after its own parent (e.g., page) becomes visible
    },
  },
};

export default function HomePage() {
  return (
    // Outermost container for the page - can have a simple fade-in if desired
    <motion.div
      className="px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 md:pt-32 overflow-x-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Hero Section Container - regular div, NOT a motion component that starts hidden */}
      <div className="flex flex-col items-center justify-center text-center py-12 md:py-16 relative">
        {/* IconCloud is rendered directly. It's always part of the layout. */}
        {/* Its internal animations start as soon as it mounts. */}
        <IconCloud />

        {/* This motion.div is for staggering the ACTUAL content over the IconCloud */}
        <motion.div
          className="relative z-[5] w-full" // z-index ensures content is on top
          variants={staggerContainerVariants}
          initial="hidden" // Content starts hidden
          animate="visible"  // Content animates in, staggered
        >
          <motion.div
            variants={contentItemVariants}
            className="mb-6 md:mb-8 w-full max-w-4xl mx-auto"
          >
            <h1 className="text-3xl font-medium tracking-tight text-foreground
                           sm:text-4xl
                           md:text-5xl
                           lg:text-[3.25rem]
                           leading-tight sm:leading-tight">
              <span className="block">
                Compress <span className='font-semibold text-primary'>Any File</span> Instantly & Easily.
              </span>
            </h1>
          </motion.div>

          <motion.div
            variants={contentItemVariants}
            className="mt-8 md:mt-10 w-full max-w-2xl mx-auto"
          >
            <FileUploader />
          </motion.div>
        </motion.div> {/* End of content stagger container */}
      </div> {/* End of Hero Section Container */}
      
      <div className="max-w-7xl mx-auto py-12 md:py-16">
        <Features />
      </div>

      <div className="py-12 md:py-16">
        <SectionHeadline
          title={
            <>
              Powerful Compression, <span className="font-semibold text-primary">Visible Quality</span>
            </>
          }
          subtitle="Slide to see the difference. Our algorithms maintain detail while drastically reducing file size."
        />
        <div className="mt-8 md:mt-12 max-w-5xl mx-auto px-2 sm:px-0">
          <ShowcaseSlider />
        </div>
      </div>

      <AboutPage/>
    </motion.div>
  );
}