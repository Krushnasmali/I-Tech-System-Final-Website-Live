import React from 'react';
import '../styles/grid.css';

const images = [
  { id: 1, src: '/src/assets/images/gallery/gallery1.jpg', label: 'Campus Life' },
  { id: 2, src: '/src/assets/images/gallery/gallery2.jpg', label: 'Interactive Classrooms' },
  { id: 3, src: '/src/assets/images/gallery/gallery3.jpg', label: 'Computer Labs' },
  { id: 4, src: '/src/assets/images/gallery/gallery4.jpg', label: 'Student Projects' },
  { id: 5, src: '/src/assets/images/gallery/gallery5.jpg', label: 'Corporate Training' },
  { id: 6, src: '/src/assets/images/gallery/gallery6.jpg', label: 'Award & Certifications' }
];

const ImageGrid = () => {
  return (
    <section className="gallery-section">
      <div className="gallery-header">
        <h2>Life at I-Tech System</h2>
        <p>Glimpses of our world-class infrastructure and learning environment</p>
      </div>

      <div className="gallery-grid">
        {images.map((img) => (
          <div key={img.id} className="gallery-item">
            <img src={img.src} alt={img.label} loading="lazy" />
            <div className="gallery-overlay">
              <span className="gallery-text">{img.label}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ImageGrid;
