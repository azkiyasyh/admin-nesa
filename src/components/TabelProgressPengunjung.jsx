import React, { useState } from 'react';
import { OFFICIAL_POSTS, formatJakartaTime } from '../lib/constants';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  Trophy,
  CheckCircle2,
  Clock,
  Filter,
  SlidersHorizontal,
  X,
  RotateCcw,
  Check,
  Ban,
  AlertCircle,
} from 'lucide-react';

const API_BASE = 'https://nesamate.vercel.app/api/setup';
const ADMIN_PIN = import.meta.env.VITE_NESAMATE_ADMIN_PIN || '1234';

export function TabelProgressPengunjung({ visitors = [], onRefresh }) {
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'completed' | 'playing' | 'idle'
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [visitorDetail, setVisitorDetail] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [actionLoadingKey, setActionLoadingKey] = useState(null);
  const [actionFeedback, setActionFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const filteredVisitors = (visitors || []).filter((v) => {
    const count = Number(v.completed_posts_count || 0);
    if (statusFilter === 'completed') return count >= 6;
    if (statusFilter === 'playing') return count > 0 && count < 6;
    if (statusFilter === 'idle') return count === 0;
    return true;
  });

  const fetchVisitorProgressDetail = async (visitor) => {
    setIsLoadingDetail(true);
    setActionFeedback(null);

    try {
      const res = await fetch(`${API_BASE}/visitors-progress?admin_pin=${encodeURIComponent(ADMIN_PIN)}`);
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.visitors || data.data || [];
        const found = list.find((item) => String(item.visitor_id ?? item.id) === String(visitor.visitor_id));
        setVisitorDetail(found || null);
        return;
      }

      // Fallback: baca langsung dari tabel pos_events Supabase jika endpoint /visitors-progress belum tersedia (404)
      if (isSupabaseConfigured && supabase) {
        const { data: events, error: sbErr } = await supabase
          .from('pos_events')
          .select('post_id, event_type')
          .eq('visitor_id', String(visitor.visitor_id))
          .eq('event_type', 'completed');

        if (!sbErr && events) {
          setVisitorDetail({
            visitor_id: visitor.visitor_id,
            completed_post_ids: [...new Set(events.map((e) => Number(e.post_id)))],
          });
          return;
        }
      }

      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.detail || errData?.error || errData?.message || `HTTP ${res.status}`);
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message || 'Gagal memuat status pos pengunjung' });
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const openManageModal = (visitor) => {
    setSelectedVisitor(visitor);
    setVisitorDetail(null);
    setActionFeedback(null);
    fetchVisitorProgressDetail(visitor);
  };

  const closeModal = () => {
    setSelectedVisitor(null);
    setVisitorDetail(null);
    setActionFeedback(null);
  };

  const isPostCompleted = (postId) => {
    if (!visitorDetail) return null;
    if (Array.isArray(visitorDetail.completed_post_ids)) {
      return visitorDetail.completed_post_ids.map(Number).includes(Number(postId));
    }
    if (Array.isArray(visitorDetail.posts)) {
      const p = visitorDetail.posts.find((item) => Number(item.post_id ?? item.id) === Number(postId));
      return p ? Boolean(p.completed ?? p.is_completed ?? p.status === 'completed') : false;
    }
    if (Array.isArray(visitorDetail.completed_posts)) {
      return visitorDetail.completed_posts.map(Number).includes(Number(postId));
    }
    return null;
  };

  const handleQuestAction = async (action, postId) => {
    if (!selectedVisitor) return;
    const key = `${action}-${postId ?? 'all'}`;
    setActionLoadingKey(key);
    setActionFeedback(null);

    try {
      const endpoint = action === 'complete' ? `${API_BASE}/quest/complete` : `${API_BASE}/quest/cancel`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin_pin: ADMIN_PIN,
          visitor_id: Number.isNaN(Number(selectedVisitor.visitor_id))
            ? selectedVisitor.visitor_id
            : Number(selectedVisitor.visitor_id),
          post_id: postId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || data?.error || data?.message || `Gagal mengubah status quest (HTTP ${res.status})`);
      }

      setActionFeedback({
        type: 'success',
        text:
          postId === null
            ? 'Semua quest (6 pos) berhasil direset.'
            : action === 'complete'
            ? `Pos ${postId} berhasil ditandai selesai.`
            : `Status Pos ${postId} berhasil dibatalkan.`,
      });

      await fetchVisitorProgressDetail(selectedVisitor);
      if (onRefresh) onRefresh();
    } catch (err) {
      setActionFeedback({ type: 'error', text: err.message });
    } finally {
      setActionLoadingKey(null);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Leaderboard &amp; Status Pengunjung</h3>
              <p className="text-xs text-gray-700">Rekap penyelesaian misi dari 6 pos tantangan &amp; kendali status quest</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-gray-600" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs font-semibold bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-2 focus:ring-forest/20 cursor-pointer"
              >
                <option value="all">Semua Status ({visitors.length})</option>
                <option value="completed">Selesai Semua (6/6)</option>
                <option value="playing">Sedang Bermain (1–5 Pos)</option>
                <option value="idle">Belum Selesai Pos (0/6)</option>
              </select>
            </div>
          </div>
        </div>

        {filteredVisitors.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            {visitors.length === 0 ? (
              <>
                Belum ada data progress pengunjung. Pastikan view{' '}
                <code className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">v_visitor_mission_progress</code>{' '}
                sudah dibuat di Supabase.
              </>
            ) : (
              'Tidak ada pengunjung pada filter status ini.'
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-14 text-center">#</th>
                  <th className="py-3 px-4">Pengunjung</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Progress Pos</th>
                  <th className="py-3 px-4 text-right">Total Skor</th>
                  <th className="py-3 px-4 text-right">Aktivitas Terakhir</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredVisitors.map((v, idx) => {
                  const completedCount = Number(v.completed_posts_count || 0);
                  const pct = Math.min(100, Math.round((completedCount / 6) * 100));
                  const isAllDone = completedCount >= 6;
                  const isPlaying = completedCount > 0 && completedCount < 6;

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
                      <td className="py-3 px-4">
                        {isAllDone ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Selesai Semua
                          </span>
                        ) : isPlaying ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                            Sedang Bermain
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-600 bg-gray-100 border border-gray-200 px-2.5 py-0.5 rounded-full">
                            Belum Selesai Pos
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 min-w-[150px]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-bold text-forest">
                            {completedCount} / 6 Pos
                          </span>
                          <span className="text-[11px] text-gray-500">{pct}%</span>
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
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openManageModal(v)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-forest bg-forest/10 hover:bg-forest hover:text-white px-3 py-1.5 rounded-xl transition cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Kelola Quest</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Kelola Status Quest Pengunjung */}
      {selectedVisitor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-lg overflow-hidden animate-fadeIn">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
              <div>
                <h4 className="text-base font-bold text-gray-900">
                  Kelola Status Quest — {selectedVisitor.display_name || 'Pengunjung'}
                </h4>
                <p className="text-xs text-gray-600 font-mono">
                  ID: {selectedVisitor.visitor_id}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-xl text-gray-500 hover:bg-gray-200/70 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {actionFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                    actionFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}
                >
                  {actionFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  )}
                  <span>{actionFeedback.text}</span>
                </div>
              )}

              {isLoadingDetail && !visitorDetail ? (
                <div className="py-6 text-center text-xs text-gray-500">
                  Memuat status Pos 1–6...
                </div>
              ) : (
                <div className="space-y-2">
                  {OFFICIAL_POSTS.map((post) => {
                    const completed = isPostCompleted(post.id);
                    const isBusyComplete = actionLoadingKey === `complete-${post.id}`;
                    const isBusyCancel = actionLoadingKey === `cancel-${post.id}`;

                    return (
                      <div
                        key={post.id}
                        className="p-3 rounded-xl border border-gray-100 bg-gray-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-gray-900 flex items-center gap-2">
                            <span>{post.name}</span>
                            {completed === true && (
                              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                Selesai
                              </span>
                            )}
                            {completed === false && (
                              <span className="text-[10px] font-semibold bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full">
                                Belum
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-500">{post.title}</div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            disabled={Boolean(actionLoadingKey)}
                            onClick={() => handleQuestAction('complete', post.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" />
                            <span>{isBusyComplete ? '...' : 'Selesai'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(actionLoadingKey)}
                            onClick={() => handleQuestAction('cancel', post.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                          >
                            <Ban className="w-3 h-3" />
                            <span>{isBusyCancel ? '...' : 'Batalkan'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] text-gray-500">
                  Reset seluruh progres 6 pos pengunjung ini:
                </span>
                <button
                  type="button"
                  disabled={Boolean(actionLoadingKey)}
                  onClick={() => handleQuestAction('cancel', null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-600 text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{actionLoadingKey === 'cancel-all' ? 'Mereset...' : 'Reset Semua Quest'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
