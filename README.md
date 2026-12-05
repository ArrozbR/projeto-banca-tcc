# BancaTCC

Aplicação web feita em React com TypeScript para agendamento de bancas de TCC, envio de versões do PDF e registro das avaliações, utilizando Bootstrap 5 e JSON Server.

## Autor

Pedro Blamires Cordeiro

## Como executar

Entre na pasta `bancatcc` e instale as dependências:

```bash
cd bancatcc
npm install
```

Depois abra dois terminais dentro da pasta `bancatcc`:

Terminal 1 (sobe o JSON Server na porta 3001):
```bash
npm run api
```

Terminal 2 (sobe o front-end com Vite):
```bash
npm run dev
```

Para validar a tipagem e gerar o build de produção:
```bash
npm run build
```

## Usuários de teste

Todos os usuários cadastrados no `db.json` usam a senha `123`.

| Perfil | Nome | E-mail | Senha |
| --- | --- | --- | --- |
| Aluno | Pedro Blamires Cordeiro | pedro.cordeiro@pucgoias.edu.br | 123 |
| Aluno | Gabriel Pereira | gabriel.pereira@pucgoias.edu.br | 123 |
| Aluno | Heitor Felipe | heitor.felipe@pucgoias.edu.br | 123 |
| Professor | Adriano Faleiro | adriano.faleiro@pucgoias.edu.br | 123 |
| Professor | Igor Branco | igor.branco@pucgoias.edu.br | 123 |
| Professor | Felipe Ramos (externo - IFG) | felipe.ramos@ifg.edu.br | 123 |
| Professor | Gabriel Rodrigues | gabriel.rodrigues@pucgoias.edu.br | 123 |
| Coordenador | Hugo Mota | hugo.mota@pucgoias.edu.br | 123 |

## Requisitos implementados

### Obrigatórios
- [x] RF01 - Login e redirecionamento conforme o perfil (Aluno, Professor e Coordenador)
- [x] RF02 - CRUD de salas
- [x] RF03 - CRUD de períodos letivos
- [x] RF04 - CRUD de professores (com titulação e marcação de externo)
- [x] RF05 - Cadastro e edição de TCC pelo aluno
- [x] RF06 - Envio de PDF (registro dos metadados no JSON Server)
- [x] RF07 - Validação do arquivo (apenas PDF até 20 MB)
- [x] RF08 - Histórico de versões do TCC
- [x] RF09 - Aprovação e rejeição de PDF pelo orientador (muda TCC para APTO_BANCA)
- [x] RF10 - Solicitação de agendamento de banca pelo aluno
- [x] RF11 - Verificação de conflito de sala e horário
- [x] RF12 - Agenda de bancas do coordenador (filtro por status, confirmar, reagendar e cancelar)
- [x] RF13 - Registro de avaliação (nota e parecer) pelos membros
- [x] RF14 - Cálculo automático da nota final e resultado da banca

### Bônus
- [ ] RF15 - Disponibilidade do professor (model, service e dados no db.json criados, sem tela)
- [x] RF16 - Geração de ata imprimível da banca
- [ ] RF17 - Notificações (model, service e dados no db.json criados, sem tela)
- [x] RF18 - Painel inicial com acompanhamento do aluno e indicadores na agenda