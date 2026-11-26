import React from 'react';
import { formatJakartaTime } from '../lib/constants';
import { Activity, Clock, Navigation, ShieldCheck } from 'lucide-react';

export function TabelJogging({ sessions = [] }) {
  if (!sessions || sessions.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center text-sm text-gray-500">
        Belum ada catatan sesi jogging terbaru.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-gray-900">Sesi Jogging Terbaru</h3>
          <p className="text-xs text-gray-700">Aktivitas lintasan peserta di Hutan dan Danau UNESA</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-gray-700 bg-gray-50 border border-gray-200 px-3 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5 text-forest" />
          <span>Privasi: ID & Titik Lintasan Disamarkan</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <th className="py-3 px-4">ID Sesi</th>
              <th className="py-3 px-4">Pengunjung</th>
              <th className="py-3 px-4">Waktu Mulai</th>
              <th className="py-3 px-4 text-center">Durasi</th>
              <th className="py-3 px-4 text-right">Jarak Tempuh</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {sessions.map((session, idx) => {
              // Calculate duration in minutes if not directly available
              let durationMin = session.duration_min;
              if (!durationMin && session.started_at && session.ended_at) {
                const diffMs = new Date(session.ended_at) - new Date(session.started_at);
                durationMin = Math.max(1, Math.round(diffMs / 60000));
              }

              const distKm = (Number(session.distance_m || 0) / 1000).toFixed(2);

              return (
                <tr key={session.id || idx} className="hover:bg-gray-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs font-bold text-forest">
                    {session.id}
                  </td>
                  <td className="py-3 px-4 font-medium text-gray-800">
                    <span className="bg-forest-50 text-forest px-2 py-0.5 rounded-md text-xs font-semibold">
                      {session.visitor_id || 'Pengunjung #---'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-gray-600">
                    {formatJakartaTime(session.started_at)}
                  </td>
                  <td className="py-3 px-4 text-center text-xs font-semibold text-gray-700">
                    <span className="inline-flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-full">
                      <Clock className="w-3 h-3 text-gray-500" />
                      {durationMin ? `${durationMin} mnt` : 'Berlangsung'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className="font-extrabold text-forest text-sm">
                      {distKm} km
                    </span>
                    <span className="text-[11px] text-gray-700 ml-1">
                      ({Number(session.distance_m || 0).toLocaleString('id-ID')} m)
                    </span>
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
