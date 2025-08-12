import React, { useEffect, useState } from 'react';
import ReactECharts from 'echarts-for-react';

export default function CurrencyConverterWithChart() {
  const [amount, setAmount] = useState(1);
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState('EUR');
  const [start, setStart] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  });
  const [end, setEnd] = useState(() => new Date().toISOString().slice(0, 10));

  const [ratesSeries, setRatesSeries] = useState(null);
  const [converted, setConverted] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const currencies = [
    'USD','EUR','GBP','JPY','AUD','CAD','CHF','CNY','SEK','NZD','MXN'
  ];

  useEffect(() => {
    fetchConversion();
  }, [amount, from, to]);

  async function fetchConversion() {
    setError(null);
    try {
      const url = `https://api.frankfurter.dev/v1/latest?amount=${encodeURIComponent(amount)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Error fetching latest rate');
      const data = await res.json();
      setConverted(data.rates?.[to]);
    } catch (err) {
      setError(err.message);
    }
  }

  async function fetchTimeSeries() {
    setError(null);
    setLoading(true);
    setRatesSeries(null);
    try {
      const url = `https://api.frankfurter.dev/v1/${start}..${end}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      const res = await fetch(url);
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`API error: ${res.status} ${text}`);
      }
      const data = await res.json();
      const dates = Object.keys(data.rates).sort();
      const values = dates.map(d => data.rates[d]?.[to] ?? null);
      setRatesSeries({ dates, values });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const chartOptions = ratesSeries ? {
    title: { text: `${from} → ${to}`, left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: ratesSeries.dates },
    yAxis: { type: 'value' },
    series: [{
      data: ratesSeries.values,
      type: 'line',
      smooth: true
    }]
  } : null;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '1rem' }}>
      <h1>Convertidor de divisas + Gráfica histórica (ECharts)</h1>

      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <label>Cantidad</label><br />
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} />
        </div>

        <div>
          <label>De</label><br />
          <select value={from} onChange={e => setFrom(e.target.value)}>
            {currencies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label>A</label><br />
          <select value={to} onChange={e => setTo(e.target.value)}>
            {currencies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <p>Resultado: <strong>{converted !== null ? `${converted} ${to}` : '—'}</strong></p>
      {error && <p style={{ color: 'red' }}>{error}</p>}

      <div>
        <h2>Selecciona rango de fechas para la serie histórica</h2>
        <label>Inicio</label>
        <input type="date" value={start} onChange={e => setStart(e.target.value)} />
        <label>Fin</label>
        <input type="date" value={end} onChange={e => setEnd(e.target.value)} />
        <button onClick={fetchTimeSeries} disabled={loading}>
          {loading ? 'Cargando...' : 'Mostrar gráfica'}
        </button>
      </div>

      {ratesSeries && chartOptions ? (
        <ReactECharts option={chartOptions} style={{ height: '400px', width: '100%' }} />
      ) : (
        <p>No hay datos de la serie. Selecciona un rango y haz clic en "Mostrar gráfica".</p>
      )}
    </div>
  );
}
