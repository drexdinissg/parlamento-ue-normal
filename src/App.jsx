import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useEffect, useState } from "react";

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
            .sort((a, b) => b.quantidade - a.quantidade)
        );

        setEstado("Grupos políticos encontrados.");
      } catch (erro) {
        setEstado(`Erro: ${erro.message}`);
      }
    }

    carregarGrupos();
  }, []);

  return (
    <main>
      <Link to="/">Voltar ao início</Link>
      <h1>Grupos Políticos</h1>
      <p>{estado}</p>
      {grupos.map((grupo) => (
        <article key={grupo.sigla}>

          <h2>{grupo.sigla}</h2>
          <p>{grupo.quantidade} deputados</p>
        </article>
      ))}
    </main>
  );
}

function Deputados() {
  const [deputados, setDeputados] = useState([]);
  const [estado, setEstado] = useState("A carregar deputados...");
  const [pesquisa, setPesquisa] = useState("");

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

      <p>{estado}</p>
      <p>{deputadosFiltrados.length} deputados apresentados.</p>

      <section>
        {deputadosFiltrados.map((deputado) => (
          <article key={deputado.id}>
            <img
              src={`https://www.europarl.europa.eu/mepphoto/${deputado.identifier}.jpg`}
              alt={`Fotografia de ${deputado.label || "deputado"}`}
              onError={(e) => {
                e.target.style.display = "none";
              }}
              style={{ width: "120px", height: "auto", objectFit: "cover" }}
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