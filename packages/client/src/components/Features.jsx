
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Infinity, Zap, FileImage, FileText } from 'lucide-react';
import Folder from './Folder';
import ParticleIcon from './ParticleIcon'; 

const FeatureCard = ({ icon, title, description, custom }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  const cardVariants = {
    hidden: { y: 30, opacity: 0 },
    visible: (i) => ({ y: 0, opacity: 1, transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' } }),
  };

  const handleClick = () => {
    setIsClicked(true);
    setTimeout(() => setIsClicked(false), 800);
  };

  return (
    <motion.div
      custom={custom}
      variants={cardVariants}
      onClick={handleClick}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="relative p-8 rounded-xl border border-border bg-card/50 dark:bg-muted/30 overflow-hidden text-center cursor-pointer"
      whileHover={{ y: -5, transition: { duration: 0.2 } }} 
    >
      <div className="relative flex items-center justify-center h-20 w-20 mx-auto mb-6">

        <ParticleIcon isAnimating={isClicked} />

        <motion.div
          className="relative z-10" 
          animate={{
            scale: isClicked ? 1.25 : (isHovered ? 1.1 : 1),
            rotate: isClicked ? -8 : (isHovered ? 5 : 0),
          }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          {icon}
        </motion.div>
      </div>

      <h3 className="text-xl font-bold text-foreground">{title}</h3>
      <p className="text-muted-foreground mt-2">{description}</p>
    </motion.div>
  );
};

export default function Features() {
  const featureList = [
    { icon: <Folder size={0.7} />, title: "All-in-One Toolkit", description: "One place for all your image, document, and archive needs." },
    { icon: <Infinity size={48} className="text-primary" />, title: "Truly No Limits", description: "Compress files of any size without restrictions or sign-ups." },
    { icon: <ShieldCheck size={48} className="text-primary" />, title: "Privacy First", description: "Your files are automatically deleted from our servers within one hour." },
    { icon: <Zap size={48} className="text-primary" />, title: "Blazing Fast", description: "Our modern infrastructure processes your files at incredible speed." },
    { icon: <FileImage size={48} className="text-primary" />, title: "Optimized for Images", description: "Advanced algorithms for perfect quality and file size." },
    { icon: <FileText size={48} className="text-primary" />, title: "Powerful PDF Tools", description: "Drastically reduce PDF file sizes while maintaining readability." },
  ];

  return (
    <section className="w-full py-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-foreground sm:text-4xl">
          Why Choose CompressFile
          <motion.span
            className="ml-2 inline-block bg-gradient-to-r from-primary via-cyan-300 to-primary bg-[length:200%_auto] bg-clip-text text-transparent animate-shine"
            whileHover={{
              rotate: [0, 15, -10, 15, 0],
              transition: { duration: 0.5, repeat: 0 }
            }}
          >
            ?
          </motion.span>
        </h2>        <p className="mt-4 text-lg text-muted-foreground">A tool built for efficiency and peace of mind.</p>
      </div>
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {featureList.map((feature, index) => (
          <FeatureCard
            key={index}
            custom={index}
            icon={feature.icon}
            title={feature.title}
            description={feature.description}
          />
        ))}
      </motion.div>
    </section>
  );
}