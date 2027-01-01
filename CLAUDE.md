# Meu meliponário

App de manejo de abelhas sem ferrão (Meliponini), de uso próprio, no Paraná. Interface em português do Brasil.
Um arquivo só, `index.html`: HTML, CSS e JavaScript puro, sem framework e sem etapa de compilação.

## Comandos

- `npm install` e `npx playwright install chromium`: só na primeira vez
- `npm run ver`: monta e abre em http://localhost:8080 (em localhost, GPS e bússola funcionam como no https)
- `npm run teste`: monta e roda todos os testes (uns 3 minutos)
- `node testes/isca.js`: roda um teste só; as telas ficam em `testes/saida/`
- `npm run montar`: gera `docs/` a partir de `index.html`

## Arquivos

- `index.html`: o código-fonte. É também a página publicada no Claude, sem alteração
- `montar.js`: acrescenta manifesto, Leaflet e service worker e grava `docs/`. Não edite `docs/index.html` nem `docs/sw.js` à mão
- `docs/`: versão instalável (PWA), servida pelo GitHub Pages a partir da branch `main`, pasta `/docs`
- `testes/`: Playwright. `testes/apoio/v4/` é uma versão antiga do app, usada para testar a atualização

## Duas versões, o mesmo código

`self.claude?.use` existe só na página do Claude. O armazenamento é escolhido em `inicia()`:

| | Página no Claude (`lojaNuvem`) | Instalada (`lojaLocal`) |
| --- | --- | --- |
| Registros | capacidade `db` | IndexedDB `meliponario` v2, gaveta `docs` |
| Fotos | capacidade `assets`, em `/_blob/<id>` | IndexedDB, gaveta `fotos` |
| Mapa | croqui em SVG (`croqui`) | Leaflet com OpenStreetMap ou satélite da Esri (`comFundo`) |
| Satélite | link para o Google Maps (`verSat`) | World Imagery, com chave do usuário |
| Clima na contagem | digitado | Open-Meteo, automático (`leClima`) |
| GPS | não existe: colar coordenadas | sim |
| Bússola | capacidade `motion`, só no navegador | sim |
| Arquivos | capacidade `downloads` | download comum |

As duas não sincronizam. Os dados passam de uma para a outra pelo backup (`.json`, ou `.zip` quando há fotos).

Na página do Claude há uma política de segurança estrita: sem imagem de outros sites, sem `fetch` externo, sem `alert`, sem `<a download>`, sem service worker. Aberto como arquivo (`content://` ou `file://`), o navegador recusa GPS, bússola e mapa.

## Modelo de dados

Coleções (`COL`): `colonias`, `iscas`, `eventos`, `adiados`, `config` (documento `geral`). Todo documento tem `mod` (ISO), que decide quem vence na restauração.

- O estado vem dos eventos, não é gravado: `casa(c)`, `lugar(c)`, `ativa(c)` e `tarefas()` são calculados
- `colonias` guarda o ponto de chegada. Se veio de isca, esses campos são os da isca e **não mudam depois**
- Transferência e mudança levam o lugar novo em `dados` (`para`, `local`, `lat`, `lon`, `prec`, `az`, `vira`). Para corrigir o lugar atual, use `gravaLugar()`; para corrigir a isca, a folha `era`
- Azimute: `{v: graus lidos, r: 'm' magnético | 'g' geográfico, q: data}`. O geográfico é calculado por `declina()` (WMM2025, válido até o fim de 2029). Trocar os coeficientes quando sair o WMM2030
- Revisão de isca: evento `revisaisca` com `isca` (id) e `colonia` vazia; `dados`: `ocup`, `estado`, `achou`. `revisoes(id)` lista e `ocupada(i)` lê a última. Só `ocupou` cria a colônia. A foto inicial é `foto`, no documento da isca
- Hora do manejo: `dados.hora` (HH:MM), em todos os tipos menos lembrete; na isca, `hora` (instalação) e `atrativoH`. Pode faltar: só é preenchida sozinha quando a data é hoje (`horaF`)
- Contagem: `hora` (HH:MM do início), `temp`, `umid`, `vento`, `vento_de` (graus, de onde vem), `rajada`, `chuva` (mm em 15 min), `nuvens` (%), `ceu`; `clima` diz a fonte e `medido` lista o que foi digitado. Sem `clima`, `completaClima()` busca depois, até 85 dias
- Foto: `{k: código do app, a: id em assets}`, mais `q` (AAAA-MM-DDTHH:MM, hora local), `lat`, `lon`, `prec` e as fontes `qf` e `gf`. Ao copiar uma foto, use `metaF()`. A mesma foto pode estar na revisão e na exibição: só apague o arquivo por `limpaFotos()`, que confere `usada()`

## Regras do código

- Todo valor que entra em HTML passa por `esc()`
- Grave com `grava()` e apague com `apaga()`: elas desfazem a mudança na tela se o salvamento falhar
- Compatibilidade: há dados reais gravados. Não renomeie coleções, campos, chaves de `ESP` nem o banco IndexedDB. Campo novo precisa funcionar ausente
- Mudança na gaveta do IndexedDB exige subir a versão e manter `onupgradeneeded` cumulativo
- Formulários são descritos em `FORM` e `FOLHA` e desenhados por `campo()`; ações ficam no objeto `A`, chamadas por `data-a`
- Sem biblioteca nova sem motivo forte. Leaflet só na versão instalada
- Interface: frases curtas, sem jargão, alvos de toque de 44 px, tema claro e escuro, nada passa de 320 px de largura
- Todo prazo ou número de manejo mostra a fonte na tela

## Armadilhas que já apareceram

- Chrome recente: `DeviceOrientationEvent.requestPermission(true)` é obrigatório para o norte absoluto, e a resposta pode ser `prompt`. Só `denied` é recusa; sem leitura em 2,5 s, avisar
- A bússola do celular dá o norte magnético. No Paraná a declinação é de uns −18°, então nunca mostre o valor cru como se fosse geográfico
- `reduz()` refaz a imagem e apaga os metadados: `leExif()` tem de vir antes. O seletor de fotos do Android costuma retirar a posição; foto tirada na hora usa o GPS. A data do arquivo não serve como hora da foto
- Abrir a câmera pode fazer o Android recarregar a página: `rasc()` guarda o formulário em `sessionStorage`
- Na página do Claude, aceitar a permissão de movimento recarrega a página; o mesmo rascunho cobre isso
- Botão que fica `disabled` perde o foco, e o teclado para de responder no diálogo
- A cópia instalada baixa a versão nova em segundo plano, segundos depois de abrir; ela só aparece na abertura seguinte
- Backup restaurado por uma versão antiga ainda em cache trazia os registros sem as fotos de campos novos. `restaura()` confere o arquivo de cada foto e recupera as que faltam, mesmo em registro já existente
- O GitHub Pages manda `max-age=600`. Sem `cache:'reload'` no `addAll`, o service worker guardava a página velha no pacote novo e o aparelho ficava preso nela
- Não preencha escolha importante sozinho: a espécie já foi gravada errada por causa de um valor padrão
- Satélite: a chave da Esri fica em `localStorage` (`esri`), nunca no código, em `config` ou no backup, porque o repositório é público. Vale até um ano; o app volta para o mapa se ela for recusada. Imagem até o zoom 18 no Paraná; o 19 amplia o 18
- Open-Meteo: grátis só para uso não comercial, com atribuição visível (CC BY 4.0). O serviço guarda registros com coordenadas por até 90 dias, então o ponto vai com 2 casas decimais. É estimativa de modelo, não medida na caixa
- OpenStreetMap: URL exata, atribuição visível, sem baixar áreas para uso offline

## Publicar

1. `npm run teste` precisa terminar com "tudo certo"
2. **Versão instalável:** commit de `index.html` e `docs/` na `main`; o GitHub Pages atualiza sozinho
3. **Página no Claude:** atualizar o artefato existente (endereço em `CLAUDE.local.md`) com `index.html`. Nunca criar outro, porque os registros e as fotos moram nele
   - Leia a versão no ar antes e preserve o que não foi mudado aqui
   - Mantenha as quatro capacidades declaradas: `db` com a regra `{"path":"","read":"owner","write":"owner"}`, `downloads`, `assets` e `motion`. Tirar uma quebra o app
   - Não grave nem apague no banco do artefato sem pedido claro do dono

O repositório é público: nada de coordenadas reais, telefone, backup ou exportação. Os pontos dos testes são fictícios.

## Conteúdo técnico sobre abelhas

Prazo, dose, espécie ou norma nova só entra com fonte conferida: universidades, Embrapa, INPA, Senar, IDR-Paraná, Adapar, literatura revisada. Diga quando for estimativa.

Fontes já usadas:

- Prazos (revisão 20 dias; isca 30 a 90 dias; atrativo 30 dias), xarope e temperatura: Senar 328, Embrapa 500 Perguntas (Meliponicultura), Manual Tecnológico (ISPN)
- Mudança de lugar: Embrapa 500P500R, perguntas 240 e 241 (centímetros por dia, ou pelo menos 2 km). Girar a entrada aos poucos: Nogueira-Neto 1997. Entrada para leste: Embrapa, pergunta 282
- Lista das 15 espécies: cadastros da Adapar em nov. 2024, em dissertação da UFPR (Santos), quadro 2 e gráfico 1
- Etiqueta da isca, autorização e GTA: Portaria IAP 006/2019, arts. 9º e 14
- Declinação: World Magnetic Model 2025 (NOAA/BGS)

Divergência em aberto: o xarope padrão segue o Senar (jataí 50 ml, *Melipona* 150 ml, colônia forte), mas a Embrapa (pergunta 307) indica 5 a 10 ml e 15 a 20 ml.

## Pendências

- Sincronizar as duas versões por um segundo repositório, **privado**, com chave limitada a ele, digitada uma vez em cada aparelho. Proposto, não aprovado: confirme antes de fazer
- Nunca testado em celular real: GPS, bússola, câmera, mapa com imagens e download dentro do app do Claude
