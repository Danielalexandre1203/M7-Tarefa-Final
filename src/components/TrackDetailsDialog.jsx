import { useEffect, useRef } from 'react';
import CoverImage from './CoverImage';
import ExplicitBadge from './ExplicitBadge';
import { useTrackDetails } from '../hooks/useTrackDetails';
import { formatDate, formatDuration, formatNumber, formatText } from '../utils/format';

/**
 * Detalhe de uma música numa <dialog> nativa (foco preso, Esc fecha).
 * Faz GET /track/{id} para obter campos que a pesquisa não traz (data de lançamento, BPM…).
 */
export default function TrackDetailsDialog({ track, onClose, favorite, onToggleFavorite }) {
  const dialogRef = useRef(null);
  const details = useTrackDetails(track?.id ?? null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (track && !dialog.open) dialog.showModal();
    if (!track && dialog.open) dialog.close();
  }, [track]);

  // Evento nativo "close" (botão ✕, tecla Esc ou clique no fundo) → avisa o App.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    dialog.addEventListener('close', onClose);
    return () => dialog.removeEventListener('close', onClose);
  }, [onClose]);

  // Junta o que já sabemos (da lista) com o que vem do detalhe.
  const data = { ...track, ...(details.track ?? {}) };
  const title = formatText(data.titleFull || data.title);
  const artist = formatText(data.artist);
  const album = formatText(data.album);

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="details-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close(); // clique no fundo fecha
      }}
    >
      {track && (
        <div className="dialog__content">
          <button type="button" className="btn btn--ghost dialog__close" onClick={() => dialogRef.current.close()} aria-label="Fechar detalhes">
            ✕
          </button>

          <CoverImage key={data.coverBig} className="dialog__cover" src={data.coverBig} alt={`Capa do álbum ${album} de ${artist}`} size={500} />

          <div className="dialog__info">
            <h2 id="details-title">{title}</h2>
            <p className="card__artist">{artist}</p>

            <p className="status" role="status" aria-live="polite">
              {details.status === 'loading' && 'A carregar detalhes…'}
              {details.status === 'empty' && 'Esta música já não está disponível na Deezer.'}
            </p>
            {details.status === 'error' && (
              <div className="status status--error" role="alert">
                <p>{details.error}</p>
                <button type="button" className="btn btn--primary" onClick={details.retry}>
                  Tentar de novo
                </button>
              </div>
            )}

            <dl className="details">
              <div>
                <dt>Álbum</dt>
                <dd>{album}</dd>
              </div>
              <div>
                <dt>Data de lançamento</dt>
                <dd>{details.status === 'success' ? formatDate(data.releaseDate) : '…'}</dd>
              </div>
              <div>
                <dt>Duração</dt>
                <dd>{formatDuration(data.duration)}</dd>
              </div>
              <div>
                <dt>Popularidade</dt>
                <dd>{formatNumber(data.rank)}</dd>
              </div>
              <div>
                <dt>BPM</dt>
                <dd>{details.status === 'success' ? formatNumber(data.bpm) : '…'}</dd>
              </div>
              <div>
                <dt>Faixa n.º</dt>
                <dd>{formatNumber(data.trackPosition)}</dd>
              </div>
            </dl>

            <ExplicitBadge explicit={data.explicit} />

            {data.preview ? (
              <figure className="dialog__preview">
                <figcaption>Excerto de 30 segundos</figcaption>
                <audio controls preload="none" src={data.preview}>
                  O teu browser não suporta áudio.
                </audio>
              </figure>
            ) : (
              <p className="muted">Sem excerto de áudio disponível.</p>
            )}

            <div className="dialog__actions">
              <button
                type="button"
                className={favorite ? 'btn btn--fav is-active' : 'btn btn--fav'}
                aria-pressed={favorite}
                onClick={() => onToggleFavorite(track)}
              >
                <span aria-hidden="true">{favorite ? '★' : '☆'}</span> {favorite ? 'Nos favoritos' : 'Adicionar aos favoritos'}
              </button>
              {data.link && (
                <a className="btn btn--ghost" href={data.link} target="_blank" rel="noopener noreferrer">
                  Abrir na Deezer<span className="visually-hidden"> (abre num novo separador)</span> ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
