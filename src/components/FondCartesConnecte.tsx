export function FondCartesConnecte() {
  const motifSvg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
      <g fill="none" stroke="#5eead4" stroke-opacity="0.14" stroke-width="1.2">
        <rect x="18" y="22" width="46" height="66" rx="6" transform="rotate(-12 41 55)" />
        <rect x="108" y="94" width="46" height="66" rx="6" transform="rotate(14 131 127)" />
      </g>
      <g fill="#5eead4" fill-opacity="0.12" font-family="Georgia, serif" font-size="16">
        <text x="33" y="61" transform="rotate(-12 41 55)">♠</text>
        <text x="123" y="133" transform="rotate(14 131 127)">♥</text>
      </g>
      <g fill="#38bdf8" fill-opacity="0.10" font-family="Georgia, serif" font-size="13">
        <text x="124" y="46">♦</text>
        <text x="36" y="146">♣</text>
      </g>
    </svg>`
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{
        backgroundColor: "#061b21",
        backgroundImage: `
          radial-gradient(circle at 20% 15%, rgba(20, 184, 166, 0.22), transparent 45%),
          radial-gradient(circle at 82% 78%, rgba(6, 182, 212, 0.16), transparent 50%),
          url("data:image/svg+xml,${motifSvg}"),
          linear-gradient(160deg, #05181e 0%, #092c34 55%, #041318 100%)
        `,
        backgroundSize: "cover, cover, 180px 180px, cover",
      }}
    />
  );
}
