import React, { useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Award, Flame, AlertCircle, Compass } from 'lucide-react';
import { OFFICIAL_POSTS } from '../lib/constants';

export function TabelPos({ posStats }) {
  const [sortKey, setSortKey] = useState('pos_id');
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' | 'desc'

  if (!posStats || posStats.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center text-sm text-gray-500">
        Belum ada data statistik pos.
      </div>
    );
  }

  // Find most crowded and lowest completion pos
  const maxCheckins = Math.max(...posStats.map((p) => p.total_checkins || 0));
  const minRate = Math.min(...posStats.map((p) => p.completion_rate || 0));

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder(key === 'pos_id' ? 'asc' : 'desc');
    }
  };

  const sortedData = [...posStats].sort((a, b) => {
    let aVal = a[sortKey];
    let bVal = b[sortKey];

    if (typeof aVal === 'string') {
      return sortOrder === 'asc'
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }
    return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-gray-900">Statistik Rinci 6 Pos Tantangan</h3>
          <p className="text-xs text-gray-700">Tingkat kunjungan dan kelulusan tantangan tiap pos acara</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
            <Flame className="w-3.5 h-3.5" /> Pos Paling Ramai
          </span>
          <span className="flex items-center gap-1 font-semibold text-rose-700 bg-rose-50 px-2 py-1 rounded-lg border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5" /> Evaluasi / Dorongan
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <th
                onClick={() => handleSort('pos_id')}
                className="py-3 px-4 cursor-pointer hover:text-forest select-none"
              >
                <div className="flex items-center gap-1">
                  <span>Pos</span>
                  <ArrowUpDown className="w-3 h-3 text-gray-400" />
                </div>
              </th>
              <th
                onClick={() => handleSort('pos_name')}
                className="py-3 px-4 cursor-pointer hover:text-forest select-none"
              >
                <div className="flex items-center gap-1">
                  <span>Nama Pos & Tantangan</span>
                  <ArrowUpDown className="w-3 h-3 text-gray-400" />
                </div>
              </th>
              <th
                onClick={() => handleSort('total_checkins')}
                className="py-3 px-4 cursor-pointer hover:text-forest select-none text-right"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Total Check-in</span>
                  <ArrowUpDown className="w-3 h-3 text-gray-400" />
                </div>
              </th>
              <th
                onClick={() => handleSort('total_completed')}
                className="py-3 px-4 cursor-pointer hover:text-forest select-none text-right"
              >
                <div className="flex items-center justify-end gap-1">
                  <span>Selesai</span>
                  <ArrowUpDown className="w-3 h-3 text-gray-400" />
                </div>
              </th>
              <th
                onClick={() => handleSort('completion_rate')}
                className="py-3 px-4 cursor-pointer hover:text-forest select-none"
              >
                <div className="flex items-center gap-1">
                  <span>Tingkat Kelulusan</span>
                  <ArrowUpDown className="w-3 h-3 text-gray-400" />
                </div>
              </th>
              <th className="py-3 px-4 text-center">Status / Highlight</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {sortedData.map((item) => {
              const meta = OFFICIAL_POSTS.find((p) => p.id === item.pos_id);
              const isMostCrowded = item.total_checkins === maxCheckins && maxCheckins > 0;
              const isLowestRate = item.completion_rate === minRate && item.total_checkins > 0;

              return (
                <tr
                  key={item.pos_id}
                  className="hover:bg-gray-50/70 transition-colors group"
                >
                  <td className="py-3.5 px-4 font-bold text-gray-900">
                    <span className="w-7 h-7 rounded-xl bg-forest/10 text-forest flex items-center justify-center text-xs">
                      #{item.pos_id}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div>
                      <div className="font-bold text-gray-900 flex items-center gap-2">
                        <span>{item.pos_name}</span>
                        {meta?.badge && (
                          <span className="text-[11px] font-normal text-gray-500 hidden sm:inline">
                            {meta.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-700">{meta?.title || item.title || '-'}</p>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-forest text-base">
                    {item.total_checkins?.toLocaleString('id-ID') || 0}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-sage text-base">
                    {item.total_completed?.toLocaleString('id-ID') || 0}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="w-36">
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-gray-700">{item.completion_rate}%</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-2 rounded-full transition-all duration-500 bg-forest"
                          style={{ width: `${Math.min(item.completion_rate || 0, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    {isMostCrowded && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        <Flame className="w-3 h-3" /> Pos Paling Ramai
                      </span>
                    )}
                    {isLowestRate && !isMostCrowded && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                        <AlertCircle className="w-3 h-3" /> Perlu Dorongan Staf
                      </span>
                    )}
                    {!isMostCrowded && !isLowestRate && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-gray-700 bg-gray-100">
                        Normal
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
