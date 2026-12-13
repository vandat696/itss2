export default function Loading() {
  return (
    <div className="stack" role="status" aria-live="polite" aria-label="Đang tải dữ liệu">
      <div className="card stack compact loading-skeleton">
        <div className="skeleton-bar short" />
        <div className="skeleton-bar wide" />
        <div className="skeleton-bar medium" />
      </div>
      <div className="card stack compact loading-skeleton">
        <div className="skeleton-bar medium" />
        <div className="skeleton-bar wide" />
      </div>
    </div>
  );
}
