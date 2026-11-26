import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

export function ChartPos({ posStats }) {
  if (!posStats || posStats.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-gray-400">
        Belum ada data check-in pos
      </div>
    );
  }

  // Format short name for X-axis (e.g. "Pos 1: Pixora" -> "Pos 1 (Pixora)")
  const chartData = posStats.map(item => ({
    name: item.pos_name ? item.pos_name.replace('Pos ', 'P') : `P${item.pos_id}`,
    fullName: item.pos_name,
    'Total Check-in': item.total_checkins,
    'Selesai Tantangan': item.total_completed,
    rate: item.completion_rate || 0,
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-xl shadow-lg text-xs">
          <p className="font-bold text-gray-900 mb-1">{data.fullName || label}</p>
          <div className="space-y-1">
            <p className="text-forest flex items-center justify-between gap-4 font-semibold">
              <span>Total Check-in:</span>
              <span>{payload[0].value}</span>
            </p>
            <p className="text-sage flex items-center justify-between gap-4 font-semibold">
              <span>Selesai Tantangan:</span>
              <span>{payload[1]?.value}</span>
            </p>
            <div className="pt-1 border-t border-gray-100 flex items-center justify-between text-gray-500">
              <span>Tingkat Kelulusan:</span>
              <span className="font-bold text-gray-800">{data.rate}%</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-gray-900">Performa & Kepadatan Pos</h3>
          <p className="text-xs text-gray-700">Perbandingan check-in vs penyelesaian di 6 pos</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-forest inline-block"></span>
            <span className="text-gray-600">Check-in</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-sage inline-block"></span>
            <span className="text-gray-600">Selesai</span>
          </div>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
            barGap={4}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0F0F0" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: '#6B7280' }}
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
            <Bar
              dataKey="Total Check-in"
              fill="#1E3B2F"
              radius={[6, 6, 0, 0]}
              maxBarSize={36}
            />
            <Bar
              dataKey="Selesai Tantangan"
              fill="#7F8C6A"
              radius={[6, 6, 0, 0]}
              maxBarSize={36}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
