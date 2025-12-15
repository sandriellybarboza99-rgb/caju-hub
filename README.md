# Caju Hub

> **Onde a inovação encontra seu lugar.**
> Gestão inteligente de espaços corporativos, auditórios e laboratórios.

[![Status](https://img.shields.io/badge/Versão-1.1.0-orange?style=for-the-badge&logo=appveyor)](https://github.com/sandriellybarboza99-rgb/caju-hub)
[![Node](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=nodedotjs)](https://nodejs.org/)
[![MySQL](https://img.shields.io/badge/Database-MySQL-blue?style=for-the-badge&logo=mysql)](https://www.mysql.com/)

---

## Sobre o Projeto

O **Caju Hub** é uma plataforma Fullstack robusta desenhada para otimizar o fluxo de ocupação em ambientes de inovação. 

Resolvemos a dor de cabeça do "quem reservou essa sala?" entregando uma interface intuitiva para o usuário final e um painel de controle poderoso para administradores, garantindo segurança de dados, integridade nas reservas e flexibilidade para demandas corporativas.

---

## Experiência do Usuário

Dividimos a plataforma em dois ecossistemas para atender perfeitamente cada perfil:

### Para o Inovador (Usuário)
* **Discovery Visual:** Navegue por salas com fotos reais, descrições detalhadas e especificações técnicas.
* **Flexibilidade Corporativa:** Possibilidade de realizar reservas em nome de terceiros (visitantes, diretores), mantendo o histórico centralizado na conta titular.
* **Filtros Inteligentes:** Encontre o espaço ideal ordenando por preço, capacidade ou relevância em tempo real.
* **Minhas Reservas:** Painel pessoal para gerenciar, editar ou cancelar agendamentos (com regras de negócio de 24h).

### Para o Gestor (Admin)
* **Visão 360º:** Dashboard com lista geral de ocupação filtrável por status, nome ou data.
* **Calendário Interativo:** Visão mensal completa com modal de detalhes ao clicar no evento (visualização rápida de responsável, horários e contato).
* **Controle Total:** Ferramentas de CRUD para gerenciar o inventário de salas com upload de fotos.
* **Auditoria:** Identificação clara de quem fez a reserva e quem é o responsável final pelo uso da sala.

### Acesso a conta do Gestor (Admin):
email: admin@cajuhub.com
senha: admin123

---

## Roadmap & Futuro

Estamos constantemente evoluindo. Estas são as funcionalidades planejadas para as próximas versões:

- [ ] **Galeria Imersiva:** Implementação de carrossel para múltiplas fotos por ambiente, permitindo um tour visual completo antes da reserva.
- [ ] **Checkout Integrado:** Módulo financeiro para pagamento direto na plataforma via **Pix** ou **Cartão de Crédito**.
- [ ] **Sistema de Reviews:** Área de avaliações onde usuários podem classificar as salas (estrelas) e deixar feedbacks visíveis para a comunidade.

---

## Arquitetura & Tech Stack

Construído sobre pilares de performance e segurança.

| Camada | Tecnologia | Detalhes |
| :--- | :--- | :--- |
| **Core (Backend)** | ![NodeJS](https://img.shields.io/badge/-Node.js-339933?logo=node.js&logoColor=white) ![Express](https://img.shields.io/badge/-Express-000000?logo=express&logoColor=white) | API RESTful escalável. |
| **Dados** | ![MySQL](https://img.shields.io/badge/-MySQL-4479A1?logo=mysql&logoColor=white) | Modelagem relacional complexa. |
| **Interface** | ![HTML5](https://img.shields.io/badge/-HTML5-E34F26?logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?logo=css3&logoColor=white) ![JS](https://img.shields.io/badge/-ES6-F7DF1E?logo=javascript&logoColor=black) | Design responsivo, Modais dinâmicos e Fetch API. |
| **Segurança** | **Bcrypt & JWT** | Hash de senhas e autenticação via Token. |
| **Mídia** | **Multer** | Processamento e armazenamento local de uploads. |

---

## Quick Start (Instalação)

Pronto para rodar o Caju Hub localmente?

### 1. Prepare o terreno
Certifique-se de ter o **Node.js** e o **MySQL** instalados.

---

### 2. Clone e Instale
```bash
git clone https://github.com/sandriellybarboza99-rgb/caju-hub.git
cd caju-hub
npm install

```

---

### 3. Banco de Dados
Crie um schema chamado caju_hub no seu MySQL e execute o script SQL fornecido (ou crie as tabelas usuarios, salas e reservas conforme a modelagem).

---

### 4. Configuração
Verifique se as credenciais do banco no arquivo server.js (ou .env) correspondem ao seu ambiente local.

---

### 5. Decolar
```
Acesse: http://localhost:3000

```
---

## Segurança em Primeiro Lugar
Levamos a proteção a sério. O Caju Hub implementa:

✅ Sanitização de Entradas: Proteção contra XSS e SQL Injection em todos os inputs.

✅ Criptografia: Senhas armazenadas exclusivamente como Hash.

✅ Autenticação Robusta: Acesso via JWT para proteger rotas administrativas e de edição.

---

## Contribuição
Pull requests são bem-vindos. Para mudanças importantes, abra uma issue primeiro para discutir o que você gostaria de mudar.

---

<p align="center"> Feito com carinho por <strong>Sandrielly Barboza</strong> </p>
