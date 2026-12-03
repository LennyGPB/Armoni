/** Fine ligne ondulée qui défile lentement : séparateur des blocs (effet d'eau, sans couleur). */
export function WaveDivider() {
  return (
    <div aria-hidden className="h-2.5 overflow-hidden">
      <svg
        viewBox="0 0 240 10"
        preserveAspectRatio="none"
        className="h-full w-[200%] animate-wave text-fg/15 [animation-duration:14s] motion-reduce:animate-none"
      >
        <path
          d="M0 5Q15 0 30 5T60 5T90 5T120 5T150 5T180 5T210 5T240 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
