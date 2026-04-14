import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getBanners, getImageUrl } from '../services/api';
import '../styles/hero.css';


const HeroSlider = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sliderContent, setSliderContent] = useState([]);

  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const data = await getBanners();
        if (data && data.length > 0) {
          const bannerSlides = data.map(banner => ({
            image: banner.image_url || getImageUrl(banner.image),
            title: banner.title || '',
            subtitle: banner.description || banner.subtitle || '',
            description: banner.ctaText || banner.cta_text || banner.link || ''
          }));
          setSliderContent(bannerSlides);
        }
      } catch (error) {
        console.error("Error fetching banners:", error);
      }
    };

    fetchBanners();
  }, []);

  // Auto-slide
  useEffect(() => {
    if (sliderContent.length === 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % sliderContent.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [sliderContent]);

  const goToNextSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % sliderContent.length);
  };

  const goToPrevSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + sliderContent.length) % sliderContent.length);
  };

  const goToSlide = (index) => {
    setCurrentIndex(index);
  };

  // Prevent render if no data
  if (sliderContent.length === 0) return null;

  return (
    <div className="hero-slider-container">
      {sliderContent.map((slide, index) => (
        <div 
          key={index} 
          className={`hero-slide ${index === currentIndex ? 'active' : ''}`}
        >
          <img src={slide.image} alt={slide.title} className="w-full h-full object-cover" />

          <div className="absolute inset-0 bg-linear-to-r from-black/70 to-black/20 pointer-events-none z-0"></div>

          {index === currentIndex && (
            <div className="hero-content relative z-10 w-full">
              
              {/* 🔥 Mohave Heading */}
              <h1 
                className="text-5xl md:text-7xl text-beige mb-6"
                style={{
                  fontFamily: 'Mohave, sans-serif',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '2px'
                }}
              >
                {slide.title}
              </h1>

              <p className="text-xl md:text-2xl text-white max-w-3xl mx-auto mb-10 leading-relaxed font-medium">
                {slide.subtitle}
              </p>

              <p className="text-md md:text-lg text-white/90 max-w-2xl mx-auto leading-relaxed">
                {slide.description}
              </p>
            </div>
          )}
        </div>
      ))}

      {/* Navigation */}
      <button className="slider-nav-btn slider-prev" onClick={goToPrevSlide}>
        <ChevronLeft size={32} />
      </button>

      <button className="slider-nav-btn slider-next" onClick={goToNextSlide}>
        <ChevronRight size={32} />
      </button>

      {/* Dots */}
      <div className="slider-dots">
        {sliderContent.map((_, index) => (
          <button
            key={index}
            className={`slider-dot ${index === currentIndex ? 'active' : ''}`}
            onClick={() => goToSlide(index)}
          />
        ))}
      </div>
    </div>
  );
};

export default HeroSlider;