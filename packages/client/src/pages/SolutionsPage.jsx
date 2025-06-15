
import React from 'react';
import { motion } from 'framer-motion';
import { Users, Briefcase, GraduationCap } from 'lucide-react';
import SectionHeadline, { headlineVariants } from '../components/SectionHeadline'; // Import the new variant

const solutions = [
  { icon: <Users size={32} />, title: "For Individuals", description: "Quickly shrink photos from your last vacation or compress a large video for easy sharing with family and friends." },
  { icon: <Briefcase size={32} />, title: "For Professionals", description: "Optimize client presentations, reduce the size of design portfolios, and ensure your documents are always email-friendly." },
  { icon: <GraduationCap size={32} />, title: "For Students", description: "Compress research papers, submit large project files, and manage your digital coursework with unparalleled ease." },
];

const cardVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' } })
};

export default function SolutionsPage() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.2 } },
  };

  return (
    <motion.div 
      key="solutions-page"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      exit={{ opacity: 0 }} 
      className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8"
    >
      <motion.div variants={headlineVariants}>
        <SectionHeadline 
          title={<>Solutions for <span className="text-primary">Everyone</span></>} 
          subtitle="Whether you're a student, a professional, or just need to send a file, PocketFile has you covered." 
        />
      </motion.div>
      
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        {solutions.map((item, index) => (
          <motion.div 
            key={index}
            custom={index}
            variants={cardVariants}
            className="p-8 text-center bg-card/50 dark:bg-muted/30 border border-border rounded-xl h-full shadow-lg hover:shadow-primary/20 transition-shadow duration-300"
          >
            <div className="flex items-center justify-center h-16 w-16 mx-auto mb-6 bg-primary/10 text-primary rounded-full">{item.icon}</div>
            <h3 className="text-2xl font-bold text-foreground">{item.title}</h3>
            <p className="mt-4 text-muted-foreground">{item.description}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}