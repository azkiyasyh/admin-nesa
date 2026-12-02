import React from 'react';
import { formatJakartaTime } from '../lib/constants';
import { Trophy, CheckCircle2, Clock } from 'lucide-react';

export function TabelProgressPengunjung({ visitors = [] }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">Leaderboard &amp; Progress Pengunjung</h3>
            <p className="text-xs text-gray-700">Rekap penyelesaian misi dari 6 pos tantangan &amp; total skor</p>
          </div>
        </div>
        <span className="text-xs font-semibold text-forest bg-forest/10 px-3 py-1 rounded-full self-start sm:self-auto">
          {visitors.length} Pengunjung Tercatat
        </span>
      </div>

      {!visitors || visitors.length === 0 ? (
        <div className="p-8 text-center text-sm text-gray-500">
          Belum ada data progress pengunjung. Pastikan view <code className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">v_visitor_mission_progress</code> sudah dibuat di Supabase.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="py-3 px-4 w-14 text-center">#</th>
                <th className="py-3 px-4">Pengunjung</th>
                <th className="py-3 px-4">Progress Pos</th>
                <th className="py-3 px-4 text-right">Total Skor</th>
                <th className="py-3 px-4 text-right">Aktivitas Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {visitors.map((v, idx) => {
                const completedCount = Number(v.completed_posts_count || 0);
                const pct = Math.min(100, Math.round((completedCount / 6) * 100));
                const isAllDone = completedCount >= 6;

                return (
                  <tr key={v.visitor_id || idx} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3 px-4 text-center font-bold text-xs text-gray-500">
                      {idx < 3 ? (
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-extrabold ${
                            idx === 0
                              ? 'bg-amber-100 text-amber-700'
                              : idx === 1
                              ? 'bg-gray-200 text-gray-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      ) : (
                        idx + 1
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 text-sm">
                        {v.display_name || 'Pengunjung'}
                      </div>
                      <div className="text-[11px] font-mono text-gray-500">
                        ID: {v.visitor_id}
                      </div>
                    </td>
                    <td className="py-3 px-4 min-w-[180px]">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-forest">
                          {completedCount} / 6 Pos
                        </span>
                        {isAllDone && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Selesai Semua
                          </span>
                        )}
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isAllDone ? 'bg-emerald-500' : 'bg-forest'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-extrabold text-forest text-sm">
                        {Number(v.total_score || 0).toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-gray-600">
                      {v.last_event_at ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-gray-400" />
                          {formatJakartaTime(v.last_event_at)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
