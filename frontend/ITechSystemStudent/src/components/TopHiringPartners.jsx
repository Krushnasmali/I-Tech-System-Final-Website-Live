import React, { useState, useEffect } from 'react';
import { getCompanies, getImageUrl } from '../services/api';
import '../styles/home.css';
import companyFallback from '../assets/images/company1.png';
import wiproLogo from '../assets/images/companies/wipro.png';

const TopHiringPartners = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const fallbackCompanies = [
    { id: 'company-fallback-1', image: companyFallback, name: 'Industry Partner' },
    { id: 'company-fallback-2', image: wiproLogo, name: 'Wipro' },
    { id: 'company-fallback-3', image: companyFallback, name: 'Hiring Partner' },
  ];

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const data = await getCompanies();
        if (data && data.length > 0) {
          const companyList = data.map((c, i) => ({
            id: c.id || i + 1,
            image: c.logo_url || c.image_url || (c.image || c.logo ? getImageUrl(c.image || c.logo) : ''),
            name: c.name || c.title || `Company ${i + 1}`
          }));
          setCompanies(companyList);
        }
      } catch {
        // Handle error silently
      } finally {
        setLoading(false);
      }
    };
    fetchCompanies();
  }, []);

  const partnerList = companies.length > 0 ? companies : fallbackCompanies;
  const duplicatedCompanies = [...partnerList, ...partnerList];

  return (
    <section className="hiring-partners">
      <div className="hiring-partners-shell">
        <div className="hiring-partners-card text-center">
          <span className="section-eyebrow">Hiring Network</span>
          <h2 className="section-title mt-4">Top hiring partners</h2>
          <p className="section-copy mx-auto mt-4">
            Our hiring network includes top companies like Wipro, Infosys, and TCS, ensuring students have access to the best career opportunities.
          </p>

          {loading ? (
            <div className="py-8 text-center text-slate-500">Loading partners...</div>
          ) : (
            <div
              className="logos-scroll-container"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              style={{
                '--scroll-pause': isPaused ? 'paused' : 'running',
              }}
            >
              <div className="logos-scroll-track">
                {duplicatedCompanies.map((company, index) => (
                  <div key={`${company.id}-${index}`} className="logo-item">
                    {company.image ? (
                      <img
                        src={company.image}
                        alt={company.name}
                        title={company.name}
                      />
                    ) : (
                      <span className="logo-placeholder">{company.name}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default TopHiringPartners;
