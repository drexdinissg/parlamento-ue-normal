import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { obterDeputados } from "./api.js";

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

      <Link to="/partidos">
        <button>Partidos Nacionais</button>
      </Link>
       <footer>
        <p>Feito por Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo</p>
      </footer>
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
        const lista = await obterDeputados();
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
      <footer>
        <p>Feito por Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo</p>
      </footer>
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
        const lista = await obterDeputados();

        setDeputados(lista);
        setEstado(`${lista.length} deputados recebidos.`);
      } catch (erro) {
        setEstado(`Erro ao carregar deputados: ${erro.message}`);
      }
    }

    carregarDeputados();
  }, []);

  const deputadosFiltrados = deputados.filter((deputado) =>
    `${deputado.nome || ""} ${deputado.pais || ""} ${deputado.grupo || ""}`
      .toLowerCase()
      .includes(pesquisa.toLowerCase())
  );

  const deputadosOrdenados = [...deputadosFiltrados].sort((a, b) => {
    let resultado;

    if (ordenacao === "pais") {
      resultado = compararTexto(
        a.pais || "",
        b.pais || ""
      );
    } else if (ordenacao === "grupo") {
      resultado = compararTexto(
        a.grupo || "",
        b.grupo || ""
      );
    } else {
      resultado = compararTexto(a.nome || "", b.nome || "");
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
      <footer>
        <p>Feito por Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo</p>
      </footer>
    </main>
  );
}

function Partidos() {
  const [partidos, setPartidos] = useState([]);
  const [estado, setEstado] = useState("A carregar partidos...");

  useEffect(() => {
    async function carregarPartidos() {
      try {
        const lista = await obterDeputados();
        const contagem = {};

        lista.forEach(({ partido, partidoNome, pais }) => {
          const nome = partidoNome || partido;
          if (!nome) return;

          const chave = `${pais}|${nome}`;
          contagem[chave] ||= { chave, nome, sigla: partido, pais, quantidade: 0 };
          contagem[chave].quantidade += 1;
        });

        setPartidos(
          Object.values(contagem).sort(
            (a, b) => b.quantidade - a.quantidade || compararTexto(a.nome, b.nome)
          )
        );
        setEstado("Partidos encontrados.");
      } catch (erro) {
        setEstado(`Erro: ${erro.message}`);
      }
    }

    carregarPartidos();
  }, []);

  return (
    <main>
      <Link to="/">Voltar ao início</Link>
      <h1>Partidos</h1>
      <p>{estado}</p>
      <section className="grelha-grupos">
        {partidos.map((p) => (
          <article className="cartao-grupo" key={p.chave}>
            <h2>{p.sigla || p.nome}</h2>
            <p>{p.nome}</p>
            <p>{p.pais}</p>
            <p>{p.quantidade} deputados</p>
          </article>
        ))}
      </section>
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