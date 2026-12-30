import Link from "next/link";

export default function CardNotFoundPage() {
    return (
        <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-red-950 px-6 pb-[env(safe-area-inset-bottom)] text-center">
            <h1 className="font-serif text-2xl font-bold text-amber-200">
                Không tìm thấy thiệp chúc Tết
            </h1>
            <p className="mt-3 max-w-sm text-base text-amber-100/80">
                Liên kết này không tồn tại hoặc thiệp đã được tự động dọn dẹp sau 90 ngày.
            </p>
            <Link
                href="/create"
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-amber-400 px-6 py-2.5 text-base font-semibold text-red-950 transition hover:bg-amber-300"
            >
                Tạo thiệp mới
            </Link>
        </main>
    );
}