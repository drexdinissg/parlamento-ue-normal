async function carregarUE() {
    try {
        const resposta = await fetch(
            'https://check-some-votes.eu/api/v1/members'
        );

        if (!resposta.ok) {
            throw new Error(`Erro HTTP: ${resposta.status}`);
        }

        const dados = await resposta.json();

        console.log("Resposta da API:", dados);

        const deputados = Array.isArray(dados)
            ? dados
            : dados.members || dados.data || [];

        const contentor = document.getElementById('meps-container');

        let html = '';

        for (const mep of deputados) {

            const nome = mep.name || mep.label || mep.full_name || 'Nome desconhecido';

            const imagem = mep.photo || mep.image || mep.photo_url || '';

            const id = mep.id || mep.member_id || '—';

            const pais = mep.country || mep.country_name || 'Não disponível';

            const grupo = mep.group || mep.group_name || 'Não disponível';

            html += `
                <div class="cartao">

                    ${imagem ? `
                        <img src="${imagem}"
                             alt="Fotografia de ${nome}"
                             onerror="this.style.display='none'">
                    ` : ''}

                    <h3>${nome}</h3>

                    <p>ID: ${id}</p>

                    <p>País: ${pais}</p>

                    <p>Grupo político: ${grupo}</p>

                </div>
            `;
        }

        contentor.innerHTML = html;

        console.log(`${deputados.length} deputados carregados.`);

    } catch (erro) {
        console.error('Ocorreu um erro!', erro);

        document.getElementById('meps-container').innerHTML =
            `<p>Erro ao carregar deputados: ${erro.message}</p>`;
    }
}

carregarUE();