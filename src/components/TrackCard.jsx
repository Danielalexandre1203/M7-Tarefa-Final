import CoverImage from './CoverImage';
import ExplicitBadge from './ExplicitBadge';
import { describeDuration, formatDateTime, formatDuration, formatNumber, formatText } from '../utils/format';

/**
 * Cartão de uma música. Mostra os vários tipos de dados vindos da API:
 *   string (título/artista/álbum), número (duração, popularidade),
 *   booleano (explícito), imagem (capa) e data/hora (quando foi adicionada aos favoritos).
 */
export default function TrackCard({ track, favorite, onToggleFavorite, onOpenDetails }) {
  const title = formatText(track.title);
  const artist = formatText(track.artist);
  const album = formatText(track.album);
  const coverAlt = `Capa do álbum ${album} de ${artist}`;

  return (
    <article className="card" aria-labelledby={`track-${track.id}-title`}>
      <CoverImage key={track.cover} className="card__cover" src={track.cover} alt={coverAlt} />

      <div className="card__body">
        <h3 id={`track-${track.id}-title`} className="card__title" title={track.titleFull || title}>
          {title}
        </h3>
        <p className="card__artist">{artist}</p>
        <p className="card__album">{album}</p>

        <dl className="card__meta">
          <div>
            <dt>Duração</dt>
            <dd>
              <span aria-hidden="true">{formatDuration(track.duration)}</span>
              <span className="visually-hidden">{describeDuration(track.duration)}</span>
            </dd>
          </div>
          <div>
            <dt>Popularidade</dt>
            <dd>{formatNumber(track.rank)}</dd>
          </div>
        </dl>

        <ExplicitBadge explicit={track.explicit} />

        {track.addedAt && <p className="card__added">Adicionado em {formatDateTime(track.addedAt)}</p>}
      </div>

      <div className="card__actions">
        <button
          type="button"
          className={favorite ? 'btn btn--fav is-active' : 'btn btn--fav'}
          aria-pressed={favorite}
          onClick={() => onToggleFavorite(track)}
        >
          <span aria-hidden="true">{favorite ? '★' : '☆'}</span>
          <span className="visually-hidden">{favorite ? 'Remover dos favoritos: ' : 'Adicionar aos favoritos: '}</span>
          <span className="visually-hidden">{title}</span>
          <span className="btn__text">{favorite ? 'Favorito' : 'Favoritar'}</span>
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => onOpenDetails(track)}>
          Detalhes<span className="visually-hidden"> de {title}</span>
        </button>
      </div>
    </article>
  );
}
