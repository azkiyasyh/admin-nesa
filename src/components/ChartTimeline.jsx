import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';

export function ChartTimeline({ timeline, days, onDaysChange }) {
  const dayOptions = [
    { label: '24 Jam', value: 1 },
    { label: '7 Hari', value: 7 },
    { label: '30 Hari', value: 30 },
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-xl shadow-lg text-xs">
          <p className="font-bold text-gray-900 mb-1">{label}</p>
          <div className="space-y-1">
            <p className="text-forest flex items-center justify-between gap-4 font-semibold">
              <span>Total Check-in:</span>
              <span>{payload[0]?.value || 0}</span>
            </p>
            {payload[1] && (
              <p className="text-sage flex items-center justify-between gap-4 font-semibold">
                <span>Pengunjung Aktif:</span>
                <span>{payload[1].value}</span>
              </p>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">Tren Pengunjung & Check-in</h3>
          <p className="text-xs text-gray-700">Aktivitas peserta harian zona waktu WIB</p>
        </div>

        {/* Range Selector (1, 7, 30 hari) */}
        <div className="flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl self-start sm:self-auto">
          {dayOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onDaysChange(opt.value)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                days === opt.value
                  ? 'bg-white text-forest shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        {timeline.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-gray-400">
            Belum ada data riwayat untuk rentang ini
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={timeline}
              margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
            >
              <defs>
                <linearGradient id="colorCheckins" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1E3B2F" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#1E3B2F" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7F8C6A" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#7F8C6A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F0F0" />
              <XAxis
                dataKey="tanggal"
                tick={{ fontSize: 10, fill: '#6B7280' }}
                axisLine={{ stroke: '#E5E7EB' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#6B7280' }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="total_checkins"
                name="Total Check-in"
                stroke="#1E3B2F"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorCheckins)"
              />
              <Area
                type="monotone"
                dataKey="pengunjung_aktif"
                name="Pengunjung Aktif"
                stroke="#7F8C6A"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#colorActive)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
