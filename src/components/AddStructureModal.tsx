'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  CATEGORY_META,
  STATUS_META,
  Structure,
  StructureCategory,
  StructureStatus,
  parseImageUrls,
  serializeImageUrls,
} from '@/types/structure';
import { X, Crosshair, Upload, MapPin } from 'lucide-react';

interface AddStructureModalProps {
  userId: string;
  userEmail: string;
  editingStructure?: Structure | null;
  pickedCoords: { lat: number; lng: number } | null;
  onClearPickedCoords: () => void;
  onRequestMapPick: () => void;
  onClose: () => void;
  onCreated: () => void;
}

async function compressImage(file: File, maxDim = 1280, quality = 0.75): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob || file),
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function AddStructureModal({
  userId,
  userEmail,
  editingStructure,
  pickedCoords,
  onClearPickedCoords,
  onRequestMapPick,
  onClose,
  onCreated,
}: AddStructureModalProps) {
  const supabase = createClient();

  const [title, setTitle] = useState(editingStructure?.title || '');
  const [category, setCategory] = useState<StructureCategory>(
    editingStructure?.category || 'bang_ron'
  );
  const [status, setStatus] = useState<StructureStatus>(
    editingStructure?.status || 'tot'
  );
  const [address, setAddress] = useState(editingStructure?.address || '');
  const [description, setDescription] = useState(editingStructure?.description || '');
  const [lat, setLat] = useState(
    pickedCoords?.lat?.toString() || editingStructure?.latitude?.toString() || ''
  );
  const [lng, setLng] = useState(
    pickedCoords?.lng?.toString() || editingStructure?.longitude?.toString() || ''
  );
  const [existingUrls, setExistingUrls] = useState<string[]>(
    parseImageUrls(editingStructure?.image_url)
  );
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      setError('Trình duyệt không hỗ trợ GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        onClearPickedCoords();
        setError(null);
      },
      () => {
        setError('Không thể lấy vị trí GPS. Vui lòng bật quyền vị trí hoặc chọn trên bản đồ.');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedLat = parseFloat(lat || pickedCoords?.lat?.toString() || '');
    const parsedLng = parseFloat(lng || pickedCoords?.lng?.toString() || '');

    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
      setError('Vui lòng nhập hoặc chọn tọa độ (Vĩ độ, Kinh độ).');
      return;
    }

    setLoading(true);
    try {
      const uploadedUrls = await Promise.all(
        files.map(async (f, idx) => {
          const compressed = await compressImage(f);
          const filePath = `${userId}/${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}.jpg`;
          const { error: uploadError } = await supabase.storage
            .from('structure-images')
            .upload(filePath, compressed, { contentType: 'image/jpeg' });

          if (uploadError) throw uploadError;

          const { data: publicData } = supabase.storage
            .from('structure-images')
            .getPublicUrl(filePath);

          return publicData.publicUrl;
        })
      );

      const imageUrl = serializeImageUrls([...existingUrls, ...uploadedUrls]);

      if (editingStructure) {
        const { error: updateError } = await supabase
          .from('structures')
          .update({
            title,
            category,
            status,
            address: address || null,
            description: description || null,
            latitude: parsedLat,
            longitude: parsedLng,
            image_url: imageUrl,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingStructure.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from('structures').insert({
          title,
          category,
          status,
          address: address || null,
          description: description || null,
          latitude: parsedLat,
          longitude: parsedLng,
          image_url: imageUrl,
          user_id: userId,
          user_email: userEmail,
        });

        if (insertError) throw insertError;
      }

      onCreated();
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message || 'Lỗi khi lưu dữ liệu.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {editingStructure ? 'Chỉnh sửa vị trí' : 'Thêm vị trí mới'}
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 text-rose-700 text-sm border border-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tên / Tiêu đề *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Băng rôn ngã tư Nguyễn Huệ"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Loại thành phần</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StructureCategory)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Hiện trạng</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StructureStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                {Object.entries(STATUS_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Vị trí (Tọa độ) *</label>
            <div className="flex gap-2 mb-2">
              <button
                type="button"
                onClick={handleUseGPS}
                className="flex-1 py-2 px-3 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center justify-center gap-1.5 border border-emerald-200"
              >
                <Crosshair className="w-4 h-4" />
                Lấy GPS hiện tại
              </button>
              <button
                type="button"
                onClick={onRequestMapPick}
                className="flex-1 py-2 px-3 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-300"
              >
                <MapPin className="w-4 h-4" />
                Chọn trên bản đồ
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Vĩ độ (Lat)"
                value={lat || pickedCoords?.lat?.toFixed(6) || ''}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
              <input
                type="text"
                placeholder="Kinh độ (Lng)"
                value={lng || pickedCoords?.lng?.toFixed(6) || ''}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Địa chỉ / Ghi chú vị trí</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="VD: Trước số 12 Lê Lợi, Phường 1"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả hiện trạng</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú thêm về kích thước, tình trạng..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Hình ảnh hiện trạng ({existingUrls.length + files.length}/5)
            </label>

            {(existingUrls.length > 0 || files.length > 0) && (
              <div className="grid grid-cols-5 gap-2 mb-2">
                {existingUrls.map((url, idx) => (
                  <div key={url + idx} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setExistingUrls((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 bg-slate-900/70 text-white rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {files.map((f, idx) => (
                  <div key={f.name + idx} className="relative aspect-square rounded-lg overflow-hidden border border-emerald-300 bg-emerald-50">
                    <img
                      src={URL.createObjectURL(f)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 bg-slate-900/70 text-white rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {existingUrls.length + files.length < 5 && (
              <label className="flex items-center justify-center gap-2 w-full py-3 px-4 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-emerald-500 text-sm text-slate-600">
                <Upload className="w-4 h-4" />
                <span>Chọn hoặc chụp thêm ảnh (tối đa 5)...</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const selected = Array.from(e.target.files || []);
                    const remaining = 5 - (existingUrls.length + files.length);
                    if (selected.length > 0 && remaining > 0) {
                      setFiles((prev) => [...prev, ...selected.slice(0, remaining)]);
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-60"
            >
              {loading
                ? 'Đang lưu...'
                : editingStructure
                  ? 'Cập nhật'
                  : 'Lưu vị trí'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
