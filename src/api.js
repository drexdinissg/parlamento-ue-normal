const nomesPaises = new Intl.DisplayNames(["pt-PT"], { type: "region" });

function normalizar(m) {
  return {
    id: m.id,
    nome: m.name || "",
    pais: m.country_code ? nomesPaises.of(m.country_code) : "",
    grupo: m.group_code || "",
    foto: "",
    partido: m.party || "",
    partidoNome: m.party_name || "",
  };
}

export async function obterDeputados({ signal } = {}) {
  const resposta = await fetch("/api/csv/members", { signal });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

  const dados = await resposta.json();
  const lista = Array.isArray(dados)
    ? dados
    : dados.results || dados.members || dados.data || dados.items;
  if (!Array.isArray(lista)) {
    console.log("Resposta da API:", dados);
    throw new Error("Formato de resposta inesperado (ver consola)");
  }

  return lista.map(normalizar);
}
