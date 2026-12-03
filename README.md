# Site pessoal do Fábio Oliveira

Autor: Fábio Daniel Araújo Oliveira.

Site para mostrar quem sou, o percurso, o trabalho na Guibox e os projetos próprios (Nola, Duora, Tandio). Em português e inglês, com o mesmo azul e as mesmas letras do CV.

Feito à mão em HTML, CSS e JavaScript, sem frameworks nem passo de build, para abrir depressa e publicar no GitHub Pages tal como está.

## Ficheiros

| Ficheiro | O que é |
|---|---|
| index.html | Todo o texto em português e a estrutura da página |
| i18n.js | O texto em inglês, uma chave por cada `data-i18n` do HTML |
| main.js | Troca de língua, menu ativo e entrada suave dos blocos |
| styles.css | Aspeto |
| assets/img | Capturas da Nola (dados de exemplo) e da Duora |
| assets/cv | O CV atual em PT e EN (copiar de ~/Documents/Pessoal/CV sempre que mudar) |

## Ver no computador

```bash
python3 -m http.server 4190 --bind 127.0.0.1
```

Depois abrir http://127.0.0.1:4190.

## Regras do texto

- Só factos que consigo defender numa entrevista. Nos projetos próprios nunca dizer que têm clientes.
- Da Guibox não se mostram ecrãs nem código, só o problema e a solução.
- Telefone fora do site, que é público.

## Antes de publicar

Tudo o que tem as classes `draft` ou `draft-box` (caixas com tracejado laranja) é rascunho e não pode ir para o ar:

- a caixa da foto em "Sobre mim", que passa a ser a foto em `assets/img/foto.jpg`
- os exemplos de interesses em "Fora do trabalho", que passam a ser os verdadeiros

Para confirmar que não sobrou nenhum:

```bash
grep -n "draft" index.html
```

## Publicar no GitHub Pages

O endereço fica https://fabiooliveira102004.github.io. Para isso o repositório no GitHub tem de se chamar `fabiooliveira102004.github.io`.

1. Entrar no GitHub pelo terminal (só uma vez): `gh auth login`
2. Criar o repositório e enviar: `gh repo create fabiooliveira102004.github.io --public --source . --push`
3. No GitHub, Settings, Pages, "Deploy from a branch", branch `main`, pasta `/ (root)`.

O ficheiro `.nojekyll` diz ao GitHub para servir os ficheiros tal como estão.
