import { Suspense } from 'react';
import { AddClothes, LiveTryOn } from './_feature';

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 md:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold md:text-3xl">AR хувцас өмсөж үзэх</h1>
        <p className="text-zinc-500">Хувцсаа сонгоод өөр дээрээ шууд өмсөж үзээрэй. Таны камерын бичлэг энэ төхөөрөмжөөс гарахгүй.</p>
      </header>
      <Suspense fallback={null}>
        <AddClothes />
      </Suspense>
      <Suspense fallback={<p>Хувцаснуудыг ачаалж байна…</p>}>
        <LiveTryOn />
      </Suspense>
    </main>
  );
}
