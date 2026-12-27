import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useEffect, useState } from "react";

const compararTexto = new Intl.Collator("pt-PT", {
  sensitivity: "base",
  numeric: true,
}).compare;

function Inicio() {
  return (
    <main>
      <h1>Parlamento Europeu Normal</h1>

      <Link to="/grupos-politicos">
        <button>Grupos Políticos</button>
      </Link>

      <Link to="/deputados">
        <button>Deputados Atuais</button>
      </Link>
    </main>
  );
}

function GruposPoliticos() {
  const [grupos, setGrupos] = useState([]);
  const [estado, setEstado] = useState("A carregar grupos políticos...");
  const [ordenacao, setOrdenacao] = useState("quantidade");
  const [direcao, setDirecao] = useState("desc");

  useEffect(() => {
    async function carregarGrupos() {
      try {
        const resposta = await fetch(
          "/api/meps/show-current?format=application%2Fld%2Bjson&limit=1000",
          { headers: { Accept: "application/ld+json" } }
        );

        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

        const dados = await resposta.json();
        const contagem = {};

        dados.data.forEach((deputado) => {
          const grupo = deputado["api:political-group"];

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
        setEstado(`Erro: ${erro.message}`);
      }
    }

    carregarGrupos();
  }, []);

  const gruposOrdenados = [...grupos].sort((a, b) => {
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
      <p>{estado}</p>
      <div className="controles-ordenacao">
        <label>
          Ordenar por
          <select value={ordenacao} onChange={(e) => setOrdenacao(e.target.value)}>
            <option value="quantidade">Número de deputados</option>
            <option value="sigla">Nome do grupo</option>
          </select>
        </label>
        <label>
          Ordem
          <select value={direcao} onChange={(e) => setDirecao(e.target.value)}>
            <option value="asc">Crescente</option>
            <option value="desc">Decrescente</option>
          </select>
        </label>
      </div>
      <section className="grelha-grupos">
        {gruposOrdenados.map((grupo) => (
          <article className="cartao-grupo" key={grupo.sigla}>
            <h2>{grupo.sigla}</h2>
            <p>{grupo.quantidade} deputados</p>
          </article>
        ))}
      </section>
    </main>
  );
}

function Deputados() {
  const [deputados, setDeputados] = useState([]);
  const [estado, setEstado] = useState("A carregar deputados...");
  const [pesquisa, setPesquisa] = useState("");
  const [ordenacao, setOrdenacao] = useState("nome");
  const [direcao, setDirecao] = useState("asc");

  useEffect(() => {
    async function carregarDeputados() {
      try {
        const resposta = await fetch(
          "/api/meps/show-current?format=application%2Fld%2Bjson&limit=1000",
          { headers: { Accept: "application/ld+json" } }
        );

        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

        const dados = await resposta.json();

        setDeputados(dados.data || []);
        setEstado(`${dados.data.length} deputados recebidos.`);
      } catch (erro) {
        setEstado(`Erro ao carregar deputados: ${erro.message}`);
      }
    }

    carregarDeputados();
  }, []);

  const deputadosFiltrados = deputados.filter((deputado) =>
    `${deputado.label || ""} ${deputado["api:country-of-representation"] || ""} ${deputado["api:political-group"] || ""}`
      .toLowerCase()
      .includes(pesquisa.toLowerCase())
  );

  const deputadosOrdenados = [...deputadosFiltrados].sort((a, b) => {
    let resultado;

    if (ordenacao === "pais") {
      resultado = compararTexto(
        a["api:country-of-representation"] || "",
        b["api:country-of-representation"] || ""
      );
    } else if (ordenacao === "grupo") {
      resultado = compararTexto(
        a["api:political-group"] || "",
        b["api:political-group"] || ""
      );
    } else {
      resultado = compararTexto(a.label || "", b.label || "");
    }

    return direcao === "asc" ? resultado : -resultado;
  });

  return (
    <main>
      <Link to="/">Voltar ao início</Link>

      <h1>Deputados Atuais</h1>

      <input
        className="barra-pesquisa"
        type="text"
        placeholder={'Pesquisar deputados normais, ex: "Dominik Tarczyński"'}
        value={pesquisa}
        onChange={(e) => setPesquisa(e.target.value)}
      />

      <div className="controles-ordenacao">
        <label>
          Ordenar por
          <select value={ordenacao} onChange={(e) => setOrdenacao(e.target.value)}>
            <option value="nome">Nome</option>
            <option value="pais">País</option>
            <option value="grupo">Grupo político</option>
          </select>
        </label>
        <label>
          Ordem
          <select value={direcao} onChange={(e) => setDirecao(e.target.value)}>
            <option value="asc">Crescente</option>
            <option value="desc">Decrescente</option>
          </select>
        </label>
      </div>

      <p>{estado}</p>
      <p>{deputadosFiltrados.length} deputados apresentados.</p>

      <section className="grelha-deputados">
        {deputadosOrdenados.map((deputado) => (
          <article className="cartao-deputado" key={deputado.id}>
            <img
              className="foto-deputado"
              src={`https://www.europarl.europa.eu/mepphoto/${deputado.identifier}.jpg`}
              alt={`Fotografia de ${deputado.label || "deputado"}`}
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
            <h2>{deputado.label}</h2>
            <p>
              País: {deputado["api:country-of-representation"] || "Não disponível"}
            </p>
            <p>
              Grupo político: {deputado["api:political-group"] || "Sem grupo"}
            </p>
          </article>
        ))}
      </section>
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
      </Routes>
    </BrowserRouter>
  );
}