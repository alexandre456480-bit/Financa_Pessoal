// Utilitário de formatação de valores
function formatCurrency(val) {
    return 'R$ ' + parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatNumber(val) {
    return parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

const invData = JSON.parse(localStorage.getItem('invData') || '[]');

function calculateKPIs() {
    let totalInvestido = 0;
    let ganhoTotal = 0;
    let prevTotalInvestido = 0;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    invData.forEach(item => {
        const qtd = parseFloat(item.qtd) || 0;
        const buy = parseFloat(item.buy) || 0;
        const curr = parseFloat(item.curr) || 0;

        const valorInvestido = qtd * buy;
        const valorAtual = qtd * curr;

        totalInvestido += valorAtual; // Ou valor investido bruto? Depende, mas o total final costuma ser o "Valor Atual"
        ganhoTotal += (valorAtual - valorInvestido);

        const dateObj = new Date(item.data + 'T00:00:00');
        const m = dateObj.getMonth();
        const y = dateObj.getFullYear();

        // Verifica se investiu mes passado para ver o crescimento (Simplificado: assumo se foi até antes desse mes)
        if (y < currentYear || (y === currentYear && m < currentMonth)) {
            prevTotalInvestido += valorAtual; // Isso é uma contagem bruta.
        }
    });

    // Atualiza Total Investido
    document.getElementById('kpi-inv-total').innerText = formatCurrency(totalInvestido);

    // Crescimento Total Investido
    const diff = totalInvestido - prevTotalInvestido;
    const invGrowth = document.getElementById('kpi-inv-growths');
    invGrowth.innerHTML = `<i class="ph ${diff >= 0 ? 'ph-trend-up' : 'ph-trend-down'}"></i><span>${diff >= 0 ? '+' : ''}${formatNumber(diff)}</span>`;
    invGrowth.className = `flex items-center space-x-1 px-4 py-2 bg-${diff >= 0 ? 'secondary-1' : 'error-1'}/20 text-${diff >= 0 ? 'secondary-1' : 'error-1'} rounded-full text-sm font-bold shadow-[0_0_10px_rgba(0,255,178,0.3)]`;

    // Atualiza Ganho Total
    document.getElementById('kpi-inv-ganho').innerText = formatCurrency(ganhoTotal);

    // Calcula Porcentagem do ganho sob total original
    const brutoComprado = totalInvestido - ganhoTotal; // Original
    let perc = 0;
    if (brutoComprado > 0) perc = (ganhoTotal / brutoComprado) * 100;

    const kpiPerc = document.getElementById('kpi-inv-perc');
    kpiPerc.innerHTML = `<i class="ph ${perc >= 0 ? 'ph-trend-up' : 'ph-trend-down'}"></i><span>${perc >= 0 ? '+' : ''}${formatNumber(perc)}%</span>`;
    kpiPerc.className = `flex items-center space-x-1 px-4 py-2 bg-${perc >= 0 ? 'primary-1' : 'error-1'}/20 text-${perc >= 0 ? 'primary-1' : 'error-1'} rounded-full text-sm font-bold`;

    const progBar = document.getElementById('kpi-inv-bar');
    if (perc < 0) {
        progBar.classList.replace('from-primary-1', 'from-error-1');
        progBar.classList.replace('to-primary-3', 'to-error-1');
    }
}

let chartBarInst = null;
function renderBarChart() {
    if (!chartBarInst) chartBarInst = echarts.init(document.getElementById('chart-bar-inv'));

    // Agrupa por Tipo (Investimento x Valor Atual)
    const catMap = {};
    invData.forEach(i => {
        const valAtual = (parseFloat(i.qtd) || 0) * (parseFloat(i.curr) || 0);
        const tipo = i.tipo || 'Outros';
        if (!catMap[tipo]) catMap[tipo] = 0;
        catMap[tipo] += valAtual;
    });

    const axisData = Object.keys(catMap);
    const seriesData = Object.values(catMap);

    const option = {
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            backgroundColor: 'rgba(11, 11, 11, 0.9)',
            borderColor: 'rgba(0, 255, 178, 0.5)',
            textStyle: { color: '#fff' },
            valueFormatter: (v) => formatCurrency(v)
        },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: [
            {
                type: 'category', data: axisData,
                axisLabel: { color: '#6B6B6B' },
                axisTick: { alignWithLabel: true }
            }
        ],
        yAxis: [
            {
                type: 'value',
                axisLabel: { color: '#6B6B6B', formatter: (v) => formatNumber(v) },
                splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } }
            }
        ],
        series: [
            {
                name: 'Valor Atualizado', type: 'bar', barWidth: '40%',
                data: seriesData,
                itemStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: '#00FFB2' },
                        { offset: 1, color: '#007F5F' }
                    ]),
                    borderRadius: [10, 10, 0, 0]
                }
            }
        ]
    };
    chartBarInst.setOption(option);
}

let chartFunnelRVInst = null;
let chartFunnelRFInst = null;

function renderFunnelCharts() {
    if (!chartFunnelRVInst) chartFunnelRVInst = echarts.init(document.getElementById('chart-funnel-rv'));
    if (!chartFunnelRFInst) chartFunnelRFInst = echarts.init(document.getElementById('chart-funnel-rf'));

    const rvG = {}, rfG = {};
    const rvTypes = ['Ações', 'FIIs', 'Cripto'];
    // Outros vao pra RF a menos q configurado

    invData.forEach(i => {
        const valAtual = (parseFloat(i.qtd) || 0) * (parseFloat(i.curr) || 0);
        const isRV = rvTypes.includes(i.tipo);
        const target = isRV ? rvG : rfG;
        const nome = i.nome || 'Ativo';
        if (!target[nome]) target[nome] = 0;
        target[nome] += valAtual;
    });

    const buildFunnelData = (agg) => {
        return Object.keys(agg).map(k => ({ name: k, value: agg[k] }))
            .sort((a, b) => b.value - a.value).slice(0, 10);
    };

    const dRV = buildFunnelData(rvG);
    const dRF = buildFunnelData(rfG);

    const commonOption = (data, isRV) => ({
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(11, 11, 11, 0.9)',
            borderColor: isRV ? 'rgba(0, 255, 178, 0.5)' : 'rgba(255, 122, 0, 0.5)',
            textStyle: { color: '#fff' },
            formatter: "{b} : " + "{c}"
        },
        series: [
            {
                type: 'funnel', left: '10%', top: 20, bottom: 20, width: '80%',
                minSize: '5%', maxSize: '100%', gap: 2,
                label: { show: true, position: 'inside', fontSize: 10, color: '#fff' },
                itemStyle: { borderColor: '#111111', borderWidth: 2 },
                color: isRV ? ['#00FFB2', '#00C896', '#007F5F', '#005942'] : ['#FF7A00', '#FF8C2A', '#FF9F3F', '#7A3E00'],
                data: data.map(i => ({ ...i, tooltip: { formatter: `${i.name}<br/>${formatCurrency(i.value)}` } }))
            }
        ]
    });

    chartFunnelRVInst.setOption(commonOption(dRV, true));
    chartFunnelRFInst.setOption(commonOption(dRF, false));
}

document.addEventListener('DOMContentLoaded', () => {
    calculateKPIs();
    renderBarChart();
    renderFunnelCharts();

    window.addEventListener('resize', () => {
        chartBarInst?.resize();
        chartFunnelRVInst?.resize();
        chartFunnelRFInst?.resize();
    });
});
