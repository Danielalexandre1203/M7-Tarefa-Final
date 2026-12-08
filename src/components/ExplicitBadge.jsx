/** Booleano → badge com ícone ✔/✖ e texto (a cor nunca é a única pista). */
export default function ExplicitBadge({ explicit }) {
  return explicit ? (
    <span className="badge badge--explicit" title="Letra com conteúdo explícito">
      <span aria-hidden="true">✔</span> Explícito
    </span>
  ) : (
    <span className="badge badge--clean" title="Sem conteúdo explícito">
      <span aria-hidden="true">✖</span> Não explícito
    </span>
  );
}
