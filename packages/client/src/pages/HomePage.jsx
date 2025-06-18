import React from 'react';
import { motion } from 'framer-motion';
import FileUploader from '../components/FileUploader';
import Features from '../components/Features';
import IconCloud from '../components/IconCloud';
import ShowcaseSlider from '../components/ShowcaseSlider';
import SectionHeadline from '../components/SectionHeadline';
import AboutPage from "../pages/AboutPage";

const contentItemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

const staggerContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.3,
    },
  },
};

export default function HomePage() {
  return (
    <motion.div
      className="px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 md:pt-32 overflow-x-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex flex-col items-center justify-center text-center py-12 md:py-16 relative">
        <IconCloud />
        <motion.div
          className="relative z-[5] w-full"
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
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
        </motion.div>
      </div>
      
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