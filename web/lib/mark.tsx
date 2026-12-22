/** Dokuz haberden biri seçilir: küçük noktalar elenen, büyük nokta maile giren haber. next/og ile de çizilir. */
export function Mark({ size, ink = "#14213a" }: { size: number; ink?: string }) {
  const u = size / 24;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: size, height: size }}>
      {Array.from({ length: 9 }, (_, i) => {
        const buyuk = i === 5;
        const d = (buyuk ? 7.4 : 2.8) * u;
        return (
          <div key={i} style={{ width: 8 * u, height: 8 * u, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: d, height: d, borderRadius: d, background: ink, opacity: buyuk ? 1 : 0.55 }} />
          </div>
        );
      })}
    </div>
  );
}
