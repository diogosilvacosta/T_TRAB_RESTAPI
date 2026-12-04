// JS para operações CRUD com Fetch API

// Em local (localhost ou 127.0.0.1) usa o JSON-server; online usa a API real no Render
const EM_LOCAL = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_BASE = EM_LOCAL
  ? `http://${window.location.hostname}:3000`
  : 'https://sir-restapi-at1.onrender.com/api';

// Elementos do DOM
const form = document.getElementById('aluno-form');
const formTitle = document.getElementById('form-title');
const inputId = document.getElementById('aluno-id');
const inputNome = document.getElementById('nome');
const inputApelido = document.getElementById('apelido');
const selectCurso = document.getElementById('idCurso');
const selectAno = document.getElementById('anoCurricular');
const inputIdade = document.getElementById('idade');
const btnSubmit = document.getElementById('btn-submit');
const btnCancel = document.getElementById('btn-cancel');
const tbody = document.getElementById('tbody-alunos');
const filtroCurso = document.getElementById('filtro-curso');
const contador = document.getElementById('contador');

let cursos = [];
let alunos = [];

// O JSON-server usa "id" e o MongoDB usa "_id"
function idDe(aluno) {
  return aluno._id || aluno.id;
}

// fetch que lança erro quando a resposta não é 2xx e devolve o JSON
async function pedido(caminho, opcoes = {}) {
  const resp = await fetch(`${API_BASE}${caminho}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opcoes
  });
  const dados = await resp.json().catch(() => null);
  if (!resp.ok) throw new Error(dados?.error || `Erro ${resp.status}`);
  return dados;
}

// Linha única na tabela com uma mensagem (a carregar, erro, lista vazia)
function mostrarMensagem(texto) {
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = 5;
  td.className = 'loading';
  td.textContent = texto;
  tr.appendChild(td);
  tbody.replaceChildren(tr);
}

// Cria uma célula; o texto entra com textContent para não executar HTML vindo da API
function celula(texto, rotulo) {
  const td = document.createElement('td');
  if (rotulo) td.dataset.label = rotulo; // usado no telemóvel para mostrar o nome do campo
  td.textContent = texto;
  return td;
}

// Carregar cursos no select do formulário e no filtro
async function carregarCursos() {
  try {
    cursos = await pedido('/cursos');
    cursos.forEach(curso => {
      selectCurso.appendChild(new Option(curso.nomeDoCurso, curso.id));
      filtroCurso.appendChild(new Option(curso.nomeDoCurso, curso.id));
    });
  } catch (err) {
    console.error('Erro ao carregar cursos:', err);
  }
}

// Nome do curso a partir do id
function nomeCurso(idCurso) {
  const curso = cursos.find(c => c.id == idCurso);
  return curso ? curso.nomeDoCurso : 'Desconhecido';
}

// Buscar os alunos à API (GET)
async function carregarAlunos() {
  mostrarMensagem('A carregar alunos...');

  // O Render gratuito adormece o servidor; o primeiro pedido pode demorar
  const aviso = setTimeout(() => {
    mostrarMensagem('A API está a arrancar, pode demorar até um minuto...');
  }, 4000);

  try {
    alunos = await pedido('/alunos');
    mostrarAlunos();
  } catch (err) {
    mostrarMensagem('Erro ao carregar alunos.');
    console.error(err);
  } finally {
    clearTimeout(aviso);
  }
}

// Mostrar os alunos na tabela (só os do curso escolhido no filtro)
function mostrarAlunos() {
  const curso = filtroCurso.value;
  const lista = curso ? alunos.filter(a => a.idCurso == curso) : alunos;

  contador.textContent = `(${lista.length})`;

  if (lista.length === 0) {
    mostrarMensagem(curso ? 'Nenhum aluno neste curso.' : 'Ainda não há alunos.');
    return;
  }

  const linhas = lista.map(aluno => {
    const tr = document.createElement('tr');

    // Aluno: "avatar" com as iniciais (ex.: Joana Silva -> JS) e nome completo
    const tdAluno = document.createElement('td');
    tdAluno.className = 'col-aluno';
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.textContent = `${aluno.nome[0] ?? ''}${aluno.apelido[0] ?? ''}`.toUpperCase();
    const nome = document.createElement('span');
    nome.className = 'nome';
    nome.textContent = `${aluno.nome} ${aluno.apelido}`;
    tdAluno.append(avatar, nome);

    // Curso: etiqueta com cor por curso
    const tdCurso = celula('', 'Curso');
    const badge = document.createElement('span');
    badge.className = `badge curso-${Number(aluno.idCurso)}`;
    badge.textContent = nomeCurso(aluno.idCurso);
    tdCurso.appendChild(badge);

    // Ações: o id fica na linha e o clique é tratado em tbody (delegação de eventos)
    const tdAcoes = document.createElement('td');
    tdAcoes.className = 'acoes';
    tdAcoes.innerHTML = `
      <button type="button" class="btn-edit" data-acao="editar">Editar</button>
      <button type="button" class="btn-delete" data-acao="apagar">Apagar</button>
    `;
    tr.dataset.id = idDe(aluno);

    tr.append(
      tdAluno,
      tdCurso,
      celula(`${aluno.anoCurricular}º ano`, 'Ano'),
      celula(aluno.idade ? `${aluno.idade} anos` : '-', 'Idade'),
      tdAcoes
    );
    return tr;
  });

  tbody.replaceChildren(...linhas);
}

// Adicionar aluno (POST)
function adicionarAluno(dados) {
  return pedido('/alunos', { method: 'POST', body: JSON.stringify(dados) });
}

// Atualizar aluno (PUT - envia o aluno completo)
function atualizarAluno(id, dados) {
  return pedido(`/alunos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

// Apagar aluno (DELETE)
async function apagarAluno(id) {
  if (!confirm('Tem a certeza que deseja apagar este aluno?')) return;
  try {
    await pedido(`/alunos/${id}`, { method: 'DELETE' });
    if (inputId.value === id) resetarForm();
    carregarAlunos();
  } catch (err) {
    alert(`Erro ao apagar aluno: ${err.message}`);
    console.error(err);
  }
}

// Preencher o formulário para editar (GET por id)
async function editarAluno(id) {
  try {
    const aluno = await pedido(`/alunos/${id}`);
    inputId.value = idDe(aluno);
    inputNome.value = aluno.nome;
    inputApelido.value = aluno.apelido;
    selectCurso.value = aluno.idCurso;
    selectAno.value = aluno.anoCurricular;
    inputIdade.value = aluno.idade ?? '';
    formTitle.textContent = 'Editar Aluno';
    btnSubmit.textContent = 'Guardar';
    btnCancel.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    inputNome.focus({ preventScroll: true });
  } catch (err) {
    alert(`Erro ao carregar dados do aluno: ${err.message}`);
    console.error(err);
  }
}

// Limpar o formulário
function resetarForm() {
  form.reset();
  inputId.value = '';
  formTitle.textContent = 'Adicionar Aluno';
  btnSubmit.textContent = 'Adicionar';
  btnCancel.hidden = true;
}

// Submeter o formulário (adicionar ou editar)
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const dados = {
    nome: inputNome.value.trim(),
    apelido: inputApelido.value.trim(),
    idCurso: Number(selectCurso.value),
    anoCurricular: Number(selectAno.value),
    idade: Number(inputIdade.value) || undefined
  };

  btnSubmit.disabled = true; // evita submeter duas vezes
  try {
    if (inputId.value) {
      await atualizarAluno(inputId.value, dados);
    } else {
      await adicionarAluno(dados);
    }
    resetarForm();
    carregarAlunos();
  } catch (err) {
    alert(`Erro ao guardar aluno: ${err.message}`);
    console.error(err);
  } finally {
    btnSubmit.disabled = false;
  }
});

// Botões Editar/Apagar de todas as linhas (um só listener na tabela)
tbody.addEventListener('click', (e) => {
  const botao = e.target.closest('button[data-acao]');
  if (!botao) return;
  const id = botao.closest('tr').dataset.id;
  if (botao.dataset.acao === 'editar') editarAluno(id);
  if (botao.dataset.acao === 'apagar') apagarAluno(id);
});

btnCancel.addEventListener('click', resetarForm);

// Quando se muda o curso no filtro, volta a mostrar a lista
filtroCurso.addEventListener('change', mostrarAlunos);

// Iniciar
carregarCursos().then(carregarAlunos);
