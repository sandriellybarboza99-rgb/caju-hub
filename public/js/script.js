
console.log("⚡ Script Final iniciado!");

// VARIÁVEIS GLOBAIS
let cacheSalas = [];
let cacheAgenda = []; // Usado para lista e calendário
let dataCalendario = new Date(); // Data base para navegação do calendário

// --- 1. TOAST SYSTEM ---
const Toast = {
    show(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return alert(message);
        const iconMap = { success: 'check_circle', error: 'error', info: 'info' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<span class="material-icons">${iconMap[type] || 'info'}</span><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.5s ease forwards';
            setTimeout(() => toast.remove(), 500);
        }, 3000);
    }
};

// --- 2. HELPERS ---
const Helpers = {
    formatarData: (dataISO) => new Date(dataISO).toLocaleString('pt-BR'),
    formatarMoeda: (valor) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
    escaparHTML: (str) => str ? String(str).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m])) : '',
    escaparParaJS: (str) => str ? String(str).replace(/'/g, "\\'") : ''
};

// --- 3. HELPER API ---
const api = {
    async request(url, options = {}) {
        const token = localStorage.getItem('tokenCaju');
        const headers = { ...options.headers };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';

        try {
            const res = await fetch(url, { ...options, headers });
            if (res.status === 401 || res.status === 403) {
                localStorage.removeItem('tokenCaju');
                localStorage.removeItem('usuarioLogado');
                window.location.href = 'login.html';
                return;
            }
            return res;
        } catch (error) { console.error("Erro API:", error); throw error; }
    }
};

// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', function () {
    const pagina = {
        isDashboard: !!document.querySelector('.dashboard-container'),
        isLogin: !!document.getElementById('formLogin'),
        isCadastro: !!document.getElementById('formCadastro')
    };

    if (pagina.isDashboard) {
        initDashboard();
        aplicarMascaras();
        bloquearDatasEHorariosPassados();
    }
    if (pagina.isLogin) initLogin();
    if (pagina.isCadastro) initCadastro();
});

/* ============= MÓDULO: DASHBOARD ============= */
function initDashboard() {
    const token = localStorage.getItem('tokenCaju');
    const usuarioLogado = localStorage.getItem('usuarioLogado');
    if (!token || !usuarioLogado) { window.location.href = 'login.html'; return; }

    const usuarioObj = JSON.parse(usuarioLogado);
    const isAdmin = usuarioObj.tipo_usuario === 'admin';

    document.getElementById('saudacaoUsuario').innerText = `Olá, ${usuarioObj.nome.split(' ')[0]}`;
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault(); localStorage.clear(); window.location.href = 'login.html';
    });

    // Menus
    const views = {
        espacos: document.getElementById('viewEspacos'),
        reservas: document.getElementById('viewReservas'),
        calendario: document.getElementById('viewCalendario'),
        agenda: document.getElementById('viewAgendaAdmin'),
        perfil: document.getElementById('viewPerfil')
    };
    const menus = {
        espacos: document.getElementById('menuEspacos'),
        reservas: document.getElementById('menuReservas'),
        calendario: document.getElementById('menuCalendario'),
        agenda: document.getElementById('menuAgendaAdmin'),
        perfil: document.getElementById('menuPerfil')
    };

    if (isAdmin) {
        if (menus.agenda) menus.agenda.classList.remove('hidden');
        if (menus.calendario) menus.calendario.classList.remove('hidden');
        if (menus.reservas) menus.reservas.style.display = 'none';
        document.getElementById('btnAdicionarSala').classList.remove('hidden');
    } else {
        if (menus.reservas) menus.reservas.style.display = 'flex';
    }

    carregarSalas(isAdmin);

    function mudarAba(nomeAba, callback) {
        Object.values(views).forEach(v => { if(v) v.classList.add('hidden') });
        Object.values(menus).forEach(m => { if(m) m.classList.remove('active') });
        
        if(menus[nomeAba]) menus[nomeAba].classList.add('active');
        if(views[nomeAba]) views[nomeAba].classList.remove('hidden');
        if (callback) callback();
    }

    menus.espacos.addEventListener('click', (e) => { e.preventDefault(); mudarAba('espacos'); });
    if (menus.reservas) menus.reservas.addEventListener('click', (e) => { e.preventDefault(); mudarAba('reservas', () => carregarMinhasReservas(usuarioObj.id)); });
    if (menus.calendario) menus.calendario.addEventListener('click', (e) => { e.preventDefault(); mudarAba('calendario', carregarDadosCalendario); });
    if (menus.agenda) menus.agenda.addEventListener('click', (e) => { e.preventDefault(); mudarAba('agenda', carregarAgendaGeral); });
    menus.perfil.addEventListener('click', (e) => {
        e.preventDefault();
        mudarAba('perfil');
        document.getElementById('perfilNome').innerText = usuarioObj.nome;
        document.getElementById('perfilEmail').innerText = usuarioObj.email;
        document.getElementById('perfilTipo').innerText = usuarioObj.tipo_usuario;
    });

    const { data, horaInicio, horaFim } = { 
        data: document.getElementById('reservaData'), 
        horaInicio: document.getElementById('reservaHoraInicio'), 
        horaFim: document.getElementById('reservaHoraFim') 
    };
    [data, horaInicio, horaFim].forEach(el => el && el.addEventListener('change', window.calcularValorTotal));

    const formReserva = document.getElementById('formReserva');
    if (formReserva) formReserva.addEventListener('submit', async (e) => { e.preventDefault(); await processarReserva(); });

    const formSala = document.getElementById('formSala');
    if (formSala) formSala.addEventListener('submit', async (e) => { e.preventDefault(); await window.salvarSala(); });
}

/* ========= LÓGICA DO CALENDÁRIO (ATUALIZADA COM CLIQUE) ============ */

async function carregarDadosCalendario() {
    try {
        const res = await api.request('/agenda-geral');
        const dados = await res.json();
        cacheAgenda = dados;
        renderizarCalendario();
    } catch(e) { console.error("Erro calendario", e); }
}

window.mudarMes = function(direcao) {
    dataCalendario.setMonth(dataCalendario.getMonth() + direcao);
    renderizarCalendario();
};

function renderizarCalendario() {
    const grid = document.getElementById('calendarGrid');
    const title = document.getElementById('calendarTitle');
    if (!grid) return;

    const ano = dataCalendario.getFullYear();
    const mes = dataCalendario.getMonth();
    const nomesMeses = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    title.innerText = `${nomesMeses[mes]} ${ano}`;

    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();
    
    grid.innerHTML = '';

    for (let i = 0; i < primeiroDiaSemana; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-day empty';
        grid.appendChild(emptyCell);
    }

    const hoje = new Date();
    for (let dia = 1; dia <= diasNoMes; dia++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-day';
        
        if (dia === hoje.getDate() && mes === hoje.getMonth() && ano === hoje.getFullYear()) {
            cell.classList.add('today');
        }

        cell.innerHTML = `<span class="day-number">${dia}</span>`;

        const dataDoDiaISO = `${ano}-${String(mes+1).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
        
        const eventosDoDia = cacheAgenda.filter(reserva => {
            const dataReserva = reserva.data_inicio.split('T')[0];
            return dataReserva === dataDoDiaISO && reserva.status_reserva === 'confirmada';
        });

        eventosDoDia.forEach(evento => {
            const divEvento = document.createElement('div');
            divEvento.className = 'day-event';
            const hora = evento.data_inicio.split('T')[1].slice(0,5);
            divEvento.innerText = `${hora} - ${evento.nome_sala}`;
            divEvento.title = "Clique para ver detalhes";
            
            divEvento.onclick = function() {
                abrirModalDetalhes(evento);
            };

            cell.appendChild(divEvento);
        });

        grid.appendChild(cell);
    }
}

/* ======== LÓGICA DE FILTRAGEM ========= */

window.aplicarFiltrosSalas = function() {
    const ordem = document.getElementById('filtroOrdemSalas').value;
    const capMin = parseInt(document.getElementById('filtroCapacidadeMin').value) || 0;
    let salasFiltradas = [...cacheSalas];
    salasFiltradas = salasFiltradas.filter(sala => sala.capacidade >= capMin);
    if (ordem === 'menor_preco') salasFiltradas.sort((a, b) => parseFloat(a.preco_hora) - parseFloat(b.preco_hora));
    else if (ordem === 'maior_preco') salasFiltradas.sort((a, b) => parseFloat(b.preco_hora) - parseFloat(a.preco_hora));
    else if (ordem === 'maior_capacidade') salasFiltradas.sort((a, b) => b.capacidade - a.capacidade);
    renderizarSalas(salasFiltradas);
};

window.aplicarFiltrosAgenda = function() {
    const termo = document.getElementById('buscaAgendaNome').value.toLowerCase();
    const status = document.getElementById('filtroAgendaStatus').value;
    const ordem = document.getElementById('filtroAgendaOrdem').value;
    let agendaFiltrada = [...cacheAgenda];
    if (termo) agendaFiltrada = agendaFiltrada.filter(item => item.nome_usuario.toLowerCase().includes(termo) || item.nome_sala.toLowerCase().includes(termo));
    if (status !== 'todos') agendaFiltrada = agendaFiltrada.filter(item => item.status_reserva === status);
    agendaFiltrada.sort((a, b) => {
        const da = new Date(a.data_inicio), db = new Date(b.data_inicio);
        return ordem === 'recentes' ? db - da : da - db;
    });
    renderizarAgenda(agendaFiltrada);
};

/* ========= FUNÇÕES DE DADOS ======== */

async function carregarSalas(isAdmin) {
    try {
        const res = await api.request('/salas');
        const salas = await res.json();
        cacheSalas = salas; 
        window.aplicarFiltrosSalas(); 
    } catch (e) { document.getElementById('containerSalas').innerHTML = '<p>Erro ao carregar.</p>'; }
}

function renderizarSalas(listaSalas) {
    const container = document.getElementById('containerSalas');
    const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));
    const isAdmin = usuarioLogado.tipo_usuario === 'admin';
    
    if (listaSalas.length === 0) { container.innerHTML = '<p class="loading-text">Nenhuma sala encontrada.</p>'; return; }

    let htmlBuffer = '';
    listaSalas.forEach(sala => {
        const isAtiva = sala.status_sala === 'ativa';
        const preco = parseFloat(sala.preco_hora || 0);
        const nomeHTML = Helpers.escaparHTML(sala.nome);
        const nomeJS = Helpers.escaparParaJS(sala.nome);
        let imgStyle = 'background-color: #eceff1;';
        if (sala.foto) imgStyle = `background-image: url('/uploads/${sala.foto}');`;

        let acoes = isAdmin 
            ? `<div class="admin-actions"><button class="btn-sm btn-edit" onclick="abrirModalSalaEditar(${sala.id}, '${nomeJS}', '${Helpers.escaparParaJS(sala.descricao)}', ${sala.capacidade}, ${preco}, '${sala.status_sala}')"><span class="material-icons" style="font-size:16px">edit</span></button><button class="btn-sm btn-delete" onclick="deletarSala(${sala.id})"><span class="material-icons" style="font-size:16px">delete</span></button></div>`
            : `<button class="btn-reservar" ${isAtiva?'':'disabled'} onclick="abrirModal('${sala.id}', '${nomeJS}', ${preco})">${isAtiva?'Reservar':'Indisponível'}</button>`;

        htmlBuffer += `<div class="card-sala"><div class="card-img" style="${imgStyle}"></div><div class="card-info"><h4>${nomeHTML}</h4><p>${Helpers.escaparHTML(sala.descricao)}</p><p>Capacidade: ${sala.capacidade} | <strong>${Helpers.formatarMoeda(preco)}/h</strong></p>${acoes}</div></div>`;
    });
    container.innerHTML = htmlBuffer;
}

async function carregarAgendaGeral() {
    try {
        const res = await api.request('/agenda-geral');
        const dados = await res.json();
        cacheAgenda = dados;
        window.aplicarFiltrosAgenda();
    } catch(e) {}
}

function renderizarAgenda(listaAgenda) {
    const tbody = document.getElementById('tabelaAgenda');
    if (listaAgenda.length === 0) { 
        tbody.innerHTML = '<tr><td colspan="7">Nenhum registro.</td></tr>'; 
        return; 
    }
    
    let html = '';
    listaAgenda.forEach(d => {
        
        const nomeMostrado = d.nome_responsavel || d.nome_usuario_conta || d.nome_usuario || "Usuário";

        html += `<tr>
            <td>${Helpers.escaparHTML(d.nome_sala)}</td>
            <td><strong>${Helpers.escaparHTML(nomeMostrado)}</strong></td>
            <td>${d.cpf || '-'}</td>
            <td>${d.telefone || '-'}</td>
            <td>${Helpers.formatarData(d.data_inicio)}</td>
            <td>${Helpers.formatarData(d.data_fim)}</td>
            <td><span class="status ${d.status_reserva}">${d.status_reserva.toUpperCase()}</span></td>
        </tr>`;
    });
    tbody.innerHTML = html;
}
async function carregarMinhasReservas(idUsuario) {
    const container = document.getElementById('containerMinhasReservas');
    try {
        const res = await api.request('/minhas-reservas'); 
        const reservas = await res.json();
        if (reservas.length === 0) { container.innerHTML = '<p>Vazio.</p>'; return; }
        let html = '';
        reservas.forEach(r => {
            const diff = (new Date(r.data_inicio) - new Date()) / 36e5;
            let botoes = (r.status_reserva !== 'cancelada' && diff > 24) ? `<div style="display:flex; gap:10px; margin-top:10px;"><button class="btn-sm btn-edit" onclick="abrirModalEdicao(${r.id}, '${Helpers.escaparParaJS(r.nome_sala)}', '${r.data_inicio}', '${r.data_fim}')">Editar</button><button class="btn-sm btn-delete" onclick="cancelarReserva(${r.id})">Cancelar</button></div>` : '';
            html += `<div class="card-sala" style="border-left: 5px solid ${r.status_reserva==='cancelada'?'red':'orange'}"><div class="card-info"><h4>${Helpers.escaparHTML(r.nome_sala)}</h4><p>${Helpers.formatarData(r.data_inicio)}</p><p>Status: ${r.status_reserva}</p>${botoes}</div></div>`;
        });
        container.innerHTML = html;
    } catch(e) {}
}

// --- GLOBAIS UI ---
window.abrirModal = (id, nome, preco) => {
    document.getElementById('tituloModal').innerText = "Reservar: " + nome;
    document.getElementById('idSalaSelecionada').value = id;
    document.getElementById('salaPrecoPorHora').value = preco;
    document.getElementById('modalReserva').classList.remove('hidden');
    document.getElementById('idReservaEdicao').value = '';
    const hoje = new Date(); hoje.setMinutes(hoje.getMinutes() - hoje.getTimezoneOffset());
    document.getElementById('reservaData').value = '';
    document.getElementById('reservaData').min = hoje.toISOString().split('T')[0];
    document.getElementById('valorTotal').innerText = 'R$ 0,00';
};

window.abrirModalEdicao = function (idReserva, nomeSala, inicioIso, fimIso) {
    document.getElementById('tituloModal').innerText = "Editar: " + nomeSala;
    document.getElementById('idReservaEdicao').value = idReserva;
    document.getElementById('modalReserva').classList.remove('hidden');
    const dtInicio = new Date(inicioIso); dtInicio.setMinutes(dtInicio.getMinutes() - dtInicio.getTimezoneOffset());
    const dtFim = new Date(fimIso); dtFim.setMinutes(dtFim.getMinutes() - dtFim.getTimezoneOffset());
    document.getElementById('reservaData').value = dtInicio.toISOString().split('T')[0];
    document.getElementById('reservaHoraInicio').value = dtInicio.toISOString().split('T')[1].slice(0,5);
    document.getElementById('reservaHoraFim').value = dtFim.toISOString().split('T')[1].slice(0,5);
    window.calcularValorTotal();
};

window.fecharModal = () => document.getElementById('modalReserva').classList.add('hidden');
window.abrirModalSala = () => { document.getElementById('formSala').reset(); document.getElementById('salaId').value = ''; document.getElementById('tituloModalSala').innerText = "Nova Sala"; document.getElementById('modalSala').classList.remove('hidden'); };
window.abrirModalSalaEditar = (id, nome, desc, cap, preco, status) => { document.getElementById('salaId').value = id; document.getElementById('salaNome').value = nome; document.getElementById('salaDescricao').value = desc; document.getElementById('salaCapacidade').value = cap; document.getElementById('salaPreco').value = preco; document.getElementById('salaStatus').value = status; document.getElementById('tituloModalSala').innerText = "Editar Sala"; document.getElementById('modalSala').classList.remove('hidden'); };
window.fecharModalSala = () => document.getElementById('modalSala').classList.add('hidden');

window.abrirModalDetalhes = function(evento) {
    const modal = document.getElementById('modalDetalhes');
    
    const nomeReal = evento.nome_responsavel || evento.nome_usuario_conta || evento.nome_usuario || "Usuário";
    document.getElementById('detalheNome').innerText = nomeReal;
    
    document.getElementById('detalheCPF').innerText = evento.cpf || '-';
    document.getElementById('detalheTelefone').innerText = evento.telefone || '-';
    document.getElementById('detalheSala').innerText = evento.nome_sala;
    
    const dataObj = new Date(evento.data_inicio);
    document.getElementById('detalheData').innerText = dataObj.toLocaleDateString('pt-BR');
    
    const horaInicio = evento.data_inicio.split('T')[1].slice(0,5);
    const horaFim = evento.data_fim.split('T')[1].slice(0,5);
    document.getElementById('detalheHorario').innerText = `${horaInicio} às ${horaFim}`;
    
    const elStatus = document.getElementById('detalheStatus');
    elStatus.innerText = evento.status_reserva.toUpperCase();
    
    elStatus.classList.remove('text-success', 'text-error');
    if (evento.status_reserva === 'confirmada') elStatus.classList.add('text-success');
    else elStatus.classList.add('text-error');

    modal.classList.remove('hidden');
};

window.fecharModalDetalhes = function() {
    document.getElementById('modalDetalhes').classList.add('hidden');
};

// --- AÇÕES ---
window.calcularValorTotal = () => {
    const elData = document.getElementById('reservaData').value;
    const elInicio = document.getElementById('reservaHoraInicio').value;
    const elFim = document.getElementById('reservaHoraFim').value;
    const preco = parseFloat(document.getElementById('salaPrecoPorHora').value) || 0;
    if (!elData || !elInicio || !elFim) return;
    const inicio = new Date(`${elData}T${elInicio}`), fim = new Date(`${elData}T${elFim}`);
    if (fim <= inicio) { document.getElementById('valorTotal').innerText = "R$ 0,00"; return; }
    const total = ((fim - inicio) / 36e5) * preco;
    document.getElementById('valorTotal').innerText = total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

async function processarReserva() {
    const elIdReserva = document.getElementById('idReservaEdicao').value;
    
    // Verifica se tem nome extra
    const nomeExtra = document.getElementById('checkOutro').checked 
                      ? document.getElementById('nomeResponsavel').value 
                      : '';

    const dados = {
        id_sala: document.getElementById('idSalaSelecionada').value,
        data_inicio: `${document.getElementById('reservaData').value}T${document.getElementById('reservaHoraInicio').value}`,
        data_fim: `${document.getElementById('reservaData').value}T${document.getElementById('reservaHoraFim').value}`,
        cpf: document.getElementById('reservaCPF').value,
        telefone: document.getElementById('reservaTelefone').value,
        nome_responsavel: nomeExtra 
    };

    const url = elIdReserva ? `/reservas/${elIdReserva}` : '/reservas';
    const method = elIdReserva ? 'PUT' : 'POST';

    try {
        const res = await api.request(url, { method: method, body: JSON.stringify(dados) });
        const json = await res.json();
        if (res.ok) { 
            Toast.show("Sucesso!", 'success'); 
            window.fecharModal(); 
            // Reseta o campo extra
            document.getElementById('checkOutro').checked = false;
            toggleNomeExtra();
            
            if(!document.getElementById('viewReservas').classList.contains('hidden')) { 
                const u = JSON.parse(localStorage.getItem('usuarioLogado')); 
                carregarMinhasReservas(u.id); 
            } 
        }
        else Toast.show(json.erro, 'error');
    } catch (e) { Toast.show("Erro.", 'error'); }
}

window.toggleNomeExtra = function() {
    const check = document.getElementById('checkOutro');
    const input = document.getElementById('nomeResponsavel');
    if (check.checked) {
        input.classList.remove('hidden');
        input.focus();
    } else {
        input.classList.add('hidden');
        input.value = ''; // Limpa se desmarcar
    }
};

window.cancelarReserva = async function (id) {
    if (!confirm("Confirmar cancelamento?")) return;
    try {
        const res = await api.request(`/reservas/${id}`, { method: 'DELETE' });
        if (res.ok) { Toast.show("Cancelado!", 'success'); const u = JSON.parse(localStorage.getItem('usuarioLogado')); carregarMinhasReservas(u.id); }
        else { const j = await res.json(); Toast.show(j.erro, 'error'); }
    } catch (e) { Toast.show("Erro.", 'error'); }
};

window.salvarSala = async function () {
    const id = document.getElementById('salaId').value;
    const btn = document.querySelector('#formSala button');
    btn.innerText = "Enviando..."; btn.disabled = true;
    const formData = new FormData();
    formData.append('nome', document.getElementById('salaNome').value);
    formData.append('descricao', document.getElementById('salaDescricao').value);
    formData.append('capacidade', document.getElementById('salaCapacidade').value);
    formData.append('preco_hora', document.getElementById('salaPreco').value);
    formData.append('status_sala', document.getElementById('salaStatus').value);
    const file = document.getElementById('salaFoto');
    if (file.files.length > 0) formData.append('foto', file.files[0]);

    try {
        const res = await api.request(id ? `/salas/${id}` : '/salas', { method: id ? 'PUT' : 'POST', body: formData });
        const json = await res.json();
        if (res.ok) { Toast.show("Salvo!", 'success'); window.fecharModalSala(); carregarSalas(true); }
        else Toast.show(json.erro, 'error');
    } catch (e) { Toast.show("Erro.", 'error'); }
    finally { btn.innerText = "Salvar"; btn.disabled = false; }
};

window.deletarSala = async (id) => {
    if(!confirm("Excluir?")) return;
    try {
        const res = await api.request(`/salas/${id}`, { method: 'DELETE' });
        if (res.ok) { Toast.show("Excluído!", 'success'); carregarSalas(true); }
        else Toast.show("Erro ao excluir", 'error');
    } catch(e){ Toast.show("Erro.", 'error'); }
};

// Login/Cadastro
function initLogin() {
    const form = document.getElementById('formLogin');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const senha = document.getElementById('senha').value;
        try {
            const res = await fetch('/login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({email, senha})});
            const d = await res.json();
            if (res.ok) { localStorage.setItem('tokenCaju', d.token); localStorage.setItem('usuarioLogado', JSON.stringify(d.usuario)); window.location.href='dashboard.html'; }
            else Toast.show(d.erro, 'error');
        } catch(e) { Toast.show("Erro conexão", 'error'); }
    });
}

function initCadastro() {
    const form = document.getElementById('formCadastro');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nome = document.getElementById('nome').value;
        const email = document.getElementById('email').value;
        const senha = document.getElementById('senha').value;
        const conf = document.getElementById('confirmaSenha').value;
        if(senha !== conf) { Toast.show("Senhas diferentes", 'error'); return; }
        try {
            const res = await fetch('/cadastro', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({nome, email, senha})});
            if(res.ok) { Toast.show("Cadastrado!", 'success'); window.location.href='login.html'; }
            else { const d = await res.json(); Toast.show(d.erro, 'error'); }
        } catch(e) { Toast.show("Erro conexão", 'error'); }
    });
}

function aplicarMascaras() {
    const inputsCPF = document.querySelectorAll('#reservaCPF');
    inputsCPF.forEach(i => i.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g,"").replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4"); }));
    const inputsTel = document.querySelectorAll('#reservaTelefone');
    inputsTel.forEach(i => i.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g,"").replace(/^(\d{2})(\d{5})(\d{4}).*/, "($1) $2-$3"); }));
}

function bloquearDatasEHorariosPassados() {
    const elData = document.getElementById('reservaData');
    if(!elData) return;
    const agora = new Date(); agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
    elData.min = agora.toISOString().split('T')[0];
}