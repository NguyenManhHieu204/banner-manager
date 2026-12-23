'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  CATEGORY_META,
  STATUS_META,
  Structure,
  StructureCategory,
  parseImageUrls,
} from '@/types/structure';
import AddStructureModal from './AddStructureModal';
import {
  MapPin,
  Plus,
  Navigation,
  Search,
  LogIn,
  LogOut,
  Trash2,
  Pencil,
  X,
} from 'lucide-react';

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 text-sm">
      Đang tải bản đồ...
    </div>
  ),
});

interface StructureDashboardProps {
  initialStructures: Structure[];
  user: { id: string; email: string } | null;
  supabaseConfigured: boolean;
}

export default function StructureDashboard({
  initialStructures,
  user,
  supabaseConfigured,
}: StructureDashboardProps) {
  const router = useRouter();
  const supabase = createClient();

  const [structures, setStructures] = useState<Structure[]>(initialStructures);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<StructureCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStructure, setEditingStructure] = useState<Structure | null>(null);
  const [galleryStructure, setGalleryStructure] = useState<Structure | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  const filtered = useMemo(() => {
    return structures.filter((item) => {
      const matchCat = categoryFilter === 'all' || item.category === categoryFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.address && item.address.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [structures, categoryFilter, search]);

  const refreshData = async () => {
    if (!supabaseConfigured) return;
    const { data } = await supabase
      .from('structures')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setStructures(data as Structure[]);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa vị trí này?')) return;
    const { error } = await supabase.from('structures').delete().eq('id', id);
    if (!error) {
      setStructures((prev) => prev.filter((s) => s.id !== id));
      if (selectedId === id) setSelectedId(null);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  return (
    <div className="h-dvh flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-base leading-tight">
              Quản lý Băng rôn & Hạ tầng
            </h1>
            <p className="text-xs text-slate-500">
              Theo dõi vị trí, hiện trạng & chỉ đường
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <button
                onClick={() => {
                  setEditingStructure(null);
                  setPickedCoords(null);
                  setPickMode(false);
                  setShowAddModal(true);
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Thêm vị trí
              </button>
              <button
                onClick={handleLogout}
                title={user.email}
                className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-sm flex items-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium flex items-center gap-1.5"
            >
              <LogIn className="w-4 h-4" />
              Đăng nhập để thêm
            </Link>
          )}
        </div>
      </header>

      {!supabaseConfigured && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-800">
          Chưa cấu hình <code>.env.local</code> (Supabase URL &amp; Anon Key). Xem hướng dẫn trong{' '}
          <code>README.md</code> để kết nối cơ sở dữ liệu.
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Sidebar List */}
        <aside className="w-full md:w-96 bg-white border-r border-slate-200 flex flex-col h-1/2 md:h-full shrink-0">
          <div className="p-3 border-b border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên hoặc địa chỉ..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap border ${
                  categoryFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Tất cả ({structures.length})
              </button>
              {Object.entries(CATEGORY_META).map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => setCategoryFilter(key as StructureCategory)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap border ${
                    categoryFilter === key
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {meta.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Chưa có dữ liệu phù hợp.
              </div>
            ) : (
              filtered.map((item) => {
                const cat = CATEGORY_META[item.category];
                const status = STATUS_META[item.status];
                const isSelected = item.id === selectedId;
                const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`;
                const imageUrls = parseImageUrls(item.image_url);
                const firstImage = imageUrls[0];

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex gap-3">
                      {firstImage ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setGalleryStructure(item);
                          }}
                          className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-slate-200 group"
                          title="Xem tất cả ảnh"
                        >
                          <img
                            src={firstImage}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          {imageUrls.length > 1 && (
                            <span className="absolute bottom-0.5 right-0.5 bg-slate-900/75 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                              +{imageUrls.length - 1}
                            </span>
                          )}
                        </button>
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-400">
                          <MapPin className="w-5 h-5" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-sm text-slate-900 truncate">
                            {item.title}
                          </h3>
                          {user?.id === item.user_id && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingStructure(item);
                                  setPickedCoords(null);
                                  setShowAddModal(true);
                                }}
                                className="text-slate-400 hover:text-emerald-600 p-1"
                                title="Chỉnh sửa / Cập nhật ảnh"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDelete(item.id);
                                }}
                                className="text-slate-400 hover:text-rose-600 p-1"
                                title="Xóa"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 mt-1">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${cat.badgeClass}`}
                          >
                            {cat.label}
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${status.badgeClass}`}
                          >
                            {status.label}
                          </span>
                        </div>

                        {item.address && (
                          <p className="text-xs text-slate-500 mt-1 truncate">
                            {item.address}
                          </p>
                        )}

                        <div className="mt-2 flex items-center justify-between">
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            Chỉ đường
                          </a>
                          <span className="text-[11px] text-slate-400">
                            {new Date(item.created_at).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Map Area */}
        <main className="flex-1 h-1/2 md:h-full relative">
          <MapView
            structures={filtered}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id)}
            pickMode={pickMode}
            pickedCoords={pickedCoords}
            onPickCoords={(coords) => {
              setPickedCoords(coords);
              setPickMode(false);
              setShowAddModal(true);
            }}
          />
        </main>
      </div>

      {galleryStructure && (
        <div
          onClick={() => setGalleryStructure(null)}
          className="fixed inset-0 z-[2100] bg-slate-900/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-bold text-slate-900">{galleryStructure.title}</h3>
                {galleryStructure.description && (
                  <p className="text-xs text-slate-500 mt-0.5">{galleryStructure.description}</p>
                )}
              </div>
              <button
                onClick={() => setGalleryStructure(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {parseImageUrls(galleryStructure.image_url).map((url, idx) => (
                <a key={url + idx} href={url} target="_blank" rel="noopener noreferrer">
                  <img
                    src={url}
                    alt={`${galleryStructure.title} ${idx + 1}`}
                    className="w-full h-56 object-cover rounded-xl border border-slate-200"
                  />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {showAddModal && user && (
        <AddStructureModal
          userId={user.id}
          userEmail={user.email}
          editingStructure={editingStructure}
          pickedCoords={pickedCoords}
          onClearPickedCoords={() => setPickedCoords(null)}
          onRequestMapPick={() => {
            setShowAddModal(false);
            setPickMode(true);
          }}
          onClose={() => {
            setShowAddModal(false);
            setEditingStructure(null);
            setPickedCoords(null);
          }}
          onCreated={() => {
            setPickedCoords(null);
            setEditingStructure(null);
            refreshData();
          }}
        />
      )}
    </div>
  );
}
