
import React from 'react';
import { motion } from 'framer-motion';
import { Target, Lock, Heart, Zap } from 'lucide-react';
import SectionHeadline, { headlineVariants } from '../components/SectionHeadline';

const missionPoints = [
  { icon: <Target />, title: "A Simple Idea", description: "In a world of complex tools with hidden fees and frustrating limits, we wanted to create something different. PocketFile was born from a single mission: to make file compression easy, free, and completely private for everyone." },
  { icon: <Lock />, title: "Your Privacy is Paramount", description: "We are committed to respecting your data. Your files are processed in memory and are permanently deleted from our servers within one hour. We don't track you, we don't sell your data, and we don't have a premium version. Ever." },
  { icon: <Zap />, title: "Built for Power & Speed", description: "Using a powerful combination of server-side tools like FFmpeg, Ghostscript, and Sharp, we can handle any file you throw at us, from large videos to multi-page PDFs, with incredible efficiency." },
  { icon: <Heart />, title: "A Passion Project", description: "This project is a testament to the power of open-source software and a love for building tools that genuinely help people. Thank you for being a part of our journey. Your support and feedback are invaluable." },
];

const MissionStep = ({ icon, title, description, isLast }) => {
  return (
    <div className="flex">
      <div className="flex flex-col items-center mr-6">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary border-2 border-primary/20">{icon}</div>
        {!isLast && <div className="w-px h-full bg-border" />}
      </div>
      <div className="pb-16">
        <h3 className="text-xl font-bold text-foreground">{title}</h3>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </div>
    </div>
  );
};

export default function AboutPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2, delayChildren: 0.2 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -30 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.5, ease: 'easeOut' } },
  };

  return (
    <motion.div 
      key="about-page"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0 }} 
      className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8"
    >
      <motion.div variants={headlineVariants}>
        <SectionHeadline 
          title="Our Mission" 
          subtitle={<>Simplicity, Privacy, and <span className="text-primary">Power.</span></>} 
        />
      </motion.div>
      
      <div className="mt-12">
        {missionPoints.map((point, index) => (
          <motion.div key={index} variants={itemVariants}>
            <MissionStep
              icon={point.icon}
              title={point.title}
              description={point.description}
              isLast={index === missionPoints.length - 1}
            />
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}