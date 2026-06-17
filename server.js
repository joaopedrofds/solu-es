const express = require('express')
const cors = require('cors')
const fs = require('fs')
const path = require('path')

const app = express()
const PORT = 3001
const DB_PATH = path.join(__dirname, 'banco.json')

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())

// ============================================================
// BANCO DE DADOS SIMPLES (JSON file)
// ============================================================
function lerDB() {
  if (!fs.existsSync(DB_PATH)) {
    const inicial = { clientes: [], servicos: [], solicitacoes: [], _servicoId: 1 }
    fs.writeFileSync(DB_PATH, JSON.stringify(inicial, null, 2))
    return inicial
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'))
}

function salvarDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2))
}

// Seed inicial
function initDB() {
  const db = lerDB()
  if (db.servicos.length === 0) {
    const lista = [
      { nome: 'Suporte Técnico Remoto', descricao: 'Assistência remota para problemas de software e configuração.', preco: 150.00, prazo_dias: 1 },
      { nome: 'Suporte Técnico Presencial', descricao: 'Atendimento no local para hardware e infraestrutura.', preco: 350.00, prazo_dias: 2 },
      { nome: 'Configuração de Servidor', descricao: 'Instalação e configuração de servidores físicos ou virtuais.', preco: 1200.00, prazo_dias: 5 },
      { nome: 'Migração para Nuvem', descricao: 'Migração completa de sistemas e dados para cloud.', preco: 4500.00, prazo_dias: 15 },
      { nome: 'Auditoria de Segurança', descricao: 'Análise e relatório completo de vulnerabilidades.', preco: 3000.00, prazo_dias: 10 },
      { nome: 'Desenvolvimento de Sistema Web', descricao: 'Criação de sistemas web sob medida para sua empresa.', preco: 12000.00, prazo_dias: 45 },
      { nome: 'Backup e Recuperação de Dados', descricao: 'Implementação de rotinas de backup e planos de recuperação.', preco: 800.00, prazo_dias: 3 },
      { nome: 'Instalação de Rede Cabeada', descricao: 'Projeto e implantação de rede cabeada estruturada.', preco: 2500.00, prazo_dias: 7 },
      { nome: 'Consultoria em Business Intelligence', descricao: 'Dashboards e relatórios estratégicos com seus dados.', preco: 5000.00, prazo_dias: 20 },
      { nome: 'Manutenção Preventiva de TI', descricao: 'Revisão completa de equipamentos e sistemas.', preco: 600.00, prazo_dias: 2 },
    ]
    lista.forEach(s => {
      db.servicos.push({ id: db._servicoId++, ...s })
    })
    salvarDB(db)
    console.log('✅ Serviços de TI inseridos no banco.')
  }
}

initDB()

// ============================================================
// ENDPOINTS
// ============================================================

// POST /auth/login
app.post('/auth/login', (req, res) => {
  const db = lerDB()
  const { email, senha } = req.body
  const cliente = db.clientes.find(c => c.email === email && c.senha === senha)
  if (cliente) {
    res.json({ sucesso: true, nome: cliente.nome, email: cliente.email })
  } else {
    res.json({ sucesso: false })
  }
})

// POST /auth/trocar-senha
app.post('/auth/trocar-senha', (req, res) => {
  const db = lerDB()
  const { email, senhaAtual, novaSenha } = req.body
  const cliente = db.clientes.find(c => c.email === email)
  if (!cliente) return res.json({ sucesso: false, mensagem: 'E-mail não encontrado.' })
  if (cliente.senha !== senhaAtual) return res.json({ sucesso: false, mensagem: 'Senha atual incorreta.' })
  cliente.senha = novaSenha
  salvarDB(db)
  res.json({ sucesso: true, mensagem: 'Senha alterada com sucesso.' })
})

// POST /clientes
app.post('/clientes', (req, res) => {
  const db = lerDB()
  const { email, senha, nome, cpf, data_nascimento, telefone, estado_civil, escolaridade } = req.body
  if (db.clientes.find(c => c.email === email)) {
    return res.json({ sucesso: false, mensagem: 'E-mail já cadastrado.' })
  }
  db.clientes.push({ email, senha, nome, cpf, data_nascimento, telefone: telefone || '', estado_civil, escolaridade })
  salvarDB(db)
  res.json({ sucesso: true, mensagem: 'Cliente cadastrado com sucesso.' })
})

// GET /servicos
app.get('/servicos', (req, res) => {
  const db = lerDB()
  res.json({ sucesso: true, servicos: db.servicos })
})

// POST /servicos
app.post('/servicos', (req, res) => {
  const db = lerDB()
  const { nome, descricao, preco, prazo_dias } = req.body
  if (!nome || !descricao || preco === undefined || prazo_dias === undefined) {
    return res.json({ sucesso: false, mensagem: 'Todos os campos são obrigatórios.' })
  }
  const novo = { id: db._servicoId++, nome, descricao, preco: parseFloat(preco), prazo_dias: parseInt(prazo_dias) }
  db.servicos.push(novo)
  salvarDB(db)
  res.json({ sucesso: true, mensagem: 'Serviço cadastrado com sucesso.' })
})

// GET /solicitacoes/:email
app.get('/solicitacoes/:email', (req, res) => {
  const db = lerDB()
  const lista = db.solicitacoes
    .filter(s => s.cliente_email === decodeURIComponent(req.params.email))
    .sort((a, b) => new Date(a.data_pedido) - new Date(b.data_pedido))
  res.json({ sucesso: true, solicitacoes: lista })
})

// PUT /solicitacoes/:email
app.put('/solicitacoes/:email', (req, res) => {
  const db = lerDB()
  const email = decodeURIComponent(req.params.email)
  const { solicitacoes } = req.body
  db.solicitacoes = db.solicitacoes.filter(s => s.cliente_email !== email)
  solicitacoes.forEach(s => {
    db.solicitacoes.push({ ...s, cliente_email: email })
  })
  salvarDB(db)
  res.json({ sucesso: true, mensagem: 'Solicitações salvas com sucesso.' })
})

// ============================================================
app.listen(PORT, () => {
  console.log(`🚀 Backend rodando em http://localhost:${PORT}`)
})
