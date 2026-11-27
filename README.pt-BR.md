# Energia Solar / HTML

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

Plataforma de energia solar em HTML + Tailwind: simulador de economia (conta de luz → payback/kWp), captação de leads, propostas (kWp/investimento/economia), projetos/instalações e monitoramento de geração (kWh, performance, CO2) com dashboard e funil. i18n pt-BR/en/es, PWA, dark mode.

## Destaques

- Simulador: conta de luz → economia/payback/kWp
- Leads (pipeline) + propostas com investimento
- Projetos/instalações com timeline
- Monitoramento de geração (kWh, CO2) + dashboard
- i18n pt-BR/en/es, PWA, dark mode

## Telas em destaque

- Simulador: Economia e payback
- Propostas: kWp e investimento
- Monitoramento: Geração e CO2
- Dashboard: Funil e kWp vendidos

## Stack

- HTML5
- JavaScript
- Tailwind CSS v4
- ApexCharts

## Requisitos

- Node.js 20 ou mais novo, com npm

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento mostra a URL local para abrir.

Conta de demonstração:

- `consultor@solar.com` / `demo123`

## Build de produção

```bash
npm run build
```

Gera o pacote de produção em `dist/`; para conferir localmente, `npm run preview`. Qualquer hospedagem estática serve; para as rotas no cliente, redirecione caminhos desconhecidos para `index.html`.
Gera as páginas e assets otimizados em `dist/`. Os arquivos HTML também funcionam servidos direto por qualquer servidor estático.

## Estrutura do projeto

```
15 HTML pages at the root
assets/
```

## Outras tecnologias

Este template também existe em outras 4 tecnologias, com as mesmas telas e a mesma identidade visual. Todas são gratuitas:

- React 19: https://github.com/danilo62x/solar-react
- Vue 3: https://github.com/danilo62x/solar-vue3
- Angular 19: https://github.com/danilo62x/solar-angular
- Laravel 11: https://github.com/danilo62x/solar-laravel

Mais templates gratuitos (painéis admin, sistemas por segmento e apps Flutter): https://github.com/danilo62x?tab=repositories

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
