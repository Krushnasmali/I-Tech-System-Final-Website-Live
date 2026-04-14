import React, { useState, useEffect } from 'react';
import { getGallery, getImageUrl } from '../services/api';

const Gallery = () => {
  const [galleryImages, setGalleryImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const data = await getGallery();
        if (data && data.length > 0) {
          setGalleryImages(data);
        }
      } catch {
        setError('Failed to load gallery images.');
      } finally {
        setLoading(false);
      }
    };

    fetchGallery();
  }, []);

  return (
    <section className="gallery-shell py-20 lg:py-24">
      <div className="text-center">
        <span className="section-eyebrow">Our gallery</span>
        <h2 className="section-title mt-4">Moments from I-Tech System</h2>
        <p className="section-copy mx-auto mt-4">
          Explore our vibrant gallery showcasing workshops, events, and student achievements at I-Tech System.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 text-center text-slate-500">Loading gallery...</div>
      ) : error ? (
        <div className="mt-10 text-center text-red-500">{error}</div>
      ) : galleryImages.length === 0 ? (
        <div className="mt-10 text-center text-slate-500">No images found.</div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {galleryImages.map((item, index) => {
            const imgSrc = item.image_url || getImageUrl(item.image || item.image_path);
            const caption = item.caption || item.title || 'Workshop event';

            return (
              <div
                key={item.id || index}
                className="group overflow-hidden rounded-[1.7rem] border border-white/40 bg-white/80 shadow-[0_20px_50px_rgba(16,34,53,0.08)]"
              >
                <div className="relative aspect-4/3 overflow-hidden">
                  <img
                    src={imgSrc}
                    alt={caption}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#07111f]/75 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <div className="absolute bottom-0 left-0 right-0 p-5 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <p className="text-lg font-bold">{caption}</p>
                    <p className="mt-1 text-sm text-white/80">Moments from I-Tech System</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default Gallery;