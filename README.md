# Quản lý Băng rôn, Bảng biểu, Cột cờ & Cổng chào

Ứng dụng web quản lý vị trí, hình ảnh hiện trạng và chỉ đường cho các thành phần: **Băng rôn**, **Bảng biểu**, **Cột cờ**, **Cổng chào**.

## Công nghệ sử dụng
- **Next.js (App Router, TypeScript)** + **Tailwind CSS**
- **Supabase** (Đăng nhập Email/Mật khẩu, PostgreSQL, Storage lưu ảnh)
- **OpenStreetMap (Leaflet)** + **Google Maps** (Chỉ đường)

## Hướng dẫn cài đặt & chạy

### 1. Tạo dự án Supabase (Miễn phí)
1. Truy cập [https://supabase.com](https://supabase.com) và tạo một Project mới.
2. Vào **SQL Editor**, copy toàn bộ nội dung file `supabase/schema.sql` và bấm **Run** để tạo bảng `structures`, phân quyền RLS và bucket lưu ảnh `structure-images`.
3. Vào **Project Settings > API**, copy **Project URL** và **anon public key**.

### 2. Cấu hình biến môi trường
Tạo file `.env.local` từ `.env.local.example`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Chạy trên máy (Local)
```bash
npm install
npm run dev
```
Mở trình duyệt tại `http://localhost:3000`.

### 4. Đưa lên Internet (Deploy lên Vercel)
1. Đẩy code lên GitHub.
2. Vào [https://vercel.com](https://vercel.com), chọn **Add New Project** và import repo vừa tạo.
3. Thêm 2 biến môi trường `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` trong phần **Environment Variables**.
4. Bấm **Deploy**. Sau ~1 phút bạn sẽ có đường link công khai để mọi người cùng xem, đăng nhập và cập nhật vị trí.
