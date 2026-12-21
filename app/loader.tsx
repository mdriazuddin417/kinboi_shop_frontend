export default function BrandLoader({ message = "" }: { message?: string }) {
  return (
    <div className="brandLoad" role="status" aria-live="polite">
      <div className="loadLogo">
        <img
          alt="Kinboi.shop"
          src="/kinboi-logo.webp"
          width="180"
          height="90"
          fetchPriority="high"
        />
      </div>
      <div className="loadRail">
        <i />
      </div>
      {message ? (
        <span>{message}</span>
      ) : (
        <span className="sr-only">Loading Kinboi…</span>
      )}
    </div>
  );
}
