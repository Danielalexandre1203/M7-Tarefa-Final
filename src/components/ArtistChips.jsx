/** Atalhos de pesquisa: um clique pesquisa logo o artista. */
export const FEATURED_ARTISTS = [
  'The Weeknd',
  'Lana Del Rey',
  'Travis Scott',
  'Drake',
  'SZA',
  'Frank Ocean',
  'Kendrick Lamar',
  'Billie Eilish',
  'Dua Lipa',
  'Bad Bunny',
  'Post Malone',
  'Ariana Grande',
];

export default function ArtistChips({ current, onPick }) {
  const active = current.trim().toLowerCase();

  return (
    <div className="chips" role="group" aria-label="Pesquisas rápidas por artista">
      <button
        type="button"
        className={active === '' ? 'chip is-active' : 'chip'}
        aria-pressed={active === ''}
        onClick={() => onPick('')}
      >
        🔥 Top Deezer
      </button>
      {FEATURED_ARTISTS.map((name) => (
        <button
          key={name}
          type="button"
          className={active === name.toLowerCase() ? 'chip is-active' : 'chip'}
          aria-pressed={active === name.toLowerCase()}
          onClick={() => onPick(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
