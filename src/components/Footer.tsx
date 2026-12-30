import { Mail, Phone, MapPin, Instagram, Facebook } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { DEFAULT_ADMIN_WA_PHONE, formatWaNumber } from '../lib/whatsapp';
import { DEFAULT_CONTACT_EMAIL } from '../lib/brand';
import { BRAND_NAME, OFFICIAL_LEGAL_NAME } from '../lib/brand';

export default function Footer() {
  const config = useAppStore((state) => state.config);

  const displayPhone = config?.contactPhone || DEFAULT_ADMIN_WA_PHONE;
  const waNumber = formatWaNumber(displayPhone);
  const displayEmail = config?.contactEmail || DEFAULT_CONTACT_EMAIL;
  const displayAddress = config?.contactAddress || 'Huntap Tondo 2, Tondo, Mantikulore, Kota Palu, Sulawesi Tengah 94119';
  const mapsUrl = config?.contactMapsUrl || 'https://maps.app.goo.gl/Zrm7XZ8GyRvqHK9o8';
  const instagramUrl = String(config?.socialInstagram || '').trim();
  const facebookUrl = String(config?.socialFacebook || '').trim();

  return (
    <footer className="bg-[#0F172A] text-white pt-16 sm:pt-24 pb-28 md:pb-12 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 mb-16 sm:mb-24">
          <div className="sm:col-span-2 lg:col-span-5">
            <p className="text-base sm:text-lg text-slate-200 max-w-md leading-relaxed">
              Dikelola secara mandiri dan terbuka oleh seluruh warga {OFFICIAL_LEGAL_NAME} untuk kegiatan sosial, pernikahan, keagamaan, dan pertemuan bersama di Kota Palu.
            </p>
            {(instagramUrl || facebookUrl) && (
              <div className="flex gap-3 mt-6">
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 bg-white/10 rounded-sm flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/20 transition-colors"
                    aria-label="Instagram"
                  >
                    <Instagram className="w-4 h-4" strokeWidth={1.5} />
                  </a>
                )}
                {facebookUrl && (
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-10 h-10 bg-white/10 rounded-sm flex items-center justify-center text-slate-200 hover:text-white hover:bg-white/20 transition-colors"
                    aria-label="Facebook"
                  >
                    <Facebook className="w-4 h-4" strokeWidth={1.5} />
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            <h4 className="text-sm font-semibold text-white mb-4">Kontak pengelola</h4>
            <ul className="space-y-3">
              <li>
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-sm sm:text-base text-slate-300 hover:text-white transition-colors min-w-0"
                >
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.5} />
                  <span className="truncate tabular-nums">{displayPhone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${displayEmail}`}
                  className="flex items-center gap-2.5 text-sm sm:text-base text-slate-300 hover:text-white transition-colors min-w-0"
                >
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.5} />
                  <span className="truncate">{displayEmail}</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h4 className="text-sm font-semibold text-white mb-4">Alamat gedung</h4>
            <div className="flex items-start gap-2.5 text-slate-300">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-1" strokeWidth={1.5} />
              <div>
                <p className="text-sm sm:text-base leading-relaxed">{displayAddress}</p>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-3 text-[#FCD34D] text-sm font-medium hover:underline"
                >
                  Buka Google Maps →
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Designed close: monumental wordmark across the width */}
        <p className="font-display text-[clamp(2.4rem,8.5vw,7.5rem)] font-medium leading-[0.9] tracking-[-0.03em] text-white/95 select-none mb-8">
          {BRAND_NAME}
        </p>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-[13px] text-slate-400">
          <p>© {new Date().getFullYear()} {OFFICIAL_LEGAL_NAME}, Kota Palu.</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/rules" className="hover:text-white transition-colors">
              Aturan &amp; prosedur
            </Link>
            <Link to="/login" className="hover:text-white transition-colors">
              Portal pengurus
            </Link>
            <span>Milik bersama warga Huntap Tondo 2</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
