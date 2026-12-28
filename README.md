# Países — Pesquisa (REST Countries)

Aplicação web de página única (SPA) desenvolvida em **React** e **Vite** para pesquisar e explorar informação sobre países de todo o mundo, consumindo a **[REST Countries API v5](https://restcountries.com/docs/countries)**.

Por cada país encontrado, a aplicação apresenta:

- **Bandeira** (com *fallback* automático para [FlagCDN](https://flagcdn.com/) caso a API não devolva URL de imagem)
- **Nome comum** (com pesquisa também pelo nome oficial)
- **Região geográfica**
- **Capital**
- **População** (formatada segundo as regras de `pt-PT`)

> Por omissão, ao abrir a aplicação é executada uma pesquisa inicial por `"portugal"`.

## Funcionalidades Principais

- **Pesquisa por 3 modos:**
  - **Por Nome:** procura correspondências no nome comum (`names.common`) e no nome oficial (`names.official`).
  - **Por Capital:** procura nas capitais associadas ao país (`capitals`).
  - **Por Região:** filtra pela região geográfica (`region`, ex.: `Europe`, `Africa`, `Americas`, `Asia`, `Oceania`).
- **Otimização de pedidos e experiência de utilização:**
  - *Debounce* de **400 ms** durante a escrita, com cancelamento imediato ao premir `Enter` ou ao alterar o modo de pesquisa.
  - Cancelamento de pedidos pendentes através de `AbortController`, evitando *race conditions* quando o utilizador escreve ou muda de modo rapidamente.
  - *Timeout* de rede de **8 segundos** (`fetchWithTimeout`).
  - Paginação automática dos blocos devolvidos pela API v5 (`limit=100` / `offset`) para abranger os cerca de 250 países disponíveis.
  - **Cache em memória** (`extraPagesCache`) das páginas complementares (`offset >= 100`) para reduzir o consumo da quota da API Key a cada tecla premida.
  - Normalização defensiva dos registos (compatível com payloads da **v5** e da **v3.1**), remoção de duplicados pelo código do país e filtragem rigorosa no cliente conforme o modo selecionado.
- **Ordenação e paginação no cliente:**
  - Ordenação por **Nome** ou **População**, em sentido ascendente (`Asc`) ou descendente (`Desc`).
  - Seleção de registos por página (**5**, **10** ou **20**).
  - Navegação **Anterior** / **Seguinte** com indicação da página atual, total de páginas e contador total de resultados.
- **Estados de interface e acessibilidade:**
  - Gestão explícita dos estados `idle`, `loading`, `success`, `empty` e `error` (com botão **"Tentar de novo"**).
  - Utilização de atributos `aria-live` (`polite` e `assertive`) para notificar leitores de ecrã sobre o estado da pesquisa.

## Stack Tecnológica

| Camada | Tecnologia | Versão / Detalhes |
| --- | --- | --- |
| **Frontend** | React / React DOM | `^18.3.1` (ES Modules, JSX, Hooks) |
| **Estilos** | CSS nativo e estilos inline | Sem frameworks CSS externas |
| **Build & Dev Server** | Vite (`rolldown-vite`) | `7.1.14` com `@vitejs/plugin-react` (`^5.0.4`) e HMR |
| **Qualidade de código** | ESLint | `^9.36.0` (Flat Config) + `eslint-plugin-react-hooks` + `eslint-plugin-react-refresh` |
| **API externa** | REST Countries API v5 | Autenticação via Bearer Token |
| **Fallback de bandeiras** | FlagCDN | `https://flagcdn.com/w160/{cca2}.png` |

## Pré-requisitos

- **[Node.js](https://nodejs.org/)** (recomendado v18+ ou v20+ LTS) e **npm**.
- Uma **API Key** válida da [REST Countries](https://restcountries.com/).

## Instalação e Configuração

1. Aceder à pasta da aplicação (onde se encontra o `package.json`):

   ```bash
   cd pesquisa-paises
   ```

2. Instalar as dependências:

   ```bash
   npm install
   ```

3. Configurar a variável de ambiente da API Key. Criar (ou editar) o ficheiro `.env` ou `.env.local` na raiz de `pesquisa-paises/` com:

   ```env
VITE_EU_API_URL=https://data.europarl.europa.eu/api/v2
   ```

   > **Nota:** o ficheiro `.env.local` já é ignorado pelo `.gitignore` (`*.local`). Se utilizares `.env`, consulta a secção de segurança abaixo antes de enviar o código para um repositório público.

4. Iniciar o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

5. Abrir no navegador o endereço indicado no terminal (por omissão `http://localhost:5173`).

## Scripts Disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite com HMR e proxy reverso `/rc`. |
| `npm run build` | Gera a *build* otimizada para produção na pasta `dist/`. |
| `npm run preview` | Pré-visualiza localmente a *build* gerada em `dist/`. |
| `npm run lint` | Executa o ESLint para detetar erros e problemas de estilo no código. |

## Estrutura do Projeto

```text
pesquisa-paises/
├── .env                  # Variáveis de ambiente (VITE_RC_API_KEY)
├── .gitignore            # Ficheiros e pastas ignorados pelo Git
├── App.jsx               # Exemplo didático isolado (não utilizado pela app)
├── eslint.config.js      # Configuração ESLint 9 (Flat Config)
├── index.html            # Documento HTML base (lang="pt")
├── package.json          # Dependências e scripts npm
├── README.md             # Documentação do projeto
├── vite.config.js        # Configuração Vite e proxy /rc -> REST Countries API
├── public/
│   └── vite.svg
└── src/
    ├── assets/
    │   └── react.svg
    ├── App.css           # Estilos remanescentes do template inicial do Vite
    ├── App.jsx           # Componente principal da aplicação
    ├── debounce.js       # Exemplo didático isolado de debounce (não importado)
    ├── index.css         # Estilos remanescentes do template inicial do Vite
    └── main.jsx          # Ponto de entrada React (StrictMode + montagem em #root)
```

> **Ficheiros auxiliares:** `App.jsx` (na raiz do projeto) e `src/debounce.js` são exemplos pedagógicos isolados e não são importados por `src/main.jsx`. Os ficheiros `src/App.css` e `src/index.css` provêm do template base do Vite e também não estão atualmente importados; a estilização ativa reside em `index.html` e nos estilos inline de `src/App.jsx`.

## Notas Técnicas Importantes

### Proxy em Desenvolvimento (CORS)

O ficheiro `vite.config.js` define um proxy reverso para evitar bloqueios de CORS durante o desenvolvimento local:

- Qualquer pedido para `/rc/*` é reencaminhado para `https://api.restcountries.com/*` com `changeOrigin: true` e `secure: true`.
- Em `src/App.jsx`, a constante `API` aponta para `"/rc/countries/v5"`.

### Deploy / Produção

O `server.proxy` do Vite funciona apenas ao executar `npm run dev`. Ao publicar a *build* de produção (`npm run build`), existem duas opções:

1. **Recomendado:** configurar um *rewrite*/proxy equivalente no servidor ou plataforma de alojamento (ex.: Nginx, Vercel, Netlify) que reencaminhe `/rc/*` para `https://api.restcountries.com/*`.
2. **Alternativa:** alterar a constante `API` em `src/App.jsx` para o URL completo `"https://api.restcountries.com/countries/v5"` (requer que a API permita pedidos CORS a partir do domínio de produção).

### Segurança da API Key

- No Vite, todas as variáveis de ambiente com prefixo `VITE_` são **embutidas no código JavaScript enviado ao cliente** (`import.meta.env.VITE_RC_API_KEY`). Em ambientes de produção públicos, o ideal é encaminhar os pedidos através de um *backend* ou função *serverless* que guarde a chave no servidor.
- O `.gitignore` atual ignora `*.local` (incluindo `.env.local`), mas **não** ignora `.env` por omissão. Antes de publicar o projeto num repositório remoto (como o GitHub), recomenda-se mover a chave para `.env.local` ou adicionar `.env` ao `.gitignore`.

## Ligações Úteis

- [Documentação da REST Countries API](https://restcountries.com/docs/countries)
- [Documentação do React](https://react.dev/)
- [Documentação do Vite](https://vite.dev/)
"# parlamento-ue-normal" 
"# parlamento-ue-normal" 
