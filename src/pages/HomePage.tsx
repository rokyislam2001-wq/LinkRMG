import React from 'react';
import { HeroSection } from '../components/home/HeroSection';
import { LiveStats } from '../components/home/LiveStats';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { FeaturedFactories } from '../components/home/FeaturedFactories';
import { FeaturedSuppliers } from '../components/home/FeaturedSuppliers';
import { HowItWorks } from '../components/home/HowItWorks';
import { BenefitsSection } from '../components/home/BenefitsSection';
import { LatestJobs } from '../components/home/LatestJobs';

export const HomePage: React.FC = () => {
  return (
    <div>
      <HeroSection />
      <LiveStats />
      <CategoryGrid />
      <FeaturedFactories />
      <FeaturedSuppliers />
      <HowItWorks />
      <BenefitsSection />
      <LatestJobs />
    </div>
  );
};
