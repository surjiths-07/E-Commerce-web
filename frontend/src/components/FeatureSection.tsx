import React from 'react';

const FEATURES = [
  {
    icon: '/img/icon/feature_icon_1.svg',
    title: 'Cash on Delivery Support',
  },
  {
    icon: '/img/icon/feature_icon_2.svg',
    title: 'Real-Time Online Order',
  },
  {
    icon: '/img/icon/feature_icon_3.svg',
    title: 'Free Delivery Over $100',
  },
  {
    icon: '/img/icon/feature_icon_4.svg',
    title: 'Curated With Care',
  },
];

export const FeatureSection: React.FC = () => {
  return (
    <section className="feature_part section_padding">
      <div className="container">
        <div className="row justify-content-between">
          <div className="col-lg-6">
            <div className="feature_part_tittle">
              <h3>
                Thoughtfully crafted essentials designed for modern comfort and everyday living.
              </h3>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="feature_part_content">
              <p>
                Every item in PillowWorld is backed by live inventory verification, transparent
                Cash-on-Delivery checkout, and seamless order tracking from confirmation through
                doorstep delivery.
              </p>
            </div>
          </div>
        </div>
        <div className="row justify-content-center">
          {FEATURES.map((feat) => (
            <div className="col-lg-3 col-sm-6" key={feat.title}>
              <div className="single_feature_part">
                <img src={feat.icon} alt={feat.title} />
                <h4>{feat.title}</h4>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
