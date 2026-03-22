// Utilitário de formatação de valores conforme as regras: 1 casa decimal e milhares com vírgula (estilo en-US)
function formatCurrency(val) {
    return 'R$ ' + parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatNumber(val) {
    return parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// Inicia dados globais
const finData = JSON.parse(localStorage.getItem('finData') || '[]');

// Common Theme colors for ECharts
const colorPalette = ['#FF7A00', '#00FFB2', '#FF9F3F', '#007F5F', '#FFB347', '#FF4D4D', '#B83333'];

// Calcula KPIs Baseados no mês atual vs anterior
function calculateKPIs() {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let totalRec = 0, totalDesp = 0;
    let currRec = 0, currDesp = 0;
    let prevRec = 0, prevDesp = 0;

    finData.forEach(item => {
        const val = parseFloat(item.valor) || 0;
        const dateObj = new Date(item.data + 'T00:00:00');
        const m = dateObj.getMonth();
        const y = dateObj.getFullYear();

        let isReceita = item.type === 'Receita';

        if (isReceita) totalRec += val;
        else totalDesp += val;

        if (y === currentYear && m === currentMonth) {
            if (isReceita) currRec += val;
            else currDesp += val;
        } else if (y === currentYear && m === currentMonth - 1 || (currentMonth === 0 && y === currentYear - 1 && m === 11)) {
            if (isReceita) prevRec += val;
            else prevDesp += val;
        }
    });

    const totalSaldo = totalRec - totalDesp;
    const currSaldo = currRec - currDesp;
    const prevSaldo = prevRec - prevDesp;

    const diffSaldo = currSaldo - prevSaldo;
    const diffRec = currRec - prevRec;
    const diffDesp = currDesp - prevDesp;

    document.getElementById('kpi-saldo').innerText = formatCurrency(totalSaldo);
    document.getElementById('kpi-receita').innerText = formatCurrency(totalRec);
    document.getElementById('kpi-despesa').innerText = formatCurrency(totalDesp);

    const saldoGrowth = document.getElementById('kpi-saldo-growth');
    saldoGrowth.innerHTML = `<i class="ph ${diffSaldo >= 0 ? 'ph-trend-up' : 'ph-trend-down'}"></i><span>${diffSaldo >= 0 ? '+' : ''}${formatNumber(diffSaldo)} do mês ant.</span>`;
    saldoGrowth.className = `flex items-center space-x-1 px-3 py-1 bg-${diffSaldo >= 0 ? 'success-1' : 'error-1'}/20 text-${diffSaldo >= 0 ? 'success-1' : 'error-1'} rounded-full text-xs font-bold`;

    const recGrowth = document.getElementById('kpi-receita-growth');
    recGrowth.innerHTML = `<i class="ph ${diffRec >= 0 ? 'ph-trend-up' : 'ph-trend-down'}"></i><span>${diffRec >= 0 ? '+' : ''}${formatNumber(diffRec)} do mês ant.</span>`;
    recGrowth.className = `flex items-center space-x-1 px-3 py-1 bg-${diffRec >= 0 ? 'success-1' : 'error-1'}/20 text-${diffRec >= 0 ? 'success-1' : 'error-1'} rounded-full text-xs font-bold`;

    const despGrowth = document.getElementById('kpi-despesa-growth');
    despGrowth.innerHTML = `<i class="ph ${diffDesp >= 0 ? 'ph-trend-up' : 'ph-trend-down'}"></i><span>${diffDesp >= 0 ? '+' : ''}${formatNumber(diffDesp)} do mês ant.</span>`;
    despGrowth.className = `flex items-center space-x-1 px-3 py-1 bg-${diffDesp >= 0 ? 'error-1' : 'success-1'}/20 text-${diffDesp >= 0 ? 'error-1' : 'success-1'} rounded-full text-xs font-bold`;
}

// Group Data for Area & Line Charts
function getAggregatedTimeData(filterRaw) {
    const mapAgg = {};
    finData.forEach(item => {
        const d = new Date(item.data + 'T00:00:00');
        let key = '';
        if (filterRaw === 'dias') key = d.toLocaleDateString('pt-BR');
        else if (filterRaw === 'semanas') {
            const first = d.getDate() - d.getDay();
            const week = new Date(d.setDate(first)).toLocaleDateString('pt-BR');
            key = 'Semana ' + week;
        }
        else if (filterRaw === 'meses') {
            const m = String(d.getMonth() + 1).padStart(2, '0');
            key = `${m}/${d.getFullYear()}`;
        }
        else if (filterRaw === 'anos') key = d.getFullYear().toString();

        if (!mapAgg[key]) mapAgg[key] = { rec: 0, desp: 0, saldo: 0 };
        const val = parseFloat(item.valor) || 0;
        if (item.type === 'Receita') {
            mapAgg[key].rec += val;
            mapAgg[key].saldo += val;
        } else {
            mapAgg[key].desp += val;
            mapAgg[key].saldo -= val;
        }
    });

    // Sort Keys by date roughly
    const sortedKeys = Object.keys(mapAgg).sort((a, b) => {
        if (filterRaw === 'anos') return parseInt(a) - parseInt(b);
        if (filterRaw === 'meses') {
            const [m1, y1] = a.split('/'); const [m2, y2] = b.split('/');
            return new Date(y1, m1 - 1) - new Date(y2, m2 - 1);
        }
        return 0; // Simple fallback
    });

    // Accumulate Saldo for line chart
    let runningSaldo = 0;
    const xAxis = [];
    const recData = [];
    const despData = [];
    const saldoData = [];

    sortedKeys.forEach(k => {
        xAxis.push(k);
        recData.push(mapAgg[k].rec);
        despData.push(mapAgg[k].desp);
        runningSaldo += mapAgg[k].saldo;
        saldoData.push(runningSaldo);
    });

    return { xAxis, recData, despData, saldoData };
}

// Render Area Chart (Receita x Despesa)
let chartAreaInst = null;
function renderAreaChart() {
    if (!chartAreaInst) chartAreaInst = echarts.init(document.getElementById('chart-area'));
    const filter = document.getElementById('filter-recdesp').value;
    const data = getAggregatedTimeData(filter);

    const option = {
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(11, 11, 11, 0.9)',
            borderColor: 'rgba(255, 122, 0, 0.5)',
            textStyle: { color: '#fff' },
            valueFormatter: (val) => formatCurrency(val)
        },
        legend: { data: ['Receita', 'Despesa'], textStyle: { color: '#A0A0A0' } },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: {
            type: 'category', boundaryGap: false, data: data.xAxis,
            axisLabel: { color: '#6B6B6B' }
        },
        yAxis: {
            type: 'value', axisLabel: { color: '#6B6B6B', formatter: (v) => formatNumber(v) },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } }
        },
        series: [
            {
                name: 'Receita', type: 'line', smooth: true, lineStyle: { width: 3, color: '#00FFB2' },
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: 'rgba(0, 255, 178, 0.4)' },
                        { offset: 1, color: 'rgba(0, 255, 178, 0.0)' }
                    ])
                },
                data: data.recData
            },
            {
                name: 'Despesa', type: 'line', smooth: true, lineStyle: { width: 3, color: '#FF4D4D' },
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: 'rgba(255, 77, 77, 0.4)' },
                        { offset: 1, color: 'rgba(255, 77, 77, 0.0)' }
                    ])
                },
                data: data.despData
            }
        ]
    };
    chartAreaInst.setOption(option);
}

// Render Line Chart (Saldo)
let chartLineInst = null;
function renderLineChart() {
    if (!chartLineInst) chartLineInst = echarts.init(document.getElementById('chart-line-saldo'));
    const filter = document.getElementById('filter-saldo').value;
    const data = getAggregatedTimeData(filter);

    const option = {
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(11, 11, 11, 0.9)',
            borderColor: 'rgba(255, 122, 0, 0.5)',
            textStyle: { color: '#fff' },
            valueFormatter: (val) => formatCurrency(val)
        },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { type: 'category', data: data.xAxis, axisLabel: { color: '#6B6B6B' } },
        yAxis: {
            type: 'value', axisLabel: { color: '#6B6B6B', formatter: (v) => formatNumber(v) },
            splitLine: { lineStyle: { color: 'rgba(255,255,255,0.05)' } }
        },
        series: [
            {
                name: 'Saldo Evolutivo', type: 'line', smooth: true, lineStyle: { width: 4, color: '#FF7A00' },
                itemStyle: { color: '#FF7A00' },
                data: data.saldoData
            }
        ]
    };
    chartLineInst.setOption(option);
}

// Render Pie Chart (Categorias)
let chartPieInst = null;
function renderPieChart() {
    if (!chartPieInst) chartPieInst = echarts.init(document.getElementById('chart-pie-cat'));

    const filter = document.getElementById('filter-pie').value;

    const catMap = {};
    finData.forEach(i => {
        if (i.type !== filter) return;
        const val = parseFloat(i.valor) || 0;
        if (!catMap[i.categoria]) catMap[i.categoria] = 0;
        catMap[i.categoria] += val;
    });

    const pieData = Object.keys(catMap).map(k => ({
        name: k,
        value: catMap[k]
    }));

    const cPalette = filter === 'Receita'
        ? ['#00FFB2', '#00C896', '#007F5F', '#005942', '#00e6a0', '#00b37c']
        : ['#FF4D4D', '#B83333', '#8C2626', '#661A1A', '#ff3333', '#e60000'];

    const option = {
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(11, 11, 11, 0.9)',
            borderColor: filter === 'Receita' ? 'rgba(0, 255, 178, 0.5)' : 'rgba(255, 77, 77, 0.5)',
            textStyle: { color: '#fff' },
            formatter: (p) => `${p.name}<br/>${formatCurrency(p.value)} (${p.percent}%)`
        },
        legend: {
            type: 'scroll',
            orient: 'vertical',
            right: 0,
            top: 20,
            bottom: 20,
            textStyle: { color: '#A0A0A0' }
        },
        series: [
            {
                name: 'Categoria', type: 'pie', radius: ['40%', '70%'],
                center: ['40%', '50%'],
                avoidLabelOverlap: false,
                itemStyle: {
                    borderRadius: 10,
                    borderColor: '#0B0B0B',
                    borderWidth: 2
                },
                label: { show: false },
                color: cPalette,
                data: pieData
            }
        ]
    };
    chartPieInst.setOption(option);
}

// Render Funnels (Subcategorias Rec/Desp)
let chartFunnelRecInst = null;
let chartFunnelDespInst = null;

function renderFunnelCharts() {
    if (!chartFunnelRecInst) chartFunnelRecInst = echarts.init(document.getElementById('chart-funnel-rec'));
    if (!chartFunnelDespInst) chartFunnelDespInst = echarts.init(document.getElementById('chart-funnel-desp'));

    const aggRec = {}, aggDesp = {};
    finData.forEach(i => {
        const val = parseFloat(i.valor) || 0;
        const target = i.type === 'Receita' ? aggRec : aggDesp;
        const det = i.detalhe || 'Outros';
        if (!target[det]) target[det] = 0;
        target[det] += val;
    });

    const buildFunnelData = (agg) => {
        return Object.keys(agg).map(k => ({ name: k, value: agg[k] }))
            .sort((a, b) => b.value - a.value).slice(0, 7);
    };

    const dRec = buildFunnelData(aggRec);
    const dDesp = buildFunnelData(aggDesp);

    const commonOption = (data, isRec) => ({
        tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(11, 11, 11, 0.9)',
            borderColor: isRec ? 'rgba(0, 255, 178, 0.5)' : 'rgba(255, 77, 77, 0.5)',
            textStyle: { color: '#fff' },
            formatter: "{b} : " + "{c}"
        },
        series: [
            {
                type: 'funnel', left: '10%', top: 20, bottom: 20, width: '80%',
                minSize: '5%', maxSize: '100%', gap: 2,
                label: { show: true, position: 'inside', fontSize: 10, color: '#fff' },
                itemStyle: { borderColor: '#111111', borderWidth: 2 },
                color: isRec ? ['#00FFB2', '#00C896', '#007F5F', '#005942'] : ['#FF4D4D', '#B83333', '#8C2626', '#661A1A'],
                data: data.map(i => ({ ...i, tooltip: { formatter: `${i.name}<br/>${formatCurrency(i.value)}` } }))
            }
        ]
    });

    chartFunnelRecInst.setOption(commonOption(dRec, true));
    chartFunnelDespInst.setOption(commonOption(dDesp, false));
}

// Render Pie Chart 2 (Categorias Extra)
let chartPieInst2 = null;
function renderPieChart2() {
    if (!chartPieInst2) chartPieInst2 = echarts.init(document.getElementById('chart-pie-cat-2'));

    const filter = document.getElementById('filter-pie-2').value;
    const catMap = {};
    finData.forEach(i => {
        if (i.type !== filter) return;
        const val = parseFloat(i.valor) || 0;
        if (!catMap[i.categoria]) catMap[i.categoria] = 0;
        catMap[i.categoria] += val;
    });

    const pieData = Object.keys(catMap).map(k => ({ name: k, value: catMap[k] }));

    const cPalette = filter === 'Receita'
        ? ['#00FFB2', '#00C896', '#007F5F', '#005942', '#00e6a0', '#00b37c']
        : ['#FF4D4D', '#B83333', '#8C2626', '#661A1A', '#ff3333', '#e60000'];

    const option = {
        tooltip: { trigger: 'item', backgroundColor: 'rgba(11, 11, 11, 0.9)', borderColor: filter === 'Receita' ? 'rgba(0, 255, 178, 0.5)' : 'rgba(255, 77, 77, 0.5)', textStyle: { color: '#fff' }, formatter: (p) => `${p.name}<br/>${formatCurrency(p.value)} (${p.percent}%)` },
        legend: { type: 'scroll', orient: 'vertical', right: 0, top: 20, bottom: 20, textStyle: { color: '#A0A0A0' } },
        series: [{ name: 'Categoria Extra', type: 'pie', radius: ['40%', '70%'], center: ['40%', '50%'], avoidLabelOverlap: false, itemStyle: { borderRadius: 10, borderColor: '#0B0B0B', borderWidth: 2 }, label: { show: false }, color: cPalette, data: pieData }]
    };
    chartPieInst2.setOption(option);
}

// Render Funnels 2
let chartFunnelRecInst2 = null;
let chartFunnelDespInst2 = null;
function renderFunnelCharts2() {
    if (!chartFunnelRecInst2) chartFunnelRecInst2 = echarts.init(document.getElementById('chart-funnel-rec-2'));
    if (!chartFunnelDespInst2) chartFunnelDespInst2 = echarts.init(document.getElementById('chart-funnel-desp-2'));

    const aggRec = {}, aggDesp = {};
    finData.forEach(i => {
        const val = parseFloat(i.valor) || 0;
        const target = i.type === 'Receita' ? aggRec : aggDesp;
        const det = i.detalhe || 'Outros';
        if (!target[det]) target[det] = 0;
        target[det] += val;
    });

    const buildFunnelData = (agg) => Object.keys(agg).map(k => ({ name: k, value: agg[k] })).sort((a, b) => b.value - a.value).slice(0, 7);
    const dRec = buildFunnelData(aggRec), dDesp = buildFunnelData(aggDesp);

    const commonOption = (data, isRec) => ({
        tooltip: { trigger: 'item', backgroundColor: 'rgba(11, 11, 11, 0.9)', borderColor: isRec ? 'rgba(0, 255, 178, 0.5)' : 'rgba(255, 77, 77, 0.5)', textStyle: { color: '#fff' }, formatter: "{b} : " + "{c}" },
        series: [{ type: 'funnel', left: '10%', top: 20, bottom: 20, width: '80%', minSize: '5%', maxSize: '100%', gap: 2, label: { show: true, position: 'inside', fontSize: 10, color: '#fff' }, itemStyle: { borderColor: '#111111', borderWidth: 2 }, color: isRec ? ['#00FFB2', '#00C896', '#007F5F', '#005942'] : ['#FF4D4D', '#B83333', '#8C2626', '#661A1A'], data: data.map(i => ({ ...i, tooltip: { formatter: `${i.name}<br/>${formatCurrency(i.value)}` } })) }]
    });

    chartFunnelRecInst2.setOption(commonOption(dRec, true));
    chartFunnelDespInst2.setOption(commonOption(dDesp, false));
}

// Init all
document.addEventListener('DOMContentLoaded', () => {
    calculateKPIs();
    renderAreaChart();
    renderLineChart();
    renderPieChart();
    renderPieChart2();
    renderFunnelCharts();
    renderFunnelCharts2();

    // Event listeners
    document.getElementById('filter-recdesp').addEventListener('change', renderAreaChart);
    document.getElementById('filter-saldo').addEventListener('change', renderLineChart);
    document.getElementById('filter-pie').addEventListener('change', renderPieChart);
    document.getElementById('filter-pie-2').addEventListener('change', renderPieChart2);

    // Responsive Charts
    window.addEventListener('resize', () => {
        chartAreaInst?.resize();
        chartLineInst?.resize();
        chartPieInst?.resize();
        chartPieInst2?.resize();
        chartFunnelRecInst?.resize();
        chartFunnelDespInst?.resize();
        chartFunnelRecInst2?.resize();
        chartFunnelDespInst2?.resize();
    });
});
