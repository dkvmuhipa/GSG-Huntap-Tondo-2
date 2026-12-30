import React from 'react';
import { motion } from 'motion/react';
import { NavLink } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import { getOverdueDpBookings } from '../../lib/paymentUtils';
import { BRAND_SHORT_NAME } from '../../lib/brand';
import { 
  LayoutDashboard, 
  CalendarCheck, 
  Wallet, 
  Settings, 
  Shield,
  Home,
  LogOut,
  Building2,
  Box,
  Store,
  History,
  X
} from 'lucide-react';

interface AdminSidebarProps {
  userRole?: string | null;
  onLogout?: () => void;
  onClose?: () => void;
}

export default function AdminSidebar({ userRole = 'admin', onLogout, onClose }: AdminSidebarProps) {
  const pillId = React.useId();
  const bookings = useAppStore((state) => state.bookings);
  const vendors = useAppStore((state) => state.vendors);
  const inventory = useAppStore((state) => state.inventory);

  const bookingQueueCount =
    bookings.filter((b) => !b.isBlackout && (b.status === 'pending' || b.paymentStatus === 'verifying')).length +
    getOverdueDpBookings(bookings).length;
  const pendingVendorsCount = vendors.filter((v) => v.status === 'pending').length;
  const brokenAssetsCount = inventory.filter((item) => (Number(item.brokenQuantity) || 0) > 0).length;

  const badgeByPath: Record<string, { count: number; cls: string }> = {
    '/admin/bookings': { count: bookingQueueCount, cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
    '/admin/vendors': { count: pendingVendorsCount, cls: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
    '/admin/inventory': { count: brokenAssetsCount, cls: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
  };

  const menuItems = [
    { name: 'Ringkasan', icon: LayoutDashboard, path: '/admin', roles: ['owner', 'admin', 'editor', 'finance', 'bendahara'] },
    { name: 'Kelola Booking', icon: CalendarCheck, path: '/admin/bookings', roles: ['owner', 'admin', 'editor', 'bendahara', 'finance'] },
    { name: 'Keuangan', icon: Wallet, path: '/admin/finance', roles: ['owner', 'admin', 'finance', 'bendahara'] },
    { name: 'Inventaris & Log', icon: Box, path: '/admin/inventory', roles: ['owner', 'admin', 'bendahara'] },
    { name: 'Mitra Vendor & UMKM', icon: Store, path: '/admin/vendors', roles: ['owner', 'admin', 'editor', 'bendahara'] },
    { name: 'Akses & Rules', icon: Shield, path: '/admin/rules', roles: ['owner', 'admin'] },
    { name: 'Audit Trail & Log', icon: History, path: '/admin/audit-logs', roles: ['owner', 'admin', 'bendahara', 'finance'] },
    { name: 'Pengaturan Gedung', icon: Settings, path: '/admin/settings', roles: ['owner', 'admin', 'editor', 'bendahara'] },
  ];

  const filteredMenu = menuItems.filter(item => item.roles.includes(userRole || 'admin'));

  return (
    <aside className="w-64 bg-[#0F0F10] border-r border-white/10 h-full md:h-dvh md:fixed left-0 top-0 text-white flex flex-col z-50">
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#1E40AF] rounded-lg flex items-center justify-center shrink-0">
            <Building2 className="text-white w-4 h-4" strokeWidth={1.75} />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white truncate">{BRAND_SHORT_NAME}</span>
        </div>
        {onClose && (
          <button 
            type="button"
            onClick={onClose}
            className="md:hidden p-1.5 rounded-lg text-[#A1A1AA] hover:text-white hover:bg-[#232325] transition-colors"
            aria-label="Tutup Menu"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredMenu.map((item) => {
          const badge = badgeByPath[item.path];
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              onClick={() => onClose && onClose()}
              className={({ isActive }) => 
                `relative h-9 flex items-center justify-between gap-2 px-3 rounded-lg transition-colors text-[13px] z-0 ${
                  isActive 
                  ? 'text-white font-medium' 
                  : 'text-[#A1A1AA] hover:bg-[#1A1A1C] hover:text-white font-normal'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId={`adminSidebarPill-${pillId}`}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-[#232325] rounded-lg -z-10"
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{item.name}</span>
                  </span>
                  {badge && badge.count > 0 && (
                    <motion.span
                      key={badge.count}
                      initial={{ scale: 0.75, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-mono font-bold border flex items-center justify-center shrink-0 ${badge.cls}`}
                    >
                      {badge.count > 99 ? '99+' : badge.count}
                    </motion.span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <NavLink
          to="/"
          className="h-9 flex items-center gap-3 px-3 rounded-lg text-[#A1A1AA] hover:bg-[#1A1A1C] hover:text-white transition-colors text-[13px]"
        >
          <Home className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span>Lihat Website</span>
        </NavLink>
        <button 
          onClick={onLogout}
          className="w-full h-9 flex items-center gap-3 px-3 rounded-lg text-[#F87171] hover:bg-[#DC2626]/15 hover:text-[#FCA5A5] transition-colors text-[13px] font-medium cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  );
}
