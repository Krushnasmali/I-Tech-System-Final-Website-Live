import React, { useState, useEffect } from 'react';
import { getLifeAtItech, getImageUrl } from '../services/api';

const LifeAtItech = () => {
  const [lifeImages, setLifeImages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLifeImages = async () => {
      try {
        const data = await getLifeAtItech();
        if (data && data.length > 0) {
          const images = data.map((item, i) => ({
            id: item.id || i + 1,
            caption: item.caption || item.title || `Image ${i + 1}`,
            image: item.image || item.image_path || null,
            imageUrl: item.image_url || null,
          }));
          setLifeImages(images);
        }
      } catch {
        // Leave the grid empty if the API is unavailable.
      } finally {
        setLoading(false);
      }
    };

    fetchLifeImages();
  }, []);

  const getImageSrc = (item) => {
    if (item.imageUrl) {
      return item.imageUrl;
    }

    if (item.image) {
      return getImageUrl(item.image);
    }

    return '';
  };

  return (
    <section className="life-shell py-20 lg:py-24">
      <div className="text-center">
        <span className="section-eyebrow">Campus life</span>
        <h2 className="section-title mt-4">Life at I-Tech System</h2>
        <p className="section-copy mx-auto mt-4">
          Discover the dynamic campus life at I-Tech System, where learning meets fun and collaboration.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 text-center text-slate-500">Loading moments...</div>
      ) : lifeImages.length === 0 ? (
        <div className="mt-10 text-center text-slate-500">No moments found to display.</div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {lifeImages.map((item) => (
            <div
              key={item.id}
              className="group overflow-hidden rounded-[1.8rem] border border-white/40 bg-white/85 shadow-[0_18px_40px_rgba(16,34,53,0.08)]"
            >
              <div className="relative aspect-4/3 overflow-hidden bg-linear-to-br from-primary/10 to-white">
                <img
                  src={getImageSrc(item)}
                  alt={item.caption}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-linear-to-t from-[#07111f]/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="absolute bottom-0 left-0 right-0 p-5 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <p className="text-lg font-bold">{item.caption}</p>
                  <p className="text-sm text-white/80 mt-1">Moments from I-Tech System</p>
                </div>
              </div>

              <div className="border-t border-slate-200/80 bg-white px-5 py-4 text-center transition group-hover:border-primary/10 group-hover:bg-primary/5">
                <p className="font-semibold text-text">{item.caption}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-16 text-center">
        <div className="cta-strip mx-auto max-w-3xl">
          <p className="leading-7 text-slate-600 md:text-lg">
            Join our thriving community of learners and professionals.
          </p>
          <button className="mt-6 rounded-full bg-primary px-8 py-3 font-bold text-white shadow-[0_16px_30px_rgba(31,111,169,0.24)] transition hover:bg-primary-hover">
            Explore More
          </button>
        </div>
      </div>
    </section>
  );
};

export default LifeAtItech;
