export type StructureCategory = 'bang_ron' | 'bang_bieu' | 'cot_co' | 'cong_trao';
export type StructureStatus = 'tot' | 'can_sua' | 'hu_hong';

export interface Structure {
  id: string;
  title: string;
  category: StructureCategory;
  status: StructureStatus;
  description: string | null;
  address: string | null;
  latitude: number;
  longitude: number;
  image_url: string | null;
  user_id: string | null;
  user_email: string | null;
  created_at: string;
  updated_at: string;
}

export const CATEGORY_META: Record<
  StructureCategory,
  { label: string; color: string; badgeClass: string }
> = {
  bang_ron: {
    label: 'Băng rôn',
    color: '#ef4444',
    badgeClass: 'bg-red-100 text-red-800 border-red-200',
  },
  bang_bieu: {
    label: 'Bảng biểu',
    color: '#3b82f6',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  cot_co: {
    label: 'Cột cờ',
    color: '#eab308',
    badgeClass: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  },
  cong_trao: {
    label: 'Cổng chào',
    color: '#10b981',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export const STATUS_META: Record<
  StructureStatus,
  { label: string; badgeClass: string }
> = {
  tot: {
    label: 'Tốt',
    badgeClass: 'bg-green-100 text-green-800',
  },
  can_sua: {
    label: 'Cần sửa',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  hu_hong: {
    label: 'Hư hỏng',
    badgeClass: 'bg-rose-100 text-rose-800',
  },
};

export function parseImageUrls(value: string | null | undefined): string[] {
  if (!value) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((u): u is string => typeof u === 'string' && u.length > 0);
      }
    } catch {
      // Fallback to single URL
    }
  }
  return [trimmed];
}

export function serializeImageUrls(urls: string[]): string | null {
  if (urls.length === 0) return null;
  if (urls.length === 1) return urls[0];
  return JSON.stringify(urls.slice(0, 5));
}
