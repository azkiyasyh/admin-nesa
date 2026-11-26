import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export function ChartHourly({ hourly }) {
  if (!hourly || hourly.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-gray-400">
        Belum ada data distribusi jam ramai
      </div>
    );
  }

  // Format label: "08:00", "09:00", etc.
  const chartData = hourly.map(item => ({
    hourLabel: `${String(item.jam).padStart(2, '0')}:00`,
    checkins: item.total_checkins,
  }));

  const maxVal = Math.max(...chartData.map(d => d.checkins), 1);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-xl shadow-lg text-xs">
          <p className="font-bold text-gray-900 mb-1">Pukul {label} WIB</p>
          <p className="text-forest flex items-center justify-between gap-4 font-semibold">
            <span>Aktivitas Check-in:</span>
            <span>{payload[0].value} peserta</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">Distribusi Jam Ramai (Peak Hours)</h3>
          <p className="text-xs text-gray-700">Waktu terpadat pengunjung berkunjung ke pos (00:00 - 23:00 WIB)</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-700">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          <span>Jam Terpadat (Peak)</span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -25, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F0F0" />
            <XAxis
              dataKey="hourLabel"
              tick={{ fontSize: 9, fill: '#6B7280' }}
              axisLine={{ stroke: '#E5E7EB' }}
              tickLine={false}
              interval={1}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="checkins" radius={[4, 4, 0, 0]}>
              {chartData.map((entry, index) => {
                // Highlight highest density bars with sand/amber color
                const isPeak = entry.checkins >= maxVal * 0.75 && entry.checkins > 0;
                return (
                  <Cell
                    key={`cell-${index}`}
                    fill={isPeak ? '#D97706' : '#1E3B2F'}
                    opacity={entry.checkins === 0 ? 0.3 : 1}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
