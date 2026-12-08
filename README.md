# Deezer Explorer — M7 Tarefa Final

SPA em **React + Vite** que pesquisa músicas na **API pública da Deezer**, com filtros, ordenação e paginação no cliente, fetch robusto (cancelamento, timeout, tratamento de erros) e **favoritos/preferências guardados em `localStorage`**.

> Trabalho realizado por: **Daniel Cadorme** _(acrescentar os restantes elementos do grupo)_

---

## 1. API escolhida

**Deezer API** — pública, sem chave, sem autenticação para pesquisa.
Documentação: <https://developers.deezer.com/api> · Chart: <https://developers.deezer.com/api/chart> · Pesquisa: <https://developers.deezer.com/api/search> · Track: <https://developers.deezer.com/api/track>

A Deezer **não envia cabeçalhos CORS**, por isso em desenvolvimento os pedidos passam pelo **proxy do Vite** (ver secção 4).

### Endpoints usados

| Método | Endpoint (na app)            | Endpoint real (Deezer)                          | Uso                                                       |
| ------ | ---------------------------- | ----------------------------------------------- | --------------------------------------------------------- |
| GET    | `/api/search?q=&index=0&limit=100` | `https://api.deezer.com/search?q=&index=0&limit=100` | Pesquisa de músicas (coleção)                    |
| GET    | `/api/chart/0/tracks?limit=100` | `https://api.deezer.com/chart/0/tracks?limit=100` | Top atual da Deezer (mostrado quando a pesquisa está vazia) |
| GET    | `/api/track/{id}`            | `https://api.deezer.com/track/{id}`             | Detalhe de uma música (data de lançamento, BPM, n.º faixa) |

---

## 2. Contrato API ↔ UI

### Pedido

| Parâmetro | Onde é tratado | Descrição |
| --------- | -------------- | --------- |
| `q`       | API (query string) | Termo de pesquisa (2–60 caracteres, validado no cliente). |
| `index` / `limit` | API (query string) | Pedimos sempre `index=0&limit=100`: os 100 resultados mais relevantes. |
| `page` / `pageSize` | **Cliente** | Paginação feita no browser sobre os resultados recebidos (5, 10, 20 ou 50 por página). |
| `sort` / `order` | **Cliente** | Ordenação por `rank`, `title`, `artist` ou `duration`, `asc`/`desc` (whitelist). |
| filtros | **Cliente** | `explicit` (todas / sem explícito / só explícitas) e duração máxima em minutos. |

**Headers enviados:** `Accept: application/json` · Método: `GET`.

### Respostas

**Coleção** (`/search`) — exemplo com valores ilustrativos:

```json
{
  "data": [
    {
      "id": 3135556,
      "title": "Harder, Better, Faster, Stronger",
      "title_short": "Harder, Better, Faster, Stronger",
      "duration": 224,
      "rank": 875342,
      "explicit_lyrics": false,
      "preview": "https://cdnt-preview.dzcdn.net/...mp3",
      "link": "https://www.deezer.com/track/3135556",
      "artist": { "id": 27, "name": "Daft Punk" },
      "album": { "id": 302127, "title": "Discovery", "cover_medium": "https://...250x250.jpg", "cover_big": "https://...500x500.jpg" }
    }
  ],
  "total": 412,
  "next": "https://api.deezer.com/search?q=...&index=100"
}
```

**Item** (`/track/{id}`): o mesmo objeto, com campos extra como `release_date` (`"2001-03-07"`), `bpm`, `track_position`.

**Erro:** a Deezer responde muitas vezes com **HTTP 200** e um objeto de erro no corpo:

```json
{ "error": { "type": "DataException", "message": "no data", "code": 800 } }
```

| Situação | Tratamento na UI |
| -------- | ---------------- |
| `200` com `data: []` | Estado **empty** |
| `404` (HTTP) | Estado **empty** (não é tratado como erro) |
| `200` com `error.code = 800` ("no data") | Estado **empty** |
| `200` com `error.code = 4` (quota) | Estado **error** — "A Deezer limitou temporariamente os pedidos…" |
| `!response.ok` (4xx/5xx) | Estado **error** com mensagem humana + **Tentar de novo** |
| Timeout (8 s) | Estado **error** — "A Deezer demorou mais de 8 segundos…" |
| Sem rede / proxy desligado | Estado **error** — "Não foi possível contactar o servidor…" |
| Pedido cancelado (nova pesquisa) | Ignorado em silêncio |

**Normalização do payload** (`src/api/deezer.js → normalizeCollection`): aceita `[]`, `{ data: [] }` ou qualquer outra coisa (→ `[]`). Cada item passa por `normalizeTrack`, que valida tipos, remove itens sem `id` e remove duplicados.

---

## 3. Campos extraídos do JSON

| Campo na UI | Campo Deezer | Tipo | Formatação no frontend |
| ----------- | ------------ | ---- | ---------------------- |
| Título | `title_short` (ou `title`) | **String** | `formatText` → fallback **"—"** |
| Artista | `artist.name` | String | fallback "—" |
| Álbum | `album.title` | String | fallback "—" |
| Capa | `album.cover_big` (500×500) / `cover_xl` no detalhe | **Imagem/URL** | `alt` descritivo ("Capa do álbum X de Y") + imagem de fallback se faltar/falhar |
| Duração | `duration` (segundos) | **Número** | `m:ss` (ex.: 3:44) + texto para leitores de ecrã |
| Popularidade | `rank` | Número | `toLocaleString('pt-PT')` (ex.: 875 342) |
| Explícito | `explicit_lyrics` | **Booleano** | badge **✔ Explícito** / **✖ Não explícito** |
| Data de lançamento | `release_date` (só em `/track/{id}`) | **Data** | `Intl.DateTimeFormat('pt-PT', { dateStyle: 'long' })` → "7 de março de 2001" |
| BPM / N.º faixa | `bpm`, `track_position` | Número | `toLocaleString('pt-PT')`, "—" se 0/em falta |
| Excerto áudio | `preview` | URL | `<audio controls>` (30 s) |
| Link | `link` | URL | "Abrir na Deezer" (novo separador) |
| Adicionado em | `addedAt` (gerado pela app) | Data/Hora | `Intl.DateTimeFormat` → "08/12/2026, 20:15" |
| Total na Deezer | `total` | Número | `toLocaleString('pt-PT')` |

---

### Página inicial

- Na primeira visita a app abre logo com uma pesquisa por **The Weeknd**.
- Por baixo da pesquisa há **atalhos de artistas** (The Weeknd, Lana Del Rey, Travis Scott, Drake, SZA, …) que pesquisam com um clique (`src/components/ArtistChips.jsx`).
- **🔥 Top Deezer** (ou apagar a pesquisa) mostra o top atual da Deezer.

## 4. Como correr em desenvolvimento

Requisitos: **Node.js 18+** e npm.

```bash
npm install
npm run dev
```

Abrir <http://localhost:5173>.

### Nota sobre o proxy do Vite (CORS)

A Deezer não permite pedidos diretos a partir do browser (não envia `Access-Control-Allow-Origin`). Em `vite.config.js` está configurado um proxy:

```js
'/api': {
  target: 'https://api.deezer.com',
  changeOrigin: true,
  rewrite: (path) => path.replace(/^\/api/, ''),
}
```

Ou seja, a app pede `http://localhost:5173/api/search?q=...` e é o servidor do Vite que faz o pedido a `https://api.deezer.com/search?q=...`. Para o browser o pedido é _same-origin_, por isso não há problema de CORS.

- **A app tem de ser aberta através de `npm run dev`** (ou `npm run preview`). Abrir o `index.html` diretamente ou servir a pasta `dist/` com outro servidor não funciona, porque não existe proxy.
- O mesmo proxy está ativo em `npm run preview` (para testar o build: `npm run build && npm run preview` → <http://localhost:4173>).
- **Publicar online (opcional):** o `vercel.json` faz no Vercel o mesmo que o proxy do Vite (`/api/*` → `https://api.deezer.com/*`), por isso a app também funciona depois de publicada.
- A base da API pode ser alterada com a variável de ambiente `VITE_API_BASE` (ex.: para um backend-proxy em produção).

### Simular erros para a demonstração (só em dev)

| URL | Efeito |
| --- | ------ |
| `http://localhost:5173/?simular=erro` | A 1.ª pesquisa falha com HTTP 503 → aparece o erro e o botão **Tentar de novo** (que já funciona) |
| `http://localhost:5173/?simular=timeout` | A 1.ª pesquisa falha por timeout |

Também se pode testar com o DevTools → separador **Network** → **Offline**, pesquisar, voltar a **No throttling** e carregar em **Tentar de novo**.

---

## 5. Persistência (localStorage)

Toda a persistência está no **`localStorage`** do browser, com o prefixo `m7-deezer:`.

| Chave | Conteúdo | Ficheiro |
| ----- | -------- | -------- |
| `m7-deezer:favoritos` | Array de músicas favoritas (já normalizadas) + `addedAt` (ISO 8601) | `src/hooks/useFavorites.js` |
| `m7-deezer:preferencias` | Último termo, filtro explícito, duração máx., campo e ordem de ordenação, itens por página, separador ativo | `src/App.jsx` (`useLocalStorage`) |
| `m7-deezer:cache` | Cache leve das últimas 8 pesquisas (validade de 10 min) | `src/utils/cache.js` |

- Os valores lidos são **validados** antes de usar (whitelists para ordenação/filtros/page size; favoritos sem `id` numérico são descartados), por isso dados corrompidos não partem a app.
- Todos os acessos ao `localStorage` estão protegidos com `try/catch` (`src/utils/storage.js`).

### Como testar

1. Pesquisar (ex.: `daft punk`), mudar a ordenação para **Duração / Ascendente**, escolher **20** por página e marcar 2 músicas com **☆ Favoritar**.
2. Recarregar a página (F5): o termo, a ordenação, o page size e os resultados voltam (a mensagem de estado indica **(cache)**).
3. Abrir o separador **★ Favoritos**: as músicas continuam lá, com a data em que foram adicionadas.
4. DevTools → **Application** → **Local Storage** → `http://localhost:5173` para ver as chaves `m7-deezer:*`. Apagar `m7-deezer:favoritos` e recarregar para confirmar que a lista fica vazia.

---

## 6. Funcionalidades vs. requisitos

| Requisito | Onde |
| --------- | ---- |
| Pesquisa com debounce de 400 ms + Enter imediato | `hooks/useDebounce.js`, `components/SearchForm.jsx`, `App.jsx` |
| Filtro + ordenação asc/desc | `components/Toolbar.jsx`, `utils/listOps.js` |
| Paginação no cliente (page size + navegação) | `components/Pagination.jsx`, `utils/listOps.js → paginate` |
| Estados loading / empty / error (+ Tentar de novo) / success | `hooks/useTrackSearch.js`, `components/StatusMessage.jsx`, `App.jsx` |
| AbortController (cancela pedido anterior) | `hooks/useTrackSearch.js` (`controllerRef`), `utils/http.js` |
| Timeout 8 s | `utils/http.js → fetchJson`, `config.js` |
| `!response.ok` antes de `json()` | `utils/http.js → fetchJson` |
| 404 = empty | `utils/http.js` (`notFound`) + `api/deezer.js` |
| Normalização `[]` e `{data:[]}` | `api/deezer.js → normalizeCollection` |
| Persistência localStorage | `hooks/useLocalStorage.js`, `hooks/useFavorites.js`, `utils/cache.js` |
| Proxy Vite (CORS) | `vite.config.js` |
| Acessibilidade (aria-live, labels) | `StatusMessage.jsx`, todos os `<label htmlFor>`, `aria-pressed`, `<dialog>` nativo |
| Responsividade | `styles/index.css` (grelha `auto-fill`, media query 640 px) |
| ≥3 tipos de dados formatados | string, número, booleano, imagem, data — `utils/format.js` |
| Validação HTML5 + `reportValidity`/`setCustomValidity` | `SearchForm.jsx`, `Toolbar.jsx`, `utils/validation.js` |
| Hooks `useState`, `useEffect`, `useMemo`, `useRef` | `App.jsx`, `hooks/*` |

---

## 7. Estrutura do projeto

```
├── index.html
├── vite.config.js          # proxy /api → api.deezer.com
├── public/
│   ├── favicon.svg
│   └── cover-fallback.svg  # imagem usada quando a capa falha
└── src/
    ├── main.jsx
    ├── App.jsx             # composição: pesquisa → filtrar → ordenar → paginar
    ├── config.js           # timeout, debounce, limites, whitelists
    ├── api/
    │   └── deezer.js       # endpoints + normalização (contrato API ↔ UI)
    ├── components/
    │   ├── SearchForm.jsx
    │   ├── ArtistChips.jsx
    │   ├── Toolbar.jsx
    │   ├── StatusMessage.jsx
    │   ├── TrackList.jsx / TrackCard.jsx / CoverImage.jsx / ExplicitBadge.jsx
    │   ├── Pagination.jsx
    │   └── TrackDetailsDialog.jsx
    ├── hooks/
    │   ├── useDebounce.js
    │   ├── useLocalStorage.js
    │   ├── useFavorites.js
    │   ├── useTrackSearch.js
    │   └── useTrackDetails.js
    ├── utils/
    │   ├── http.js         # fetchJson (abort, timeout, !ok, 404) + mensagens de erro
    │   ├── format.js       # Intl.NumberFormat / DateTimeFormat pt-PT
    │   ├── validation.js
    │   ├── listOps.js      # filter / sort / paginate
    │   ├── storage.js      # localStorage seguro
    │   ├── cache.js
    │   └── devSimulation.js
    └── styles/
        └── index.css
```

## 8. Decisões técnicas

- **Paginação/ordenação no cliente:** a Deezer não permite ordenar a pesquisa por todos os campos pedidos, por isso pedimos 100 resultados de uma vez e filtramos/ordenamos/paginamos no browser com `useMemo` (rápido e sem pedidos extra ao mudar de página).
- **Cancelamento:** cada pesquisa nova faz `abort()` à anterior, para que uma resposta lenta e antiga nunca substitua uma mais recente.
- **Sem pedido duplicado:** se o termo não mudou (ex.: Enter seguido do debounce), o pedido não é repetido.
- **Cache leve:** volta a mostrar uma pesquisa recente sem pedido à API (poupa a quota da Deezer); o botão "Tentar de novo" ignora sempre a cache.
- **Sem dependências extra:** só React e Vite.

## Licença / créditos

Dados fornecidos pela [Deezer API](https://developers.deezer.com/api). Projeto académico (M7).
