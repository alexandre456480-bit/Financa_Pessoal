// Form Category logic
const finTypeRadios = document.querySelectorAll('input[name="fin-type"]');
const finCatSelect = document.getElementById('fin-cat');

const categoriasDespesa = ['Transporte', 'Alimentação', 'Saídas', 'Compras', 'Outras Despesas'];
const categoriasReceita = ['Salário', 'Mesada', 'Investimentos', 'Outras Receitas'];

function updateFinCategories() {
    finCatSelect.innerHTML = '';
    const isReceita = document.querySelector('input[name="fin-type"]:checked').value === 'Receita';
    const catList = isReceita ? categoriasReceita : categoriasDespesa;

    catList.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        finCatSelect.appendChild(option);
    });
}
finTypeRadios.forEach(r => r.addEventListener('change', updateFinCategories));
updateFinCategories();

// Tab Switcher
const tabFin = document.getElementById('tab-fin');
const tabInv = document.getElementById('tab-inv');
const formFin = document.getElementById('form-fin');
const formInv = document.getElementById('form-inv');

tabFin.addEventListener('click', (e) => {
    e.preventDefault();
    tabFin.classList.replace('text-gray-400', 'text-primary-1');
    tabFin.classList.replace('border-transparent', 'border-primary-1');
    tabInv.classList.replace('text-primary-1', 'text-gray-400');
    tabInv.classList.replace('border-primary-1', 'border-transparent');

    formFin.classList.remove('hidden');
    formInv.classList.add('hidden');
});

tabInv.addEventListener('click', (e) => {
    e.preventDefault();
    tabInv.classList.replace('text-gray-400', 'text-primary-1');
    tabInv.classList.replace('border-transparent', 'border-primary-1');
    tabFin.classList.replace('text-primary-1', 'text-gray-400');
    tabFin.classList.replace('border-primary-1', 'border-transparent');

    formInv.classList.remove('hidden');
    formFin.classList.add('hidden');
});

// Form Submissions and Animations
const successOverlay = document.getElementById('success-overlay');

function triggerSuccessAnimation(btn) {
    const icon = btn.querySelector('.btn-icon');
    const text = btn.querySelector('.btn-text');

    text.classList.add('hidden');
    icon.classList.remove('hidden');

    setTimeout(() => {
        successOverlay.classList.remove('hidden');
        setTimeout(() => {
            successOverlay.classList.remove('opacity-0', 'scale-95');
            successOverlay.classList.add('opacity-100', 'scale-100');
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#FF7A00', '#00FFB2']
            });
        }, 50);
    }, 300);

    setTimeout(() => {
        successOverlay.classList.remove('opacity-100', 'scale-100');
        successOverlay.classList.add('opacity-0', 'scale-95');
        setTimeout(() => {
            successOverlay.classList.add('hidden');
            text.classList.remove('hidden');
            icon.classList.add('hidden');
        }, 300);
    }, 2500);
}

document.getElementById('form-fin').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
        id: Date.now().toString(),
        type: document.querySelector('input[name="fin-type"]:checked').value,
        data: document.getElementById('fin-date').value,
        categoria: document.getElementById('fin-cat').value,
        detalhe: document.getElementById('fin-detail').value,
        descricao: document.getElementById('fin-desc').value,
        valor: document.getElementById('fin-val').value
    };

    let finData = JSON.parse(localStorage.getItem('finData') || '[]');
    finData.push(data);
    localStorage.setItem('finData', JSON.stringify(finData));

    triggerSuccessAnimation(e.target.querySelector('.submit-btn'));
    e.target.reset();
    updateFinCategories();
});

document.getElementById('form-inv').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {
        id: Date.now().toString(),
        tipo: document.getElementById('inv-type').value,
        data: document.getElementById('inv-date').value,
        nome: document.getElementById('inv-name').value,
        qtd: document.getElementById('inv-qtd').value,
        buy: document.getElementById('inv-buy').value,
        curr: document.getElementById('inv-curr').value
    };

    let invData = JSON.parse(localStorage.getItem('invData') || '[]');
    invData.push(data);
    localStorage.setItem('invData', JSON.stringify(invData));

    triggerSuccessAnimation(e.target.querySelector('.submit-btn'));
    e.target.reset();
});
