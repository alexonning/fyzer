export default function Loading() {
  return (
    <div className="space-y-10 sm:space-y-14" aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando</span>

      <div className="space-y-3">
        <div className="skeleton h-3 w-28" />
        <div className="skeleton h-10 w-64 max-w-full" />
        <div className="skeleton h-3 w-80 max-w-full" />
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <div className="skeleton lg:col-span-3 h-52 rounded-[18px]" />
        <div className="lg:col-span-2 grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="skeleton h-24 rounded-[18px]" />
          <div className="skeleton h-24 rounded-[18px]" />
          <div className="skeleton h-24 rounded-[18px] col-span-2 lg:col-span-1" />
        </div>
      </div>

      <div className="skeleton h-28 rounded-[18px]" />

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="skeleton h-80 rounded-[18px]" />
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[4.4rem] rounded-[18px]" />
          ))}
        </div>
      </div>
    </div>
  );
}
