import React, { useEffect, useMemo, useRef, useState } from "react";
// Importa hooks essenciais:
// - useState: estado local (inputs, dados, status)
// - useEffect: efeito de carregamento inicial e limpeza ao desmontar
// - useMemo: memorizar valores derivados (debounce, view ordenada e paginada)
// - useRef: manter referências mutáveis (AbortController)

/**
 * App.jsx — Pesquisa de Países (REST Countries v5)
 * - Modos: Nome | Capital | Região
 * - Debounce (400ms) com cancelamento explícito + AbortController
 * - Timeout de rede (8s)
 * - Paginação automática dos blocos da v5 (meta.total / offset) para incluir os ~250 países
 * - Filtragem defensiva por modo (garante resultados exatos mesmo quando a API ignora query params)
 * - Ordenação (nome/pop) + paginação no cliente
 */
const API = "/rc/countries/v5"; // Com proxy Vite; sem proxy usar "https://api.restcountries.com/countries/v5"
const API_KEY = import.meta.env.VITE_RC_API_KEY || "https://data.europarl.europa.eu/api/v2";
// Na v5 é mais seguro pedir os campos de topo em response_fields
const FIELDS = "names,capitals,flag,population,codes,region";

// Cache em memória das páginas complementares (offset >= 100) para não gastar a quota da API Key a cada tecla
let extraPagesCache = null;

// util: Debounce manual com método .cancel() para limpar timers pendentes ao usar Enter ou mudar o modo
const debounce = (fn, ms) => {
  let t;
  const debounced = (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
  debounced.cancel = () => clearTimeout(t);
  return debounced;
};

// --- util: fetch com timeout (encadeado ao AbortController externo) ---------
function fetchWithTimeout(url, { timeout = 8000, signal, ...opts } = {}) {
  const ac = new AbortController();
  const onAbort = () => ac.abort();
  if (signal) signal.addEventListener("abort", onAbort, { once: true });

  const timer = setTimeout(() => ac.abort(), timeout);
  return fetch(url, { ...opts, signal: ac.signal }).finally(() => {
    clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", onAbort);
  });
}

// Constrói o URL do pedido conforme o modo selecionado
function endpoint(modo, termo, offset = 0) {
  const enc = encodeURIComponent(termo.trim());
  const baseParams = `response_fields=${FIELDS}&limit=100&offset=${offset}`;

  switch (modo) {
    case "capital":
      return `${API}?capitals=${enc}&${baseParams}`;
    case "regiao":
      return `${API}?region=${enc}&${baseParams}`;
    default:
      return `${API}?q=${enc}&${baseParams}`;
  }
}

// Extrai a lista de países do payload da v5 (data.objects) ou de formatos alternativos
function extractArray(json) {
  if (Array.isArray(json?.data?.objects)) return json.data.objects;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json)) return json;
  return [];
}

// Normaliza um registo da API (compatível com v5 e v3.1)
function normalizeCountry(c) {
  const code = c.codes?.alpha_2 || c.cca2 || "";
  const nome = c.names?.common || c.name?.common || "—";
  const nomeOficial = c.names?.official || c.name?.official || "";

  const rawCapitals = Array.isArray(c.capitals)
    ? c.capitals
    : Array.isArray(c.capital)
    ? c.capital
    : c.capitals
    ? [c.capitals]
    : [];

  const capList = rawCapitals
    .map((cap) => (typeof cap === "object" ? cap?.name || cap?.common : cap))
    .filter(Boolean);

  const capital = capList[0] || "—";

  const flagUrl =
    c.flag?.url_png ||
    c.flag?.url_svg ||
    c.flag?.png ||
    c.flag?.svg ||
    c.flags?.png ||
    c.flags?.svg ||
    (code ? `https://flagcdn.com/w160/${code.toLowerCase()}.png` : "");

  return {
    id: code || nome,
    nome,
    nomeOficial,
    capital,
    allCapitals: capList.join(" "),
    regiao: c.region || "—",
    pop: Number(c.population || 0),
    flag: flagUrl,
  };
}

// Faz um pedido individual autenticado à API e valida erros HTTP
async function fetchPage(url, signal) {
  const r = await fetchWithTimeout(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    timeout: 8000,
    signal,
  });

  if (r.status === 404 || r.status === 204) {
    return { objects: [], total: 0, empty: true };
  }

  if (!r.ok) {
    let msg = `HTTP ${r.status}`;
    const ct = r.headers.get("content-type") || "";
    try {
      if (ct.includes("application/json")) {
        const j = await r.clone().json();
        msg =
          j?.errors?.[0]?.detail ||
          j?.errors?.[0]?.title ||
          j?.error?.message ||
          j?.message ||
          msg;
      } else {
        const txt = await r.clone().text();
        if (txt) msg = `${msg} — ${txt.slice(0, 120)}`;
      }
    } catch {}
    throw new Error(msg);
  }

  const ct = r.headers.get("content-type") || "";
  if (!ct.includes("application/json")) {
    throw new Error("Resposta não-JSON da API");
  }

  const json = await r.json();
  const objects = extractArray(json);
  const total = Number(json?.data?.meta?.total ?? objects.length);

  return { objects, total, empty: objects.length === 0 };
}

// Função principal de obtenção e filtragem de países:
// 1. Chama a API para a página inicial (mantendo o controlo de rede/AbortController)
// 2. Se a API devolver a lista geral paginada (total > 100), reúne as páginas restantes
// 3. Filtra rigorosamente pelo modo selecionado (nome | capital | regiao)
async function fetchCountries(termo, modo, { signal } = {}) {
  const cleanTerm = termo?.trim();
  if (!cleanTerm) return { data: [], ok: true, empty: true };

  const firstPage = await fetchPage(endpoint(modo, cleanTerm, 0), signal);
  if (firstPage.empty) return { data: [], ok: true, empty: true };

  let allRaw = [...firstPage.objects];

  // Se a v5 devolveu a lista paginada de todos os países (ex.: total ~250 e apenas 100 na 1.ª página),
  // carrega as páginas seguintes (offset 100, 200...) para incluir países de I a Z (como Portugal)
  if (firstPage.total > allRaw.length) {
    if (!extraPagesCache) {
      const offsets = [];
      for (let off = allRaw.length; off < firstPage.total; off += 100) {
        offsets.push(off);
      }
      const pages = await Promise.all(
        offsets.map((off) => fetchPage(endpoint(modo, cleanTerm, off), signal))
      );
      extraPagesCache = pages.flatMap((p) => p.objects);
    }
    allRaw = [...allRaw, ...extraPagesCache];
  }

  // Normaliza e remove eventuais duplicados pelo código do país
  const seen = new Set();
  const normalized = [];
  for (const item of allRaw) {
    const norm = normalizeCountry(item);
    if (!seen.has(norm.id)) {
      seen.add(norm.id);
      normalized.push(norm);
    }
  }

  // Filtragem de acordo com o modo selecionado pelo utilizador
  const searchLower = cleanTerm.toLowerCase();
  const filtered = normalized.filter((c) => {
    if (modo === "capital") {
      return (
        c.capital !== "—" &&
        c.allCapitals.toLowerCase().includes(searchLower)
      );
    }
    if (modo === "regiao") {
      return (
        c.regiao !== "—" &&
        c.regiao.toLowerCase().includes(searchLower)
      );
    }
    // Modo "nome": procura no nome comum e no nome oficial
    return (
      c.nome.toLowerCase().includes(searchLower) ||
      c.nomeOficial.toLowerCase().includes(searchLower)
    );
  });

  return { data: filtered, ok: true, empty: filtered.length === 0 };
}

export default function App() {
  // Termo e modo de pesquisa controlados pelo utilizador
  const [q, setQ] = useState("portugal");
  const [modo, setModo] = useState("nome"); // "nome" | "capital" | "regiao"

  // Estado de dados e interface
  const [status, setStatus] = useState("idle"); // idle | loading | success | empty | error
  const [errorMsg, setErrorMsg] = useState(null);
  const [all, setAll] = useState([]); // resultados filtrados antes de paginação/ordenação

  // Ordenação e paginação feitas no cliente
  const [sort, setSort] = useState("nome"); // "nome" | "pop"
  const [order, setOrder] = useState("asc"); // "asc" | "desc"
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Ref para guardar o AbortController do pedido em curso
  const ctrlRef = useRef(null);

  // Executa a pesquisa cancelando qualquer pedido anterior ainda pendente
  const doSearch = async (term, mode) => {
    ctrlRef.current?.abort();
    const controller = new AbortController();
    ctrlRef.current = controller;

    setStatus("loading");
    setErrorMsg(null);

    try {
      const res = await fetchCountries(term, mode, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status || "erro"}`);
      setAll(res.data);
      setPage(1); // Volta sempre à página 1 quando há nova pesquisa
      setStatus(res.empty ? "empty" : "success");
    } catch (e) {
      if (e.name === "AbortError") return; // Pedido cancelado -> ignora
      setErrorMsg(e.message || "Erro a obter dados.");
      setStatus("error");
    }
  };

  // Cria a função com debounce (400ms) para a escrita na caixa de texto
  const debouncedSearch = useMemo(
    () => debounce((term, mode) => doSearch(term, mode), 400),
    []
  );

  // Primeira carga ao montar o componente e limpeza ao desmontar
  useEffect(() => {
    doSearch(q, modo);
    return () => {
      debouncedSearch.cancel();
      ctrlRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Handlers explícitos para evitar conflitos entre escrita (com debounce) e mudança de modo (imediata)
  const handleQueryChange = (e) => {
    const novoTermo = e.target.value;
    setQ(novoTermo);
    debouncedSearch(novoTermo, modo);
  };

  const handleModoChange = (e) => {
    const novoModo = e.target.value;
    setModo(novoModo);
    debouncedSearch.cancel(); // Cancela escrita pendente e pesquisa imediatamente no novo modo
    doSearch(q, novoModo);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      debouncedSearch.cancel();
      doSearch(q, modo);
    }
  };

  // "View" derivada: ordena e pagina os resultados no cliente
  const view = useMemo(() => {
    const arr = [...all].sort((a, b) => {
      const va = sort === "pop" ? a.pop : a.nome.toLowerCase();
      const vb = sort === "pop" ? b.pop : b.nome.toLowerCase();
      if (va < vb) return order === "asc" ? -1 : 1;
      if (va > vb) return order === "asc" ? 1 : -1;
      return 0;
    });
    const start = (page - 1) * pageSize;
    return arr.slice(start, start + pageSize);
  }, [all, sort, order, page, pageSize]);

  // Metainformação para a interface: total, páginas e botões anterior/seguinte
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;
  const retry = () => doSearch(q, modo);

  // Estilos inline simples
  const wrap = { maxWidth: 900, margin: "0 auto", padding: 16, fontFamily: "system-ui, Segoe UI, Roboto, Arial" };
  const row = { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "12px 0" };
  const muted = { color: "#666", fontSize: 13 };

  return (
    <div style={wrap}>
      <header style={{ ...row, justifyContent: "space-between" }}>
        <h1>Países — Pesquisa</h1>
        <a href="https://restcountries.com/docs/countries" target="_blank" rel="noreferrer" style={muted}>
          Docs
        </a>
      </header>

      {/* Barra de controlo: termo, modo, ordenação, direção, pageSize */}
      <div style={row}>
        <input
          placeholder="Pesquisar…"
          value={q}
          onChange={handleQueryChange}
          onKeyDown={handleKeyDown}
        />

        <select value={modo} onChange={handleModoChange}>
          <option value="nome">Por Nome</option>
          <option value="capital">Por Capital</option>
          <option value="regiao">Por Região</option>
        </select>

        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="nome">Ordenar por nome</option>
          <option value="pop">Ordenar por população</option>
        </select>

        <select value={order} onChange={(e) => setOrder(e.target.value)}>
          <option value="asc">Asc</option>
          <option value="desc">Desc</option>
        </select>

        <select
          value={pageSize}
          onChange={(e) => {
            setPage(1);
            setPageSize(Number(e.target.value));
          }}
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={20}>20</option>
        </select>
        <span style={muted}>Total: {total}</span>
      </div>

      {/* Render condicional por estado de interface */}
      {status === "idle" && <p style={muted}>Pronto para pesquisar.</p>}
      {status === "loading" && <p aria-live="polite">A carregar…</p>}
      {status === "error" && (
        <p aria-live="assertive">
          {errorMsg} <button onClick={retry}>Tentar de novo</button>
        </p>
      )}
      {status === "empty" && <p aria-live="polite">Sem resultados.</p>}

      {status === "success" && (
        <>
          {/* Lista paginada e ordenada */}
          <ul style={{ listStyle: "none", padding: 0, marginTop: 12 }}>
            {view.map((c) => (
              <li
                key={c.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "64px 1fr auto",
                  gap: 12,
                  alignItems: "center",
                  border: "1px solid #eee",
                  padding: 10,
                  borderRadius: 10,
                  marginBottom: 8,
                }}
              >
                <img
                  src={c.flag}
                  alt={c.nome}
                  width={64}
                  height={42}
                  style={{ objectFit: "cover", borderRadius: 6 }}
                />
                <div>
                  <strong>{c.nome}</strong>
                  <div style={muted}>
                    {c.regiao} — Capital: {c.capital}
                  </div>
                </div>
                <div style={muted}>{c.pop.toLocaleString("pt-PT")}</div>
              </li>
            ))}
          </ul>

          {/* Paginação no cliente */}
          <div style={{ ...row, marginTop: 8 }}>
            <button disabled={!canPrev} onClick={() => setPage((p) => p - 1)}>
              Anterior
            </button>
            <span style={muted}>
              página {page} / {totalPages}
            </span>
            <button disabled={!canNext} onClick={() => setPage((p) => p + 1)}>
              Seguinte
            </button>
          </div>
        </>
      )}
    </div>
  );
}