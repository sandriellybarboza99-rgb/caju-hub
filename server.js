
require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'chave_super_secreta_caju_hub';

// --- UPLOAD CONFIG ---
const uploadDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'sala-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) cb(null, true);
        else cb(new Error('Tipo de arquivo inválido. Apenas imagens.'));
    }
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads'))); 

// --- DB CONNECTION ---
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || 'root',
    database: process.env.DB_NAME || 'caju_hub',
    port: 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// --- MIDDLEWARES ---
function autenticarToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ erro: 'Acesso negado.' });

    jwt.verify(token, JWT_SECRET, (err, usuario) => {
        if (err) return res.status(403).json({ erro: 'Token inválido.' });
        req.usuario = usuario;
        next();
    });
}

function verificarAdmin(req, res, next) {
    if (req.usuario.tipo_usuario !== 'admin') return res.status(403).json({ erro: 'Acesso restrito.' });
    next();
}

// --- ROTAS DE AUTH ---
app.post('/cadastro', async (req, res) => {
    const { nome, email, senha } = req.body;
    try {
        const [users] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [email]);
        if (users.length > 0) return res.status(400).json({ erro: 'Email já existe.' });
        const hash = await bcrypt.hash(senha, 10);
        await pool.query('INSERT INTO usuarios (nome, email, senha, tipo_usuario) VALUES (?, ?, ?, "comum")', [nome, email, hash]);
        res.status(201).json({ mensagem: 'Cadastrado!' });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.post('/login', async (req, res) => {
    const { email, senha } = req.body;
    try {
        const [users] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (users.length === 0 || !await bcrypt.compare(senha, users[0].senha)) {
            return res.status(401).json({ erro: 'Credenciais inválidas.' });
        }
        const token = jwt.sign({ id: users[0].id, nome: users[0].nome, email: users[0].email, tipo_usuario: users[0].tipo_usuario }, JWT_SECRET, { expiresIn: '8h' });
        delete users[0].senha;
        res.json({ sucesso: true, token, usuario: users[0] });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

// --- ROTAS DE SALAS ---
app.get('/salas', async (req, res) => {
    try {
        const [salas] = await pool.query('SELECT * FROM salas');
        res.json(salas);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.post('/salas', autenticarToken, verificarAdmin, upload.single('foto'), async (req, res) => {
    const { nome, descricao, capacidade, preco_hora, status_sala } = req.body;
    const foto = req.file ? req.file.filename : null;
    try {
        await pool.query('INSERT INTO salas (nome, descricao, capacidade, preco_hora, status_sala, foto) VALUES (?, ?, ?, ?, ?, ?)', [nome, descricao, capacidade, preco_hora, status_sala, foto]);
        res.status(201).json({ mensagem: 'Sala criada!' });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.put('/salas/:id', autenticarToken, verificarAdmin, upload.single('foto'), async (req, res) => {
    const { nome, descricao, capacidade, preco_hora, status_sala } = req.body;
    const novaFoto = req.file ? req.file.filename : null;
    try {
        if (novaFoto) {
            await pool.query('UPDATE salas SET nome=?, descricao=?, capacidade=?, preco_hora=?, status_sala=?, foto=? WHERE id=?', [nome, descricao, capacidade, preco_hora, status_sala, novaFoto, req.params.id]);
        } else {
            await pool.query('UPDATE salas SET nome=?, descricao=?, capacidade=?, preco_hora=?, status_sala=? WHERE id=?', [nome, descricao, capacidade, preco_hora, status_sala, req.params.id]);
        }
        res.json({ mensagem: 'Sala atualizada!' });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.delete('/salas/:id', autenticarToken, verificarAdmin, async (req, res) => {
    try {
        await pool.query('DELETE FROM reservas WHERE id_sala = ?', [req.params.id]);
        await pool.query('DELETE FROM salas WHERE id = ?', [req.params.id]);
        res.json({ mensagem: 'Sala excluída!' });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

// --- ROTAS DE RESERVAS  ---

// 1. CRIAR
app.post('/reservas', autenticarToken, async (req, res) => {
    if (req.usuario.tipo_usuario === 'admin') return res.status(403).json({ erro: 'Admin não reserva.' });
    
    const { id_sala, data_inicio, data_fim, cpf, telefone, nome_responsavel } = req.body;
    
    const responsavelFinal = nome_responsavel || null;

    try {
        const [conflitos] = await pool.query("SELECT id FROM reservas WHERE id_sala = ? AND status_reserva = 'confirmada' AND ((data_inicio < ? AND data_fim > ?))", [id_sala, data_fim, data_inicio]);
        if (conflitos.length > 0) return res.status(400).json({ erro: 'Horário indisponível.' });
        
        // INSERT COM NOME
        await pool.query(
            'INSERT INTO reservas (id_usuario, id_sala, data_inicio, data_fim, cpf, telefone, status_reserva, nome_responsavel) VALUES (?, ?, ?, ?, ?, ?, "confirmada", ?)', 
            [req.usuario.id, id_sala, data_inicio, data_fim, cpf, telefone, responsavelFinal]
        );
        res.status(201).json({ mensagem: 'Reserva ok!' });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

// 2. EDITAR
app.put('/reservas/:id', autenticarToken, async (req, res) => {
    const { id } = req.params;
    const { id_sala, data_inicio, data_fim, cpf, telefone, nome_responsavel } = req.body; // Recebe o nome na edição
    const responsavelFinal = nome_responsavel || null;

    try {
        const [reservaAtual] = await pool.query('SELECT * FROM reservas WHERE id = ?', [id]);
        if (reservaAtual.length === 0) return res.status(404).json({ erro: 'Não encontrada.' });
        
        if (reservaAtual[0].id_usuario !== req.usuario.id && req.usuario.tipo_usuario !== 'admin') {
            return res.status(403).json({ erro: 'Sem permissão.' });
        }

        const horasRestantes = (new Date(reservaAtual[0].data_inicio) - new Date()) / 36e5;
        if (horasRestantes < 24 && req.usuario.tipo_usuario !== 'admin') {
            return res.status(400).json({ erro: 'Edição requer 24h antecedência.' });
        }

        const [conflitos] = await pool.query("SELECT id FROM reservas WHERE id_sala = ? AND status_reserva = 'confirmada' AND id <> ? AND ((data_inicio < ? AND data_fim > ?))", [id_sala, id, data_fim, data_inicio]);
        if (conflitos.length > 0) return res.status(400).json({ erro: 'Conflito de horário.' });

        // UPDATE COM NOME
        await pool.query(
            'UPDATE reservas SET id_sala=?, data_inicio=?, data_fim=?, cpf=?, telefone=?, nome_responsavel=? WHERE id=?',
            [id_sala, data_inicio, data_fim, cpf, telefone, responsavelFinal, id]
        );

        res.json({ mensagem: 'Atualizada!' });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

// 3. GET AGENDA (ADMIN)
app.get('/agenda-geral', autenticarToken, verificarAdmin, async (req, res) => {
    try {
        // Busca nome_responsavel e nome_usuario_conta
        const [agenda] = await pool.query(`
            SELECT r.*, s.nome AS nome_sala, u.nome AS nome_usuario_conta 
            FROM reservas r 
            JOIN salas s ON r.id_sala = s.id 
            JOIN usuarios u ON r.id_usuario = u.id 
            ORDER BY r.data_inicio DESC
        `);
        res.json(agenda);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

// 4. GET MINHAS RESERVAS
app.get('/minhas-reservas', autenticarToken, async (req, res) => {
    try {
        const [reservas] = await pool.query(`
            SELECT r.*, s.nome AS nome_sala 
            FROM reservas r JOIN salas s ON r.id_sala = s.id 
            WHERE r.id_usuario = ? 
            ORDER BY r.data_inicio DESC`, 
            [req.usuario.id]
        );
        res.json(reservas);
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.delete('/reservas/:id', autenticarToken, async (req, res) => {
    try {
        const [r] = await pool.query('SELECT * FROM reservas WHERE id = ?', [req.params.id]);
        if (r.length === 0) return res.status(404).json({ erro: 'Não encontrada' });
        if (r[0].id_usuario !== req.usuario.id && req.usuario.tipo_usuario !== 'admin') return res.status(403).json({ erro: 'Sem permissão' });
        
        if ((new Date(r[0].data_inicio) - new Date()) / 36e5 < 24) return res.status(400).json({ erro: 'Requer 24h antecedência.' });
        await pool.query("UPDATE reservas SET status_reserva = 'cancelada' WHERE id = ?", [req.params.id]);
        res.json({ mensagem: 'Cancelada!' });
    } catch (e) { res.status(500).json({ erro: e.message }); }
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.listen(PORT, () => console.log(`✅ Servidor rodando em: http://localhost:${PORT}`));