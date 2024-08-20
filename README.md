# Triagem de ordens judiciais

Extrai os dados de uma ordem fictícia e conduz a aprovação com quatro olhos.

```mermaid
flowchart LR
  T[Texto] --> X[Extração por LLM ou regras] --> V[Guardrail] --> P[pendente]
  P --> A[aprovado] --> E[exportado CSV]
  P --> R[rejeitado]
  A --> W[Webhook]
  P --> DB[(PostgreSQL)]
```

## Funcionalidades

- API HTTP com perfis de operador e aprovador
- Guardrail: todo valor extraído precisa existir no documento
- Quem registra não aprova
- Trilha de auditoria encadeada por hash
- Prazo e indicação de atraso
- Exportação CSV, webhook e PostgreSQL

## Como rodar

Variáveis em [.env.example](.env.example). A IA usa qualquer API compatível com OpenAI (Ollama: `LLM_BASE_URL=http://localhost:11434/v1`).

```bash
npm install
npm test
OPERADOR_TOKEN=um APROVADOR_TOKEN=dois npm run serve
curl -X POST localhost:3150/casos -H "authorization: Bearer um" -d '{"texto":"Processo 0000001-00.2030.8.19.0001, CPF 123.456.789-09, de 01/01/2030 a 30/06/2030."}'
# ou: docker compose up --build
```

## Tela (Angular)

```bash
OPERADOR_TOKEN=um APROVADOR_TOKEN=dois npm run serve
cd web && npm install && npm run dev   # http://localhost:4200
```

## Plataformas conectadas

- **Microsoft Graph**: aviso por e-mail a cada mudança de status
- **Azure API Management**: [política de exemplo](apim/policy.xml)
- **Azure AI Foundry ou APIM para o LLM**: basta ajustar `LLM_BASE_URL` e `APIM_SUBSCRIPTION_KEY`

Os conectores de Azure, Microsoft Graph e Databricks estão prontos para receber credenciais e **não foram testados contra os serviços reais**.

## Limites

Não integra com SISBAJUD nem SIMBA e não gera o leiaute oficial. Tokens fixos, sem TLS nem criptografia em repouso. A cadeia de hashes detecta alteração simples, não quem reescreve a trilha inteira. Não use com dados reais.
