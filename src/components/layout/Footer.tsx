import Image from "next/image";

export function Footer() {
  return (
    <footer className="mt-auto w-full border-t border-line/70 bg-white/40">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 px-4 py-8 text-center sm:px-6 lg:px-8">
        <Image
          src="/logo-cheonsan-ko.png"
          alt="천산중앙교회"
          width={691}
          height={275}
          className="h-12 w-auto object-contain"
        />
        <p className="text-2xs font-medium tracking-wide text-faint">
          천산중앙교회 · 주일학교 · 교구 · 소그룹 사역보고서
        </p>
      </div>
    </footer>
  );
}
