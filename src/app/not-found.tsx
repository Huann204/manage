import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center">
      <p className="text-sm font-bold text-blue-600">404</p>
      <h2 className="mt-2 text-lg font-bold text-slate-900">
        Không tìm thấy trang hoặc hồ sơ
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        Đường dẫn bạn truy cập không tồn tại hoặc dữ liệu đã được thay đổi.
      </p>
      <Link
        href="/"
        className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Quay về Bảng điều khiển
      </Link>
    </div>
  );
}
