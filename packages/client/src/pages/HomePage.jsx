
import React from 'react';
import { motion } from 'framer-motion';
import FileUploader from '../components/FileUploader';
import Features from '../components/Features';
import AnimatedHeadline from '../components/AnimatedHeadline';
import IconCloud from '../components/IconCloud';
import ShowcaseSlider from '../components/ShowcaseSlider'; 
import SectionHeadline from '../components/SectionHeadline';


const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.2 } } };
const itemVariants = { hidden: { y: 20, opacity: 0 }, visible: { y: 0, opacity: 1, transition: { duration: 0.6, ease: "easeOut" } } };

export default function HomePage() {
  return (
    <div className="px-4 sm:px-6 lg:px-8">
      {/* SECTION 1: HERO (remains the same) */}
      <motion.div className="flex flex-col items-center justify-center text-center py-20 md:py-24" variants={containerVariants} initial="hidden" animate="visible">
        <motion.div variants={itemVariants} className="mb-6">
          <h1 className="flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl text-center">
            <span>The Ultimate Tool to Compress Your</span>
            <span className="relative inline-block h-[1.2em] w-[270px] text-left"><AnimatedHeadline /></span>
          </h1>
        </motion.div>
        <motion.p variants={itemVariants} className="max-w-xl mx-auto text-base text-muted-foreground sm:text-lg">No file size limits. No nonsense. Just a fast, free, and private way to optimize your files.</motion.p>
        <motion.div variants={itemVariants} className="mt-12 w-full max-w-2xl relative">
          <IconCloud />
          <div className="relative z-10"><FileUploader /></div>
        </motion.div>
      </motion.div>

      <div className="max-w-7xl mx-auto"><Features /></div>

      <div className="py-20 md:py-28">
        <SectionHeadline
          title={
            <>
              Powerful Compression, Visible <span className="text-primary">Quality</span>
            </>
          }
          subtitle="Slide to see the difference. Our algorithms maintain detail while drastically reducing file size."
        />

        <div className="max-w-5xl mx-auto">
          <ShowcaseSlider />
        </div>

      

        
      </div>
    </div>
  );
}