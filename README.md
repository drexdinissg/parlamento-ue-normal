# Parlamento Europeu Normal

Aplicação web de página única (SPA), desenvolvida em **React** e **Vite**, para explorar os deputados, grupos políticos e partidos nacionais do **Parlamento Europeu**. Os dados são obtidos através da API de [check-some-votes.eu](https://check-some-votes.eu).

## API

API escolhida: [check-some-votes.eu](https://check-some-votes.eu).

Documentação: [Swagger UI da API](https://check-some-votes.eu/docs?lang=en).

A resposta do endpoint usado pode ser vista em [`/api/v1/members`](https://check-some-votes.eu/api/v1/members), sem chave de API.

Exemplo de um registo da resposta:

```json
{
  "members": [
    {
      "id": 28307,
      "name": "Francisco Assis",
      "country_code": "PT",
      "group_code": "SD",
      "group_logo": "sd",
      "has_photo": true,
      "party": "PS",
      "party_name": "Partido Socialista"
    }
  ]
}
```

Os campos `group_logo` e `has_photo` não são utilizados pela aplicação.

| Método | Endpoint | Utilização |
| --- | --- | --- |
| `GET` | `https://check-some-votes.eu/api/v1/members` | Lista de deputados, usada nas três páginas (os grupos e os partidos são contados a partir dela) |

Na aplicação, o pedido é feito a `/api/csv/members`, através do proxy.

### Campos extraídos do JSON

| Campo no JSON | Nome na aplicação | Descrição |
| --- | --- | --- |
| `id` | `id` | Identificador do deputado, também usado para obter a fotografia |
| `name` | `nome` | Nome |
| `country_code` | `pais` | Código do país, convertido para o nome em português |
| `group_code` | `grupo` | Sigla do grupo político |
| `party` | `partido` | Sigla do partido nacional |
| `party_name` | `partidoNome` | Nome do partido nacional |

As fotografias são carregadas de `https://www.europarl.europa.eu/mepphoto/{id}.jpg`.

## Páginas

| Rota | Página | Informação apresentada |
| --- | --- | --- |
| `/` | Início | Acesso às três áreas da aplicação |
| `/deputados` | Deputados atuais | Fotografia, nome, país e grupo político |
| `/grupos-politicos` | Grupos políticos | Sigla e número de deputados |
| `/partidos` | Partidos nacionais | Sigla, nome, país e número de deputados |

## Funcionalidades principais

- **Pesquisa:**
  - **Deputados:** por nome, país ou grupo político.
  - **Grupos políticos:** por sigla.
  - **Partidos:** por nome, sigla ou país.
  - A pesquisa ignora maiúsculas e minúsculas, mas distingue os acentos. Tem um *debounce* de **400 ms**, e a tecla `Enter` aplica-a de imediato.
- **Ordenação** crescente ou decrescente:
  - **Deputados:** nome, país ou grupo político.
  - **Grupos políticos:** número de deputados ou sigla.
  - **Partidos:** nome, sigla, país ou número de deputados.
- **Favoritos:** é possível marcar deputados, grupos e partidos com ★ e mostrar apenas os favoritos.
- **Persistência:** a pesquisa, a ordenação, os favoritos e o filtro de favoritos são guardados no `localStorage` do navegador.
- **Paginação no cliente:** **20** deputados ou **24** partidos por página.
- **Acessibilidade:** campos com `label` associada, mensagens de estado com `aria-live` e botões de alternância com `aria-pressed`.
- **Pedidos:** cancelamento através de `AbortController` ao sair da página ou ao fim de **8 segundos**.

Os nomes dos países são apresentados em português, convertidos a partir do código do país com `Intl.DisplayNames`.

## Persistência

Não há base de dados: tudo é guardado no `localStorage` do navegador.

| Chave | Conteúdo |
| --- | --- |
| `filtros-deputados`, `filtros-grupos`, `filtros-partidos` | Pesquisa, ordenação e direção |
| `favoritos-deputados`, `favoritos-grupos`, `favoritos-partidos` | Favoritos |
| `mostrar-favoritos-deputados`, `mostrar-favoritos-grupos`, `mostrar-favoritos-partidos` | Estado do filtro de favoritos |

### Como testar

1. Abrir `/deputados`, escrever uma pesquisa, mudar a ordenação e marcar um deputado com ★.
2. Ativar **Mostrar favoritos** e recarregar a página (`F5`): as escolhas devem manter-se.
3. Nas ferramentas de programador (`F12`), abrir **Application** (no Firefox, **Armazenamento**) → **Local Storage** para ver as chaves.
4. Apagar as chaves e recarregar: a página volta ao estado inicial.

## Backend

O projeto não tem backend próprio, pelo que não há servidor a iniciar nem rotas de API. As rotas indicadas em [Páginas](#páginas) são do React Router.

## Stack tecnológica

| Camada | Tecnologia | Versão / Detalhes |
| --- | --- | --- |
| **Frontend** | React / React DOM | `^18.3.1` |
| **Navegação** | React Router (`react-router-dom`) | `^7.18.8` |
| **Estilos** | CSS nativo | `src/App.css`, sem frameworks externas |
| **Build e servidor de desenvolvimento** | Vite (`rolldown-vite`) | `7.1.14`, com `@vitejs/plugin-react` |
| **Qualidade de código** | ESLint | `^9.36.0` (Flat Config) |
| **API externa** | check-some-votes.eu | `/api/v1/members`, sem chave de API |

## Pré-requisitos

- [Node.js](https://nodejs.org/) **20.19+** ou **22.12+**, com npm.
- Ligação à Internet.

## Como correr em desenvolvimento

```bash
git clone https://github.com/drexdinissg/parlamento-ue-normal.git
cd parlamento-ue-normal
npm install
npm run dev
```

Em desenvolvimento, os pedidos à API passam pelo [proxy do Vite](#proxy-cors).

Abrir no navegador o endereço indicado no terminal (por omissão, `http://localhost:5173`).

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento, com HMR e proxy |
| `npm run build` | Gera a versão de produção na pasta `dist/` |
| `npm run preview` | Pré-visualiza localmente a versão de produção |
| `npm run lint` | Analisa o código com o ESLint |

## Estrutura do projeto

```text
parlamento-ue-normal/
├── index.html          # Documento HTML base
├── vite.config.js      # Configuração do Vite e do proxy /api/csv
├── eslint.config.js    # Configuração do ESLint
├── package.json        # Dependências e scripts
├── App.jsx             # Script antigo, não utilizado pela aplicação
├── public/
└── src/
    ├── main.jsx        # Ponto de entrada do React
    ├── App.jsx         # Rotas e páginas
    ├── api.js          # Obtenção e normalização dos dados
    ├── debounce.js     # Hook useDebounce
    ├── App.css         # Estilos da aplicação
    ├── index.css       # Estilos do template, não utilizados
    └── assets/
```

## Notas técnicas

### Proxy (CORS)

Os pedidos a `/api/csv/*` são reencaminhados pelo Vite para `https://check-some-votes.eu/api/v1/*`. Por exemplo, `/api/csv/members` corresponde a `https://check-some-votes.eu/api/v1/members`.

### Publicação em produção

O proxy do Vite só existe nos servidores de desenvolvimento e de pré-visualização. No alojamento final, é necessário configurar:

1. Um *rewrite*/proxy de `/api/csv/*` para `https://check-some-votes.eu/api/v1/*`.
2. Um *fallback* das restantes rotas para `index.html`, para que endereços como `/deputados` funcionem ao recarregar a página.

### Variáveis de ambiente

A aplicação não precisa de nenhuma. O ficheiro `.env` define `VITE_EU_API_URL`, mas o código atual não a utiliza.

## Limitações conhecidas

- Se o pedido exceder os 8 segundos, é cancelado sem mensagem de erro e a página continua a indicar que está a carregar.
- Cada página volta a pedir a lista de deputados, pois não existe *cache*.

## Autores

Dinis Gonçalves, Rafael Teixeira e Rodrigo (normal) Araújo.

## Ligações úteis

- [Documentação do React](https://react.dev/)
- [Documentação do React Router](https://reactrouter.com/)
- [Documentação do Vite](https://vite.dev/)
