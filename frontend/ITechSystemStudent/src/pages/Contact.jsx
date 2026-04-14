import React, { useEffect, useState } from 'react';
import { MapPin, Phone, Mail } from 'lucide-react';
import { motion } from 'framer-motion';
import { submitContactMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Contact = () => {
  const { student } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!student) {
      return;
    }

    setFormData((prev) => ({
      ...prev,
      name: prev.name || student.name || '',
      email: prev.email || student.email || '',
      phone: prev.phone || student.phone || '',
    }));
  }, [student]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await submitContactMessage(formData);
      setSubmitted(true);
      setFormData((prev) => ({
        ...prev,
        subject: '',
        message: '',
      }));
      setTimeout(() => setSubmitted(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-base py-20 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-text mb-4">Get In Touch</h1>
          <p className="text-lg text-text/80 max-w-2xl mx-auto">
            Have questions about our courses or admission process? We're here to help!
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-12 bg-white rounded-3xl shadow-sm border border-nav/20 overflow-hidden">
          
          {/* Contact Info */}
          <div className="w-full lg:w-1/3 bg-nav p-12 text-text flex flex-col justify-between">
            <div>
              <h2 className="text-3xl font-bold mb-8">Contact Information</h2>
              <div className="space-y-8">
                <div className="flex items-start">
                  <MapPin size={24} className="mt-1 mr-4 text-primary" />
                  <div>
                    <h3 className="font-bold text-xl mb-1 text-text">Our Location</h3>
                    <p className="text-text/80 leading-relaxed font-medium">
                      09, Sumangal Luxuria, 3rd Floor, Next to Westside, Yeolekar Mala, College Road, Nashik - 422005
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <Phone size={24} className="mt-1 mr-4 text-primary" />
                  <div>
                    <h3 className="font-bold text-xl mb-1 text-text">Phone Numbers</h3>
                    <p className="text-text/80 font-medium">9422248005 <br/> 9834975865</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <Mail size={24} className="mt-1 mr-4 text-primary" />
                  <div>
                    <h3 className="font-bold text-xl mb-1 text-text">Email Address</h3>
                    <p className="text-text/80 font-medium">info@itechnasik.com</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="w-full lg:w-2/3 p-12 lg:pr-24">
            <h2 className="text-3xl font-bold text-text mb-8">Send us a message</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-text/80 mb-2">Your Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full bg-base border border-nav/30 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    placeholder="John Doe"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-text/80 mb-2">Your Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className="w-full bg-base border border-nav/30 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    placeholder="john@example.com"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-text/80 mb-2">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full bg-base border border-nav/30 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  placeholder="9876543210"
                  disabled={submitting}
                />
                </div>
              
              <div>
                <label className="block text-sm font-bold text-text/80 mb-2">Subject</label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  className="w-full bg-base border border-nav/30 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  placeholder="Admission Inquiry"
                  disabled={submitting}
                />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-text/80 mb-2">Message</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows="5"
                  className="w-full bg-base border border-nav/30 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  placeholder="Hello, I'd like to know more about..."
                  disabled={submitting}
                ></textarea>
              </div>
              
              <button
                type="submit"
                className="w-full md:w-auto bg-primary hover:bg-primary-hover text-white font-bold py-3 px-8 rounded-xl shadow-md transition-transform transform hover:-translate-y-1 disabled:opacity-60 disabled:transform-none"
                disabled={submitting}
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>

              {submitted && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 p-4 bg-primary text-white rounded-xl shadow-md text-center font-bold"
                >
                  Message sent successfully! We will get back to you soon.
                </motion.div>
              )}
            </form>
          </div>
        </div>

        {/* Map Section */}
        <div className="mt-16 bg-white rounded-3xl shadow-xl overflow-hidden border border-nav/20">
          <h2 className="text-3xl font-bold text-text p-8 pb-4 text-center">Find Us Here 📍</h2>
          <div className="w-full h-[400px] hover:shadow-2xl transition-shadow duration-300">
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

export default Contact;
