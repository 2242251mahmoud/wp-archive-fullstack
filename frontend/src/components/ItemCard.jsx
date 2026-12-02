export default function ItemCard({ item }) {
  const rating = Number(item.rating);
  const description = item.description?.trim() || 'No description available yet.';
  const hasMoreDescription = description.length > 120;

  return (
    <article className="item-card">
      <div className="item-card-header">
        <h2>{item.name}</h2>
      </div>
      <div className="item-card-body">
        <p className="description">
          {hasMoreDescription ? `${description.slice(0, 120).trimEnd()}…` : description}
        </p>
        <div className="meta">
          <span className="author">By {item.author || 'WordPress community'}</span>
          {Number.isFinite(rating) && rating > 0 && (
            <span className="rating" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
              ★ {rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
      <div className="item-card-footer">
        <a
          href={item.download_link}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-download"
        >
          View on WordPress.org
        </a>
      </div>
    </article>
  );
}
