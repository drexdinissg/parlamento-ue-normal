import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useEffect, useState } from "react";

function Inicio() {
  return (
    <main>
      <h1>Parlamento Europeu Normal</h1>

      <Link to="/grupos-politicos">
        <button>Grupos Políticos</button>
      </Link>
      <Link to="/partidos-politicos">
        <button>Partidos Políticos</button>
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
          {
            headers: {
              Accept: "application/ld+json",
            },
          }
        );

        if (!resposta.ok) {
          throw new Error(`HTTP ${resposta.status}`);
        }

        const dados = await resposta.json();
        const contagem = {};

        dados.data.forEach((deputado) => {
          const grupo = deputado["api:political-group"];

          if (grupo) {
            contagem[grupo] = (contagem[grupo] || 0) + 1;
          }
        });

        const lista = Object.entries(contagem)
          .map(([sigla, quantidade]) => ({
            sigla,
            quantidade,
          }))
          .sort((a, b) => b.quantidade - a.quantidade);

        setGrupos(lista);
        setEstado(`${lista.length} grupos políticos encontrados.`);
      } catch (erro) {
        setEstado(`Erro ao carregar grupos: ${erro.message}`);
      }
    }

    carregarGrupos();
  }, []);

  return (
    <main>
      <Link to="/">Voltar ao início</Link>

      <h1>Grupos Políticos</h1>
      <p>{estado}</p>

      <section>
        {grupos.map((grupo) => (
          <article key={grupo.sigla}>
            <h2>{grupo.sigla}</h2>
            <p>{grupo.quantidade} deputados</p>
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
      </Routes>
    </BrowserRouter>
  );
}