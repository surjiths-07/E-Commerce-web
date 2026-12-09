import React from 'react';
import { ClientReviewSection } from '../components/ClientReviewSection';
import { FeatureSection } from '../components/FeatureSection';
import { SubscribeSection } from '../components/SubscribeSection';

export const AboutPage: React.FC = () => {
  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="breadcrumb_iner">
                <h2>About</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="about_us padding_top">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <div className="about_us_content">
                <h5>Our Mission</h5>
                <h3>
                  PillowWorld brings together enduring craftsmanship, honest pricing, and seamless
                  doorstep delivery across curated home, lifestyle, and wellness collections.
                </h3>
                <div className="about_us_video">
                  <img
                    src="/img/about_us_video.png"
                    alt="PillowWorld Craftsmanship"
                    className="img-fluid rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <FeatureSection />
      <ClientReviewSection />
      <SubscribeSection />
    </>
  );
};
