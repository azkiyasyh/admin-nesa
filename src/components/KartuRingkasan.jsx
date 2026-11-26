import React from 'react';
import { Users, CheckCircle2, Award, Flame, Navigation, ArrowUpRight } from 'lucide-react';
import { CardSkeleton } from './LoadingSkeleton';

export function KartuRingkasan({ summary, isLoading }) {
  if (isLoading || !summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  // Jarak jogging dalam km (F2.1)
  const distanceKm = summary.jogging_distance_m 
    ? (Number(summary.jogging_distance_m) / 1000).toFixed(1)
    : '0.0';

  // Completion rate across all challenge posts
  const completionRatio = summary.total_visitors > 0
    ? Math.round((summary.completed_all_posts / summary.total_visitors) * 100)
    : 0;

  const cards = [
    {
      title: 'Total Pengunjung',
      value: summary.total_visitors?.toLocaleString('id-ID') || '0',
      subtitle: 'Terdaftar di Hutan UNESA',
      icon: Users,
      badge: 'Aktif Hari Ini',
      bgColor: 'bg-emerald-50/70',
      iconColor: 'text-emerald-700',
      borderColor: 'border-emerald-100',
    },
    {
      title: 'Total Check-in Pos',
      value: summary.total_checkins?.toLocaleString('id-ID') || '0',
      subtitle: 'Akumulasi di 6 pos tantangan',
      icon: CheckCircle2,
      badge: 'Live Log',
      bgColor: 'bg-blue-50/70',
      iconColor: 'text-blue-700',
      borderColor: 'border-blue-100',
    },
    {
      title: 'Selesai Semua Pos',
      value: summary.completed_all_posts?.toLocaleString('id-ID') || '0',
      subtitle: `${completionRatio}% dari total pengunjung`,
      icon: Award,
      badge: 'Lulus 6 Pos',
      bgColor: 'bg-amber-50/70',
      iconColor: 'text-amber-700',
      borderColor: 'border-amber-100',
    },
    {
      title: 'Sesi Jogging Track',
      value: summary.jogging_sessions?.toLocaleString('id-ID') || '0',
      subtitle: 'Peserta aktif di lintasan hutan',
      icon: Flame,
      badge: 'Mode Jogging',
      bgColor: 'bg-rose-50/70',
      iconColor: 'text-rose-700',
      borderColor: 'border-rose-100',
    },
    {
      title: 'Total Jarak Jogging',
      value: `${distanceKm} km`,
      subtitle: `${summary.jogging_distance_m?.toLocaleString('id-ID') || 0} meter total`,
      icon: Navigation,
      badge: 'Hutan & Danau',
      bgColor: 'bg-teal-50/70',
      iconColor: 'text-teal-700',
      borderColor: 'border-teal-100',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className={`bg-white rounded-2xl p-5 border ${card.borderColor} shadow-sm hover:shadow-md transition-all relative overflow-hidden group`}
          >
            {/* Top row */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                {card.title}
              </span>
              <div className={`w-9 h-9 rounded-xl ${card.bgColor} ${card.iconColor} flex items-center justify-center transition-transform group-hover:scale-110`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>

            {/* Value */}
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                {card.value}
              </span>
            </div>

            {/* Subtitle & Badge */}
            <div className="flex items-center justify-between text-xs text-gray-700 mt-2">
              <span className="truncate">{card.subtitle}</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 ml-1 whitespace-nowrap">
                {card.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
