# Barbershop API - Node.js

Sistema de Administração de Barbearia construído com **Fastify**, **TypeScript**, **Prisma** e **PostgreSQL/Supabase**.

## 🚀 Tecnologias

- **Fastify** - Framework web rápido e eficiente
- **TypeScript** - Tipagem estática
- **Prisma** - ORM moderno para bancos de dados
- **PostgreSQL** - Banco de dados relacional
- **JWT** - Autenticação via tokens
- **Swagger** - Documentação automática da API
- **bcrypt** - Hashing de senhas

## 📁 Estrutura do Projeto

```
src/
├── config/          # Configurações da aplicação
├── controllers/     # Controllers das rotas
├── middleware/      # Middlewares (auth, validation, etc.)
├── routes/          # Definição das rotas
├── services/        # Lógica de negócio
├── types/           # Tipos TypeScript e DTOs
└── index.ts         # Arquivo principal
```

## 🛠️ Instalação e Execução

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
Copie o arquivo `env.example` para `.env` e configure:
```env
DATABASE_URL="postgresql://user:password@host:5432/database?schema=public"
JWT_SECRET="seu-jwt-secret-muito-seguro"
JWT_EXPIRES_IN="24h"
PORT=3000
NODE_ENV="development"
```

### 3. Configurar banco de dados
```bash
# Gerar Prisma Client
npm run prisma:generate

# Executar migrations
npm run prisma:migrate

# (Opcional) Abrir Prisma Studio
npm run prisma:studio
```

### 4. Executar aplicação
```bash
# Desenvolvimento (com hot reload)
npm run dev

# Produção
npm run build
npm start
```

## 📚 API Endpoints

### 🔐 Autenticação

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "senha123"
}
```

**Resposta:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "id": 1,
    "username": "admin",
    "email": "admin@barbershop.com",
    "roles": ["ROLE_ADMIN"]
  }
}
```

#### Validar Token
```http
POST /api/auth/validate-token
Authorization: Bearer {token}
```

#### Informações do Usuário
```http
GET /api/auth/me
Authorization: Bearer {token}
```

### 👥 Clientes

#### Criar Cliente
```http
POST /api/clients
Authorization: Bearer {token}
Content-Type: application/json

{
  "fullName": "João Silva",
  "phone": "(11) 99999-9999",
  "email": "joao@email.com",
  "birthDate": "1990-05-15"
}
```

#### Listar Clientes
```http
GET /api/clients?page=1&pageSize=10&search=joão
Authorization: Bearer {token}
```

#### Buscar Cliente por ID
```http
GET /api/clients/{id}
Authorization: Bearer {token}
```

#### Atualizar Cliente
```http
PUT /api/clients/{id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "fullName": "João Santos Silva",
  "phone": "(11) 88888-8888"
}
```

#### Excluir Cliente
```http
DELETE /api/clients/{id}
Authorization: Bearer {token}
```

## 📖 Documentação

A documentação completa da API está disponível em:
```
http://localhost:3000/docs
```

## 🏗️ Scripts Disponíveis

```bash
npm run dev          # Desenvolvimento com hot reload
npm run build        # Build para produção  
npm run start        # Executar versão compilada
npm run prisma:generate  # Gerar Prisma Client
npm run prisma:migrate   # Executar migrations
npm run prisma:studio    # Interface gráfica do banco
```

## 🔒 Autenticação e Autorização

- **JWT** para autenticação stateless
- **Roles**: `ADMIN` e `EMPLOYEE`
- **Rate Limiting**: 100 requests por minuto
- **CORS** configurado para desenvolvimento

### Exemplo de uso com token:
```javascript
// Headers obrigatórios
const headers = {
  'Authorization': 'Bearer ' + token,
  'Content-Type': 'application/json'
};

fetch('http://localhost:3000/api/clients', { headers })
  .then(response => response.json())
  .then(data => console.log(data));
```

## 🗄️ Banco de Dados

### Entidades:
- **users** - Usuários do sistema (admin/employee)
- **clients** - Clientes da barbearia
- **barbers** - Barbeiros e suas especialidades
- **services** - Serviços oferecidos
- **appointments** - Agendamentos
- **payments** - Pagamentos dos agendamentos

### Relacionamentos:
- Um **appointment** pertence a um **client**, **barber** e **service**
- Um **appointment** pode ter um **payment**
- **barbers** têm múltiplas **specialties**

## ⚡ Performance e Monitoramento

- **Fastify** oferece alta performance
- **Logging estruturado** com Pino
- **Rate limiting** para proteção
- **Health check** em `/health`

## 🚀 Deploy

### Preparar para produção:
```bash
npm run build
NODE_ENV=production npm start
```

### Variáveis de ambiente obrigatórias:
- `DATABASE_URL` - String de conexão PostgreSQL
- `JWT_SECRET` - Chave secreta para JWT (mínimo 32 caracteres)

## 🤝 Contribuição

1. Clone o repositório
2. Instale as dependências: `npm install`
3. Configure o `.env`
4. Execute: `npm run dev`
5. Acesse: `http://localhost:3000/docs`

## 📝 Status da Migração

### ✅ Implementado:
- [x] Estrutura base do projeto
- [x] Configuração do Prisma
- [x] Sistema de autenticação JWT
- [x] **CRUD de clientes** completo
- [x] **CRUD de barbeiros** completo
- [x] **CRUD de serviços** completo  
- [x] **CRUD de agendamentos** completo
- [x] Documentação Swagger
- [x] Middleware de segurança
- [x] Validação de conflitos de horário
- [x] Soft delete para entidades
- [x] Filtros e busca avançada
- [x] Script de testes HTTP

### 🚧 Próximos passos:
- [ ] Sistema de pagamentos
- [ ] Relatórios de receita
- [ ] Notificações por email/SMS
- [ ] Testes unitários
- [ ] Deploy para produção

---

**Baseado na aplicação Java Spring Boot original, migrado para Node.js com arquitetura moderna e type-safe.**
