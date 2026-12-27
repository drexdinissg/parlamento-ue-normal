async function carregarUE() {
    try {
        const resposta = await fetch('https://data.europarl.europa.eu/api/v2/meps');

        if (!resposta.ok) throw new Error('Erro ao carregar MEPs');

        const dados = await resposta.json();
        const contentor = document.getElementById('meps-container');

        let html = '';

        for (let i = 0; i < dados.data.length; i++) {
            const mep = dados.data[i];
            const imagem = mep.identifier

            html += `
                <div class="cartao">
                <img src="${imagem}" 
                         alt="Fotografia do deputado"
                         onerror="this.style.display='none'">
                    <h3>${mep.givenName ?? ''} ${mep.familyName ?? ''}</h3>
                    <p>ID: ${mep.identifier ?? '—'}</p>
                </div>
            `;
        }

        contentor.innerHTML = html;

    } catch (erro) {
        console.log('Ocorreu um erro!', erro);
    }
}

carregarUE();