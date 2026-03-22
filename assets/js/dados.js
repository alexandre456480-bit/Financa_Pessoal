const tabDataFin = document.getElementById('tab-data-fin');
const tabDataInv = document.getElementById('tab-data-inv');
const viewFin = document.getElementById('view-fin');
const viewInv = document.getElementById('view-inv');

const tbodyFin = document.getElementById('tbody-fin');
const tbodyInv = document.getElementById('tbody-inv');
const emptyFin = document.getElementById('empty-fin');
const emptyInv = document.getElementById('empty-inv');

// Switch Tabs
tabDataFin.addEventListener('click', () => {
    tabDataFin.classList.replace('text-gray-400', 'text-primary-1');
    tabDataFin.classList.replace('border-transparent', 'border-primary-1');
    tabDataInv.classList.replace('text-primary-1', 'text-gray-400');
    tabDataInv.classList.replace('border-primary-1', 'border-transparent');

    viewFin.classList.remove('hidden');
    viewInv.classList.add('hidden');
    renderFinData();
});

tabDataInv.addEventListener('click', () => {
    tabDataInv.classList.replace('text-gray-400', 'text-primary-1');
    tabDataInv.classList.replace('border-transparent', 'border-primary-1');
    tabDataFin.classList.replace('text-primary-1', 'text-gray-400');
    tabDataFin.classList.replace('border-primary-1', 'border-transparent');

    viewInv.classList.remove('hidden');
    viewFin.classList.add('hidden');
    renderInvData();
});

function deleteFin(id) {
    let raw = JSON.parse(localStorage.getItem('finData') || '[]');
    raw = raw.filter(i => i.id !== id.toString());
    localStorage.setItem('finData', JSON.stringify(raw));
    renderFinData();
}

function deleteInv(id) {
    let raw = JSON.parse(localStorage.getItem('invData') || '[]');
    raw = raw.filter(i => i.id !== id.toString());
    localStorage.setItem('invData', JSON.stringify(raw));
    renderInvData();
}

function renderFinData() {
    const raw = JSON.parse(localStorage.getItem('finData') || '[]');
    tbodyFin.innerHTML = '';
    if (raw.length === 0) {
        emptyFin.classList.remove('hidden');
        return;
    }
    emptyFin.classList.add('hidden');

    raw.sort((a, b) => new Date(b.data) - new Date(a.data)).forEach((item) => {
        const tr = document.createElement('tr');
        tr.className = "border-b border-white/5 hover:bg-white/5 transition-colors group";

        const isReceita = item.type === 'Receita';
        const valColor = isReceita ? 'text-success-1' : 'text-error-1';
        const valPrefix = isReceita ? '+' : '-';
        const valFormat = parseFloat(item.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        tr.innerHTML = `
            <td class="p-4 whitespace-nowrap text-gray-300">
                ${new Date(item.data + 'T00:00:00').toLocaleDateString('pt-BR')}
            </td>
            <td class="p-4">
                <span class="px-2 py-1 rounded-full text-xs font-semibold ${isReceita ? 'bg-success-1/20 text-success-1' : 'bg-error-1/20 text-error-1'}">
                    ${item.type}
                </span>
            </td>
            <td class="p-4 text-gray-300">${item.categoria}</td>
            <td class="p-4 text-gray-400">${item.detalhe || '-'}</td>
            <td class="p-4 font-medium text-white max-w-[200px] truncate" title="${item.descricao}">${item.descricao}</td>
            <td class="p-4 text-right font-bold ${valColor}">${valPrefix} ${valFormat}</td>
            <td class="p-4 text-center">
                <button onclick="deleteFin('${item.id}')" class="text-gray-400 hover:text-error-1 hover:scale-110 transition-transform" title="Excluir">
                    <i class="ph ph-trash text-xl drop-shadow-[0_0_8px_rgba(255,77,77,0)] group-hover:drop-shadow-[0_0_8px_rgba(255,77,77,0.5)]"></i>
                </button>
            </td>
        `;
        tbodyFin.appendChild(tr);
    });
}

function renderInvData() {
    const raw = JSON.parse(localStorage.getItem('invData') || '[]');
    tbodyInv.innerHTML = '';
    if (raw.length === 0) {
        emptyInv.classList.remove('hidden');
        return;
    }
    emptyInv.classList.add('hidden');

    raw.sort((a, b) => new Date(b.data) - new Date(a.data)).forEach((item) => {
        const tr = document.createElement('tr');
        tr.className = "border-b border-white/5 hover:bg-white/5 transition-colors group";

        const bPrice = parseFloat(item.buy);
        const cPrice = parseFloat(item.curr);
        const diff = cPrice - bPrice;
        const diffPerc = ((diff / bPrice) * 100).toFixed(2);
        const isUp = diff >= 0;

        const diffColor = isUp ? 'text-success-1' : 'text-error-1';
        const diffIcon = isUp ? 'ph-trend-up' : 'ph-trend-down';

        const bFormat = bPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        const cFormat = cPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        tr.innerHTML = `
            <td class="p-4 whitespace-nowrap text-gray-300">
                ${new Date(item.data + 'T00:00:00').toLocaleDateString('pt-BR')}
            </td>
            <td class="p-4 text-gray-300">${item.tipo}</td>
            <td class="p-4 font-bold text-white uppercase">${item.nome}</td>
            <td class="p-4 text-right text-gray-300">${item.qtd}</td>
            <td class="p-4 text-right text-gray-400">${bFormat}</td>
            <td class="p-4 text-right font-semibold text-white group-hover:bg-white/5 relative">
                ${cFormat}
                <div class="text-xs ${diffColor} flex items-center justify-end mt-1">
                    <i class="ph ${diffIcon} mr-1"></i> ${diffPerc}%
                </div>
            </td>
            <td class="p-4 text-center">
                <button onclick="deleteInv('${item.id}')" class="text-gray-400 hover:text-error-1 hover:scale-110 transition-transform" title="Excluir">
                    <i class="ph ph-trash text-xl drop-shadow-[0_0_8px_rgba(255,77,77,0)] group-hover:drop-shadow-[0_0_8px_rgba(255,77,77,0.5)]"></i>
                </button>
            </td>
        `;
        tbodyInv.appendChild(tr);
    });
}

// Initial render
renderFinData();
renderInvData();

// EXPORT TO CSV
document.getElementById('btn-export').addEventListener('click', () => {
    const isFinActive = !viewFin.classList.contains('hidden');
    const dataKey = isFinActive ? 'finData' : 'invData';
    const raw = JSON.parse(localStorage.getItem(dataKey) || '[]');

    if (raw.length === 0) return alert('Nenhum dado para exportar.');

    const headers = Object.keys(raw[0]).join(',') + '\n';
    const rows = raw.map(obj => Object.values(obj).join(',')).join('\n');
    const csvStr = headers + rows;

    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `export_${dataKey}_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

// Basic import handling
document.getElementById('import-csv').addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
        const csv = event.target.result;
        // Basic parser (does not handle comma in values correctly for simplicity, just split)
        const lines = csv.split('\n');
        if (lines.length < 2) return;

        const headers = lines[0].split(',');
        const parsedData = [];

        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            const obj = {};
            const currentline = lines[i].split(',');
            for (let j = 0; j < headers.length; j++) {
                obj[headers[j].trim()] = currentline[j] ? currentline[j].trim() : '';
            }
            // Add custom ID if missing
            if (!obj.id) obj.id = Date.now().toString() + i;
            parsedData.push(obj);
        }

        const isFinActive = !viewFin.classList.contains('hidden');
        const dataKey = isFinActive ? 'finData' : 'invData';

        let existingData = JSON.parse(localStorage.getItem(dataKey) || '[]');
        existingData = existingData.concat(parsedData);
        localStorage.setItem(dataKey, JSON.stringify(existingData));

        if (isFinActive) renderFinData();
        else renderInvData();

        alert(`${parsedData.length} registros importados com sucesso!`);
        e.target.value = '';
    };
    reader.readAsText(file);
});
