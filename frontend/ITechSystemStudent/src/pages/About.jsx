import React from 'react';
import { ShieldCheck, Award, Briefcase, Users, Star } from 'lucide-react';
import { motion } from 'framer-motion';

const About = () => {
  return (
    <div className="bg-base">
      {/* Header */}
      <div className="bg-nav text-text py-24 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-20 rounded-full blur-3xl"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <motion.h1 
            className="text-4xl md:text-5xl font-bold mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            About I-Tech System
          </motion.h1>
          <p className="text-xl max-w-2xl mx-auto text-text/70">
            Leading IT Training & Services providing company in Nashik, empowering students since 2007.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <h2 className="text-3xl font-bold text-text mb-6">Our Journey</h2>
            <p className="text-lg text-text/80 mb-6 leading-relaxed">
              Established in 2007, I-Tech System is among the best IT training institutes in INDIA. Registered under Micro, Small and Medium Enterprises (MSME), Govt. of India, and an ISO 9001:2015 certified company by UGAC, USA.
            </p>
            <p className="text-lg text-text/80 mb-8 leading-relaxed">
              We offer a unique approach to training by combining step-by-step practical assignments ensuring that students receive the most comprehensive hands-on instruction.
            </p>
            
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-nav/20 text-center shadow-sm">
                <Users size={32} className="mx-auto text-primary mb-3" />
                <h3 className="text-3xl font-bold text-text mb-1">10k+</h3>
                <p className="text-sm font-bold text-text/80">Students Trained</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-nav/20 text-center shadow-sm">
                <Star size={32} className="mx-auto text-primary mb-3" />
                <h3 className="text-3xl font-bold text-text mb-1">15+</h3>
                <p className="text-sm font-bold text-text/80">Years of Experience</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="bg-white p-8 rounded-3xl border border-nav/20 shadow-sm flex items-start gap-4">
              <ShieldCheck size={48} className="text-primary shrink-0" />
              <div>
                <h3 className="text-xl font-bold text-text mb-2">ISO 9001:2015 Certified</h3>
                <p className="text-text/80">Global standard certification ensuring quality education and operational excellence.</p>
              </div>
            </div>
            
            <div className="bg-white p-8 rounded-3xl border border-nav/20 shadow-sm flex items-start gap-4">
              <Award size={48} className="text-primary shrink-0" />
              <div>
                <h3 className="text-xl font-bold text-text mb-2">MSME Govt. of India</h3>
                <p className="text-text/80">Registered and recognized by the Government of India for educational operations.</p>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-nav/20 shadow-sm flex items-start gap-4">
              <Briefcase size={48} className="text-primary shrink-0" />
              <div>
                <h3 className="text-xl font-bold text-text mb-2">Corporate Training</h3>
                <p className="text-text/80">Expertise in training employees in Government, Semi-Government, and MNC companies.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Map Section */}
        <div className="mt-16 bg-white rounded-3xl shadow-lg border border-nav/20 p-8">
          <h2 className="text-3xl font-bold text-text mb-6 text-center">Find Us Here 📍</h2>
          <div className="w-full h-[300px] rounded-2xl overflow-hidden hover:scale-[1.02] transition-transform duration-300">
            <iframe 
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d937.2935513777004!2d73.76198854002207!3d20.001201993912606!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bddeb9bbeb0e9c7%3A0x40a52546ee71a3a8!2sI-Tech%20System!5e0!3m2!1sen!2sin!4v1774358989286!5m2!1sen!2sin" 
              width="100%" 
              height="100%" 
              style={{ border: 0 }} 
              allowFullScreen="" 
              loading="lazy" 
              referrerPolicy="no-referrer-when-downgrade">
            </iframe>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
