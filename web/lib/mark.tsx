/** Dokuz haberden biri seçilir: küçük noktalar elenen, büyük nokta maile giren haber. next/og ile de çizilir. */
export function Mark({ size, ink = "#14213a", kucuk }: { size: number; ink?: string; kucuk?: boolean }) {
  // Sekme simgesi 16 piksele kadar küçülür: noktalar orada erimesin diye irileşir ve koyulaşır.
  const [r, buyukR, opaklik] = kucuk ? [2, 4.2, 0.8] : [1.4, 3.7, 0.55];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      {Array.from({ length: 9 }, (_, i) => {
        const buyuk = i === 5;
        return <circle key={i} cx={4 + (i % 3) * 8} cy={4 + Math.floor(i / 3) * 8} r={buyuk ? buyukR : r} fill={ink} opacity={buyuk ? 1 : opaklik} />;
      })}
    </svg>
  );
}
