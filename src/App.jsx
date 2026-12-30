import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { obterDeputados } from "./api.js";
import { useDebounce } from "./debounce.js";

const compararTexto = new Intl.Collator("pt-PT", {
  sensitivity: "base",
  numeric: true,
}).compare;

function lerStorage(chave, valorInicial) {
  try {
    const valor = window.localStorage.getItem(chave);
    return valor === null ? valorInicial : JSON.parse(valor);
  } catch {
    return valorInicial;
  }
}

function guardarStorage(chave, valor) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor));
  } catch {// isto esta a funcionar mal, mas nao sei como tratar o erro de forma normal(esta a funcioanr) Acessibilidade    Utilizar aria-live e labels associados aos campos.
  }
}

function lerConfiguracao(chave, valorInicial) {
  const guardada = lerStorage(chave, null);
  if (!guardada || typeof guardada !== "object") return valorInicial;
  return { ...valorInicial, ...guardada };
}

function MensagemVazia({ tipo }) {
  return (
    <div className="estado-vazio" role="status" aria-live="polite">
      <span aria-hidden="true">0</span>
      <h2>Não foram encontrados resultados.</h2>
      <p>Não existem {tipo} que correspondam aos filtros atuais.</p>
    </div>
  );
}

function Inicio() {
  return (
    <main className="pagina-inicial">
      <span className="selo">União Europeia · Parlamento</span>
      <h1>Parlamento Europeu <span>Normal</span></h1>
      <p className="introducao">
        Explora os deputados, grupos políticos e partidos nacionais do Parlamento Europeu.
      </p>

      <nav className="navegacao-principal" aria-label="Explorar o parlamento">
        <Link className="cartao-navegacao" to="/deputados">
          <span className="icone-navegacao" aria-hidden="true">01</span>
          <h2>Deputados atuais</h2>
          <p>Conhece os representantes e filtra por nome, país ou grupo político.</p>
        </Link>
        <Link className="cartao-navegacao" to="/grupos-politicos">
          <span className="icone-navegacao" aria-hidden="true">02</span>
          <h2>Grupos políticos</h2>
          <p>Descobre os grupos e compara o número de deputados.</p>
        </Link>
        <Link className="cartao-navegacao" to="/partidos">
          <span className="icone-navegacao" aria-hidden="true">03</span>
          <h2>Partidos nacionais</h2>
          <p>Explora os partidos representados e a sua distribuição.</p>
        </Link>
      </nav>
      <footer>
        <p>Feito por Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo</p>
      </footer>
    </main>
  );
}

function GruposPoliticos() {
  const [grupos, setGrupos] = useState([]);
  const [estado, setEstado] = useState("A carregar grupos políticos...");
  const configuracaoInicial = lerConfiguracao("filtros-grupos", {
    pesquisa: "",
    ordenacao: "quantidade",
    direcao: "desc",
  });
  const [pesquisa, setPesquisa] = useState(configuracaoInicial.pesquisa);
  const [pesquisaAplicada, pesquisarJa] = useDebounce(pesquisa);
  const [ordenacao, setOrdenacao] = useState(configuracaoInicial.ordenacao);
  const [direcao, setDirecao] = useState(configuracaoInicial.direcao);
  const [favoritos, setFavoritos] = useState(() =>
    lerStorage("favoritos-grupos", [])
  );
  const [mostrarFavoritos, setMostrarFavoritos] = useState(
    () => lerStorage("mostrar-favoritos-grupos", false)
  );

  useEffect(() => {
    guardarStorage("filtros-grupos", { pesquisa, ordenacao, direcao });
  }, [pesquisa, ordenacao, direcao]);

  useEffect(() => {
    guardarStorage("favoritos-grupos", favoritos);
  }, [favoritos]);

  useEffect(() => {
    guardarStorage("mostrar-favoritos-grupos", mostrarFavoritos);
  }, [mostrarFavoritos]);

  useEffect(() => {
    const controlador = new AbortController();
    const timeout = setTimeout(() => {
      controlador.abort();
    }, 8000);

    async function carregarGrupos() {
      try {
        const lista = await obterDeputados({ signal: controlador.signal });
        const contagem = {};

        lista.forEach((deputado) => {
          const grupo = deputado.grupo;

          if (grupo) {
            contagem[grupo] = (contagem[grupo] || 0) + 1;
          }
        });

        setGrupos(
          Object.entries(contagem)
            .map(([sigla, quantidade]) => ({ sigla, quantidade }))
        );

        setEstado("Grupos políticos encontrados.");
      } catch (erro) {
        // ISTO AQUI É PARA CANCELAR O PEDIDO, NAO APAGEM ESTE COMENTÁRIO PLS
        if (controlador.signal.aborted) return;

        setEstado(`Erro: ${erro.message}`);
      }
      finally {
        clearTimeout(timeout);
      }
    }

    carregarGrupos();

    return () => {
      clearTimeout(timeout);
      controlador.abort();
    };
  }, []);

  const gruposFiltrados = grupos.filter((grupo) => {
    const correspondePesquisa = grupo.sigla
      .toLowerCase()
      .includes(pesquisaAplicada.toLowerCase());
    const correspondeFavoritos =
      !mostrarFavoritos || favoritos.includes(grupo.sigla);

    return correspondePesquisa && correspondeFavoritos;
  });

  const gruposOrdenados = [...gruposFiltrados].sort((a, b) => {
    const resultado =
      ordenacao === "sigla"
        ? compararTexto(a.sigla, b.sigla)
        : a.quantidade - b.quantidade;

    return direcao === "asc" ? resultado : -resultado;
  });

  return (
    <main>
      <Link to="/">Voltar ao início</Link>
      <h1>Grupos Políticos</h1>
      <p role="status" aria-live="polite">{estado}</p>

      <label htmlFor="pesquisa-grupos">Pesquisar grupos políticos</label>
      <input
        id="pesquisa-grupos"
        className="barra-pesquisa"
        type="text"
        placeholder={'Ex: "PPE"'}
        value={pesquisa}
        onChange={(e) => setPesquisa(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") pesquisarJa();
        }}
      />

      <div className="controles-ordenacao">
        <label htmlFor="ordenar-grupos">
          Ordenar por
          <select id="ordenar-grupos" value={ordenacao} onChange={(e) => setOrdenacao(e.target.value)}>
            <option value="quantidade">Número de deputados</option>
            <option value="sigla">Nome do grupo</option>
          </select>
        </label>
        <label htmlFor="ordem-grupos">
          Ordem
          <select id="ordem-grupos" value={direcao} onChange={(e) => setDirecao(e.target.value)}>
            <option value="asc">Crescente</option>
            <option value="desc">Decrescente</option>
          </select>
        </label>
        <button
          type="button"
          className={mostrarFavoritos ? "botao-favoritos ativo" : "botao-favoritos"}
          aria-pressed={mostrarFavoritos}
          onClick={() => setMostrarFavoritos((valor) => !valor)}
        >
          {mostrarFavoritos ? "Mostrar todos" : "Mostrar favoritos"}
        </button>
      </div>
      <p role="status" aria-live="polite">{gruposFiltrados.length} grupos apresentados.</p>
      {gruposFiltrados.length === 0 &&
        estado !== "A carregar grupos políticos..." &&
        !estado.startsWith("Erro") && (
          <MensagemVazia tipo="grupos políticos" />
        )}
      <section className="grelha-grupos">
        {gruposOrdenados.map((grupo) => (
          <article className="cartao-grupo" key={grupo.sigla}>
            <button
              type="button"
              className={favoritos.includes(grupo.sigla) ? "botao-favorito ativo" : "botao-favorito"}
              aria-label={favoritos.includes(grupo.sigla) ? "Remover dos favoritos" : "Adicionar aos favoritos"}
              aria-pressed={favoritos.includes(grupo.sigla)}
              onClick={() => setFavoritos((atuais) =>
                atuais.includes(grupo.sigla)
                  ? atuais.filter((sigla) => sigla !== grupo.sigla)
                  : [...atuais, grupo.sigla]
              )}
            >
              ★
            </button>
            <h2>{grupo.sigla}</h2>
            <p>{grupo.quantidade} deputados</p>
          </article>
        ))}
      </section>
      <footer>
        <p>Feito por Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo</p>
      </footer>
    </main>
  );
}

function Deputados() {
  const [deputados, setDeputados] = useState([]);
  const [estado, setEstado] = useState("A carregar deputados...");
  const [pagina, setPagina] = useState(1);
  const deputadosPorPagina = 20;

  const configuracaoInicial = lerConfiguracao("filtros-deputados", {
    pesquisa: "",
    ordenacao: "nome",
    direcao: "asc",
  });

  const [pesquisa, setPesquisa] = useState(configuracaoInicial.pesquisa);
  const [pesquisaAplicada, pesquisarJa] = useDebounce(pesquisa);
  const [ordenacao, setOrdenacao] = useState(configuracaoInicial.ordenacao);
  const [direcao, setDirecao] = useState(configuracaoInicial.direcao);

  const [favoritos, setFavoritos] = useState(() =>
    lerStorage("favoritos-deputados", [])
  );

  const [mostrarFavoritos, setMostrarFavoritos] = useState(() =>
    lerStorage("mostrar-favoritos-deputados", false)
  );

  useEffect(() => {
    guardarStorage("filtros-deputados", { pesquisa, ordenacao, direcao });
  }, [pesquisa, ordenacao, direcao]);

  useEffect(() => {
    guardarStorage("favoritos-deputados", favoritos);
  }, [favoritos]);

  useEffect(() => {
    guardarStorage("mostrar-favoritos-deputados", mostrarFavoritos);
  }, [mostrarFavoritos]);

  useEffect(() => {
    const controlador = new AbortController();
    const timeout = setTimeout(() => {
      controlador.abort();
    }, 8000);

    async function carregarDeputados() {
      try {
        const lista = await obterDeputados({ signal: controlador.signal });
        setDeputados(lista);
        setEstado(`${lista.length} deputados recebidos.`);
      } catch (erro) {
        // NEM APAGUEM ESTE
        if (controlador.signal.aborted) return;

        setEstado(`Erro ao carregar deputados: ${erro.message}`);
      }
      finally {
        clearTimeout(timeout);
      }
    }

    carregarDeputados();

    return () => {
      clearTimeout(timeout);
      controlador.abort();
    };
  }, []);

  const deputadosFiltrados = deputados.filter((deputado) => {
    const correspondePesquisa =
      `${deputado.nome || ""} ${deputado.pais || ""} ${deputado.grupo || ""}`
        .toLowerCase()
        .includes(pesquisaAplicada.toLowerCase());

    const correspondeFavoritos =
      !mostrarFavoritos || favoritos.includes(deputado.id);

    return correspondePesquisa && correspondeFavoritos;
  });

  const deputadosOrdenados = [...deputadosFiltrados].sort((a, b) => {
    let resultado;

    if (ordenacao === "pais") {
      resultado = compararTexto(a.pais || "", b.pais || "");
    } else if (ordenacao === "grupo") {
      resultado = compararTexto(a.grupo || "", b.grupo || "");
    } else {
      resultado = compararTexto(a.nome || "", b.nome || "");
    }

    return direcao === "asc" ? resultado : -resultado;
  });


  const totalPaginas = Math.ceil(
    deputadosOrdenados.length / deputadosPorPagina
  );

  const deputadosPaginados = deputadosOrdenados.slice(
    (pagina - 1) * deputadosPorPagina,
    pagina * deputadosPorPagina
  );

  useEffect(() => {
    setPagina(1);
  }, [pesquisaAplicada, mostrarFavoritos, ordenacao, direcao]);

  return (
    <main>
      <Link to="/">Voltar ao início</Link>

      <h1>Deputados Atuais</h1>

      <label htmlFor="pesquisa-deputados">Pesquisar deputados</label>
      <input
        id="pesquisa-deputados"
        className="barra-pesquisa"
        type="text"
        placeholder={'Ex: "Dominik Tarczyński"'}
        value={pesquisa}
        onChange={(e) => setPesquisa(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") pesquisarJa();
        }}
      />

      <div className="controles-ordenacao">
        <label htmlFor="ordenar-deputados">
          Ordenar por
          <select id="ordenar-deputados" value={ordenacao} onChange={(e) => setOrdenacao(e.target.value)}>
            <option value="nome">Nome</option>
            <option value="pais">País</option>
            <option value="grupo">Grupo político</option>
          </select>
        </label>
        <label htmlFor="ordem-deputados">
          Ordem
          <select id="ordem-deputados" value={direcao} onChange={(e) => setDirecao(e.target.value)}>
            <option value="asc">Crescente</option>
            <option value="desc">Decrescente</option>
          </select>
        </label>
        <button
          type="button"
          className={mostrarFavoritos ? "botao-favoritos ativo" : "botao-favoritos"}
          aria-pressed={mostrarFavoritos}
          onClick={() => setMostrarFavoritos((valor) => !valor)}
        >
          {mostrarFavoritos ? "Mostrar todos" : "Mostrar favoritos"}
        </button>
      </div>

      <p role="status" aria-live="polite">{estado}</p>
      <p role="status" aria-live="polite">{deputadosFiltrados.length} deputados apresentados.</p>

      {deputadosFiltrados.length === 0 &&
        estado !== "A carregar deputados..." &&
        !estado.startsWith("Erro") && (
          <MensagemVazia tipo="deputados" />
        )}
      <section className="grelha-deputados">
        {deputadosPaginados.map((deputado) => (
          <article className="cartao-deputado" key={deputado.id}>
            <button
              type="button"
              className={favoritos.includes(deputado.id) ? "botao-favorito ativo" : "botao-favorito"}
              aria-label={favoritos.includes(deputado.id) ? "Remover dos favoritos" : "Adicionar aos favoritos"}
              aria-pressed={favoritos.includes(deputado.id)}
              onClick={() => setFavoritos((atuais) =>
                atuais.includes(deputado.id)
                  ? atuais.filter((id) => id !== deputado.id)
                  : [...atuais, deputado.id]
              )}
            >
              ★
            </button>
            <img
              className="foto-deputado"
              src={deputado.foto || `https://www.europarl.europa.eu/mepphoto/${deputado.id}.jpg`}
              alt={`Fotografia de ${deputado.nome || "deputado"}`}
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
            <h2>{deputado.nome}</h2>
            <p>
              País: {deputado.pais || "Não disponível"}
            </p>
            <p>
              Grupo político: {deputado.grupo || "Sem grupo"}
            </p>
          </article>
        ))}
      </section>
      {deputadosFiltrados.length > 0 && (
        <div className="paginacao">
          <button
            onClick={() => setPagina(pagina - 1)}
            disabled={pagina === 1}
          >
            Anterior
          </button>

          <span>
            Página {pagina} de {totalPaginas || 1}
          </span>

          <button
            onClick={() => setPagina(pagina + 1)}
            disabled={pagina >= totalPaginas}
          >
            Seguinte
          </button>
        </div>
      )}
      <footer>
        <p>Feito por Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo</p>
      </footer>
    </main>
  );
}

function Partidos() {
  const [partidos, setPartidos] = useState([]);
  const [estado, setEstado] = useState("A carregar partidos...");
  const [pagina, setPagina] = useState(1);
  const partidosPorPagina = 24;

  const configuracaoInicial = lerConfiguracao("filtros-partidos", {
    pesquisa: "",
    ordenacao: "nome",
    direcao: "asc",
  });

  const [pesquisa, setPesquisa] = useState(configuracaoInicial.pesquisa);
  const [pesquisaAplicada, pesquisarJa] = useDebounce(pesquisa);
  const [ordenacao, setOrdenacao] = useState(configuracaoInicial.ordenacao);
  const [direcao, setDirecao] = useState(configuracaoInicial.direcao);

  const [favoritos, setFavoritos] = useState(() =>
    lerStorage("favoritos-partidos", [])
  );

  const [mostrarFavoritos, setMostrarFavoritos] = useState(() =>
    lerStorage("mostrar-favoritos-partidos", false)
  );

  useEffect(() => {
    guardarStorage("filtros-partidos", { pesquisa, ordenacao, direcao });
  }, [pesquisa, ordenacao, direcao]);

  useEffect(() => {
    guardarStorage("favoritos-partidos", favoritos);
  }, [favoritos]);

  useEffect(() => {
    guardarStorage("mostrar-favoritos-partidos", mostrarFavoritos);
  }, [mostrarFavoritos]);

  useEffect(() => {
    const controlador = new AbortController();
    const timeout = setTimeout(() => {
      controlador.abort();
    }, 8000);

    async function carregarPartidos() {
      try {
        const lista = await obterDeputados({ signal: controlador.signal });
        const contagem = {};

        lista.forEach(({ partido, partidoNome, pais }) => {
          const nome = partidoNome || partido;
          if (!nome) return;

          const chave = `${pais}|${nome}`;

          contagem[chave] ||= {
            chave,
            nome,
            sigla: partido,
            pais,
            quantidade: 0,
          };

          contagem[chave].quantidade += 1;
        });

        setPartidos(Object.values(contagem));
        setEstado("Partidos encontrados.");
      } catch (erro) {
        // NEM APAGUEM ESTE
        if (controlador.signal.aborted) return;

        setEstado(`Erro: ${erro.message}`);
      }
      finally {
        clearTimeout(timeout);
      }
    }

    carregarPartidos();

    return () => {
      clearTimeout(timeout);
      controlador.abort();
    };
  }, []);

  const partidosFiltrados = partidos.filter((partido) => {
    const correspondePesquisa =
      `${partido.nome || ""} ${partido.sigla || ""} ${partido.pais || ""}`
        .toLowerCase()
        .includes(pesquisaAplicada.toLowerCase());

    const correspondeFavoritos =
      !mostrarFavoritos || favoritos.includes(partido.chave);

    return correspondePesquisa && correspondeFavoritos;
  });

  const partidosOrdenados = [...partidosFiltrados].sort((a, b) => {
    let resultado;

    if (ordenacao === "sigla") {
      resultado = compararTexto(a.sigla || "", b.sigla || "");
    } else if (ordenacao === "pais") {
      resultado = compararTexto(a.pais || "", b.pais || "");
    } else if (ordenacao === "quantidade") {
      resultado = a.quantidade - b.quantidade;
    } else {
      resultado = compararTexto(a.nome || "", b.nome || "");
    }

    return direcao === "asc" ? resultado : -resultado;
  });

  const totalPaginas = Math.ceil(
    partidosOrdenados.length / partidosPorPagina
  );

  const partidosPaginados = partidosOrdenados.slice(
    (pagina - 1) * partidosPorPagina,
    pagina * partidosPorPagina
  );

  useEffect(() => {
    setPagina(1);
  }, [pesquisaAplicada, mostrarFavoritos, ordenacao, direcao]);

  return (
    <main>
      <Link to="/">Voltar ao início</Link>
      <h1>Partidos</h1>

      <label htmlFor="pesquisa-partidos">Pesquisar partidos</label>
      <input
        id="pesquisa-partidos"
        className="barra-pesquisa"
        type="text"
        placeholder={'Ex: "Partido Socialista"'}
        value={pesquisa}
        onChange={(e) => setPesquisa(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") pesquisarJa();
        }}
      />

      <div className="controles-ordenacao">
        <label htmlFor="ordenar-partidos">
          Ordenar por
          <select id="ordenar-partidos" value={ordenacao} onChange={(e) => setOrdenacao(e.target.value)}>
            <option value="nome">Nome do partido</option>
            <option value="sigla">Sigla</option>
            <option value="pais">País</option>
            <option value="quantidade">Número de deputados</option>
          </select>
        </label>
        <label htmlFor="ordem-partidos">
          Ordem
          <select id="ordem-partidos" value={direcao} onChange={(e) => setDirecao(e.target.value)}>
            <option value="asc">Crescente</option>
            <option value="desc">Decrescente</option>
          </select>
        </label>
        <button
          type="button"
          className={mostrarFavoritos ? "botao-favoritos ativo" : "botao-favoritos"}
          aria-pressed={mostrarFavoritos}
          onClick={() => setMostrarFavoritos((valor) => !valor)}
        >
          {mostrarFavoritos ? "Mostrar todos" : "Mostrar favoritos"}
        </button>
      </div>

      <p role="status" aria-live="polite">{estado}</p>
      <p role="status" aria-live="polite">{partidosFiltrados.length} partidos apresentados.</p>
      {partidosFiltrados.length === 0 &&
        estado !== "A carregar partidos..." &&
        !estado.startsWith("Erro") && (
          <MensagemVazia tipo="partidos" />
        )}
      <section className="grelha-grupos">
        {partidosPaginados.map((p) => (
          <article className="cartao-grupo" key={p.chave}>
            <button
              type="button"
              className={favoritos.includes(p.chave) ? "botao-favorito ativo" : "botao-favorito"}
              aria-label={favoritos.includes(p.chave) ? "Remover dos favoritos" : "Adicionar aos favoritos"}
              aria-pressed={favoritos.includes(p.chave)}
              onClick={() => setFavoritos((atuais) =>
                atuais.includes(p.chave)
                  ? atuais.filter((chave) => chave !== p.chave)
                  : [...atuais, p.chave]
              )}
            >
              ★
            </button>
            <h2>{p.sigla || p.nome}</h2>
            <p>{p.nome}</p>
            <p>{p.pais}</p>
            <p>{p.quantidade} deputados</p>
          </article>
        ))}
      </section>
      {partidosFiltrados.length > 0 && (
        <div className="paginacao">
          <button
            onClick={() => setPagina((atual) => atual - 1)}
            disabled={pagina === 1}
          >
            Anterior
          </button>

          <span>
            Página {pagina} de {totalPaginas || 1}
          </span>

          <button
            onClick={() => setPagina((atual) => atual + 1)}
            disabled={pagina >= totalPaginas}
          >
            Seguinte
          </button>
        </div>
      )}
      <footer>
        <p>Feito por Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo</p>
      </footer>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/grupos-politicos" element={<GruposPoliticos />} />
        <Route path="/deputados" element={<Deputados />} />
        <Route path="/partidos" element={<Partidos />} />
      </Routes>
    </BrowserRouter>
  );
}