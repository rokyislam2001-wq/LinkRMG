import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Sparkles, MapPin, Mail, Phone, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-rmg-950 text-gray-300 pt-16 pb-8 border-t border-rmg-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-rmg-900/80">
          
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-lime-accent text-rmg-900 flex items-center justify-center font-black text-xl">
                L
              </div>
              <div>
                <span className="font-extrabold text-2xl tracking-tight text-white">Loomatrix</span>
                <span className="ml-2 text-xs bg-rmg-800 text-lime-accent px-2 py-0.5 rounded font-mono font-bold">LinkRMG</span>
              </div>
            </div>

            <p className="text-sm text-gray-400 max-w-sm leading-relaxed">
              Bangladesh’s digital Ready-Made Garments (RMG) ecosystem platform. Connecting verified apparel manufacturers, global buyers, raw material suppliers, and industry professionals.
            </p>

            <div className="pt-2 flex flex-col gap-2 text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-lime-accent" />
                <span>Gulshan-2, Dhaka 1212, Bangladesh</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-lime-accent" />
                <span>ecosystem@loomatrix.rmg</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-lime-accent" />
                <span>+880 2 988-0000 (Trade Desk)</span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rmg-900 text-xs text-rmg-200 border border-rmg-800">
              <Shield className="w-3.5 h-3.5 text-lime-accent" />
              <span>Independent verification workflow enforced</span>
            </div>
          </div>

          {/* Sourcing Hubs */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wider uppercase">Key RMG Hubs</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/factories?district=Gazipur" className="hover:text-lime-accent transition-colors">Gazipur (Knitwear Hub)</Link></li>
              <li><Link to="/factories?district=Narayanganj" className="hover:text-lime-accent transition-colors">Narayanganj (Denim & Dyeing)</Link></li>
              <li><Link to="/factories?district=Dhaka" className="hover:text-lime-accent transition-colors">Savar & DEPZ (Outerwear & Woven)</Link></li>
              <li><Link to="/factories?district=Chattogram" className="hover:text-lime-accent transition-colors">Chattogram (Port & Sweaters)</Link></li>
              <li><Link to="/factories?district=Mymensingh" className="hover:text-lime-accent transition-colors">Bhaluka (Activewear Zone)</Link></li>
            </ul>
          </div>

          {/* Marketplace Categories */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wider uppercase">Categories</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/factories?type=Knitwear" className="hover:text-lime-accent transition-colors">Knitwear & T-Shirts</Link></li>
              <li><Link to="/factories?type=Denim" className="hover:text-lime-accent transition-colors">Denim & Jeans</Link></li>
              <li><Link to="/factories?type=Outerwear" className="hover:text-lime-accent transition-colors">Technical Outerwear</Link></li>
              <li><Link to="/factories?type=Sweater" className="hover:text-lime-accent transition-colors">Flat Knit Sweaters</Link></li>
              <li><Link to="/suppliers" className="hover:text-lime-accent transition-colors">Fabric & Yarn Suppliers</Link></li>
              <li><Link to="/suppliers" className="hover:text-lime-accent transition-colors">Zippers, Buttons & Trims</Link></li>
            </ul>
          </div>

          {/* Portals & Governance */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wider uppercase">Portals</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/dashboard/buyer" className="hover:text-lime-accent transition-colors">Buyer RFQ Portal</Link></li>
              <li><Link to="/dashboard/factory" className="hover:text-lime-accent transition-colors">Factory Dashboard</Link></li>
              <li><Link to="/dashboard/supplier" className="hover:text-lime-accent transition-colors">Supplier Directory</Link></li>
              <li><Link to="/jobs" className="hover:text-lime-accent transition-colors">RMG Careers & Jobs</Link></li>
              <li><Link to="/dashboard/admin" className="hover:text-lime-accent transition-colors">Admin Verification Desk</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} Loomatrix / LinkRMG. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-6">
            <span>Verified Badge indicates documented certificate check, not commercial guarantee.</span>
            <Link to="/insights" className="hover:text-gray-300">Compliance Methodology</Link>
            <Link to="/insights" className="hover:text-gray-300">Privacy & Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
