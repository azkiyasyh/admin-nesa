import React, { useState } from 'react';
import { OFFICIAL_POSTS } from '../lib/constants';
import { Activity, CheckCircle2, Award, Filter, Radio, Play } from 'lucide-react';

export function FeedAktivitas({ feed = [] }) {
  const [selectedPostId, setSelectedPostId] = useState('all');

  const filteredFeed = feed.filter((item) => {
    if (selectedPostId === 'all') return true;
    return item.post_id === Number(selectedPostId);
  });

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-[560px]">
      {/* Header & Filter (F6.2) */}
      <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between gap-3 bg-gray-50/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-forest/10 text-forest flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              Feed Aktivitas Real-time
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </h3>
            <p className="text-[11px] text-gray-700">
              Check-in &amp; kelulusan live peserta • {filteredFeed.length} log tersimpan
            </p>
          </div>
        </div>

        {/* Filter Dropdown */}
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-gray-700" />
          <select
            value={selectedPostId}
            onChange={(e) => setSelectedPostId(e.target.value)}
            className="text-xs font-semibold bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-forest/20 cursor-pointer"
          >
            <option value="all">Semua Pos (6 Pos)</option>
            {OFFICIAL_POSTS.map((p) => (
              <option key={p.id} value={p.id}>
                Pos {p.id}: {p.name.split(':')[1]?.trim() || p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Feed List (F6.1 & F6.3) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {filteredFeed.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
            <Radio className="w-8 h-8 mb-2 stroke-1" />
            <p className="text-xs font-medium">Belum ada aktivitas pada filter ini</p>
          </div>
        ) : (
          filteredFeed.map((item) => {
            const isCompleted = item.type === 'completed';
            const isStarted = item.type === 'started';
            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border transition-all duration-300 flex items-start gap-3 ${
                  isCompleted
                    ? 'bg-emerald-50/40 border-emerald-100/80 hover:bg-emerald-50/70'
                    : isStarted
                    ? 'bg-amber-50/40 border-amber-100/80 hover:bg-amber-50/70'
                    : 'bg-gray-50/50 border-gray-100 hover:bg-gray-50'
                }`}
              >
                {/* Icon */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                    isCompleted
                      ? 'bg-emerald-100 text-emerald-700 shadow-sm shadow-emerald-100'
                      : isStarted
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-forest/10 text-forest'
                  }`}
                >
                  {isCompleted ? (
                    <Award className="w-4 h-4" />
                  ) : isStarted ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-900 truncate">
                      {item.visitor}
                    </span>
                    <span className="text-[10px] text-gray-700 whitespace-nowrap">
                      {item.time}
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 mt-0.5">
                    {isCompleted ? (
                      <span>
                        Menyelesaikan tantangan di{' '}
                        <strong className="text-emerald-800 font-bold">{item.post}</strong>
                      </span>
                    ) : isStarted ? (
                      <span>
                        Memulai tantangan di{' '}
                        <strong className="text-amber-800 font-bold">{item.post}</strong>
                      </span>
                    ) : (
                      <span>
                        Check-in di{' '}
                        <strong className="text-forest font-bold">{item.post}</strong>
                      </span>
                    )}
                  </p>

                  {(item.score != null || item.duration_s != null) && (
                    <div className="flex items-center gap-2 mt-1.5">
                      {item.score != null && (
                        <span className="text-[10px] font-bold bg-emerald-100/80 text-emerald-800 px-2 py-0.5 rounded-full">
                          Skor: {item.score}
                        </span>
                      )}
                      {item.duration_s != null && (
                        <span className="text-[10px] font-semibold bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                          Durasi: {item.duration_s} dtk
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
