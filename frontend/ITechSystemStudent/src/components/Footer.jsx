import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, ArrowRight } from 'lucide-react';
import logo from '../assets/images/logo.jpeg';
import facebook from '../assets/images/sociallogo/facebook.png';
import instagram from '../assets/images/sociallogo/instagram.png';
import twitter from '../assets/images/sociallogo/twitter.png';
import youtube from '../assets/images/sociallogo/youtube.png';

const Footer = () => {
  return (
    <footer className="mt-8 bg-[#07111f] text-white">
      <div className="section-shell py-14 lg:py-16">
        <div className="grid gap-8 rounded-4xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl lg:grid-cols-[1.1fr_0.75fr_0.9fr] lg:p-10">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <img src={logo} alt="I-Tech System" className="h-12 w-50 rounded-lg object-cover ring-1 ring-white/15" />
            </div>
            <p className="max-w-xl text-sm leading-7 text-white/70">
              I-Tech System provides practical IT training with live projects, expert mentorship, and placement-focused support to help students build successful careers.
            </p>

            <div className="flex flex-wrap gap-3 text-sm text-white/70">
              <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2">MSME registered</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2">ISO 9001:2015</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2">Placement support</span>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold">Quick Links</h3>
            <div className="flex flex-col gap-3 text-sm text-white/70">
              <Link to="/" className="inline-flex items-center gap-2 transition hover:text-white">
                <ArrowRight size={14} /> Home
              </Link>
              <Link to="/courses" className="inline-flex items-center gap-2 transition hover:text-white">
                <ArrowRight size={14} /> Courses
              </Link>
              <Link to="/about" className="inline-flex items-center gap-2 transition hover:text-white">
                <ArrowRight size={14} /> About Us
              </Link>
              <Link to="/contact" className="inline-flex items-center gap-2 transition hover:text-white">
                <ArrowRight size={14} /> Contact Us
              </Link>
            </div>

            <div className="pt-2">
              <h3 className="mb-3 text-lg font-bold">Social</h3>
              <div className="flex gap-3">
                <a href="#" className="transition hover:-translate-y-1">
                  <img src={facebook} alt="Facebook" className="h-10 w-10 rounded-full object-cover" />
                </a>
                <a href="#" className="transition hover:-translate-y-1">
                  <img src={instagram} alt="Instagram" className="h-10 w-10 rounded-full object-cover" />
                </a>
                <a href="#" className="transition hover:-translate-y-1">
                  <img src={twitter} alt="Twitter" className="h-10 w-10 rounded-full object-cover" />
                </a>
                <a href="#" className="transition hover:-translate-y-1">
                  <img src={youtube} alt="YouTube" className="h-10 w-10 rounded-full object-cover" />
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold">Contact & Location</h3>
            <ul className="space-y-4 text-sm text-white/72">
              <li className="flex gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-[#7cc3ff]" />
                <span>09, Sumangal Luxuria, 3rd Floor, Next to Westside, Yeolekar Mala, College Road, Nashik - 422005</span>
              </li>
              <li className="flex gap-3 items-center">
                <Phone size={18} className="shrink-0 text-[#7cc3ff]" />
                <span>9422248005, 9834975865</span>
              </li>
              <li className="flex gap-3 items-center">
                <Mail size={18} className="shrink-0 text-[#7cc3ff]" />
                <span>info@itechnasik.com</span>
              </li>
            </ul>

            <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-[0_20px_40px_rgba(0,0,0,0.22)]">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d937.2935513777004!2d73.76198854002207!3d20.001201993912606!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bddeb9bbeb0e9c7%3A0x40a52546ee71a3a8!2sI-Tech%20System!5e0!3m2!1sen!2sin!4v1774358989286!5m2!1sen!2sin"
                width="100%"
                height="180"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="I-Tech System location"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-6 text-center text-sm text-white/55 md:flex-row md:items-center md:justify-between md:text-left">
          <span>&copy; {new Date().getFullYear()} I-Tech System. All rights reserved.</span>
          <span>Empowering students with practical skills and career-focused IT education.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
