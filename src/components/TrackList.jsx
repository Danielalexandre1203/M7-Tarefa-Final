import TrackCard from './TrackCard';

export default function TrackList({ tracks, isFavorite, onToggleFavorite, onOpenDetails, label }) {
  return (
    <ul className="grid" aria-label={label}>
      {tracks.map((track) => (
        <li key={track.id}>
          <TrackCard
            track={track}
            favorite={isFavorite(track.id)}
            onToggleFavorite={onToggleFavorite}
            onOpenDetails={onOpenDetails}
          />
        </li>
      ))}
    </ul>
  );
}

/** Esqueleto mostrado durante o loading (decorativo, escondido dos leitores de ecrã). */
export function TrackListSkeleton({ count = 6 }) {
  return (
    <ul className="grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className="card card--skeleton">
            <div className="card__cover skeleton" />
            <div className="card__body">
              <div className="skeleton skeleton--line" />
              <div className="skeleton skeleton--line skeleton--short" />
              <div className="skeleton skeleton--line skeleton--short" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
