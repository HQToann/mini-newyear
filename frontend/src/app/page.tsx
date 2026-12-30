import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-6 pb-[env(safe-area-inset-bottom)] text-center">
      <h1 className="font-serif text-3xl font-bold text-amber-200">
        Thiệp Chúc Tết
      </h1>
      <p className="mt-3 text-base text-amber-100/80">
        Khung ứng dụng đã sẵn sàng. Bắt đầu tạo tấm thiệp đầu tiên gửi người thân.
      </p>
      <Link
        href="/create"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-amber-400 px-6 py-3 text-base font-semibold text-red-950 transition hover:bg-amber-300"
      >
        Tạo thiệp ngay
      </Link>
    </main>
  );
}