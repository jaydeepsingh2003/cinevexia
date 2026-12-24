export default function Loading() {
  return (
    <div className="cinema-container cinema-home" role="status" aria-label="Loading">
      <div className="cinema-hero motion-safe:animate-pulse" />
      <div className="cinema-rows">
        <div className="cinema-rail-placeholder">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="cinema-poster-skeleton motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
