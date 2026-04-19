import { useMemo, useState } from 'react'
import axios from 'axios'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const API_BASE_URL = 'http://localhost:8000'

const initialForm = {
  age: 30,
  monthly_income_usd: 5000,
  monthly_expenses_usd: 2500,
  loan_amount_usd: 12000,
  loan_term_months: 24,
  monthly_emi_usd: 400,
  loan_interest_rate_pct: 10,
  credit_score: 700,
}

const recommendationByLevel = {
  Low: [
    'Cut non-essential expenses by at least 10%.',
    'Build a 3-month emergency buffer before taking new debt.',
    'Shift to lower-interest debt where possible.',
  ],
  Medium: [
    'Automate 20-25% of income into recurring savings.',
    'Move part of savings into diversified SIPs.',
    'Keep debt-to-income below 30% for better stability.',
  ],
  High: [
    'Diversify into goal-based mutual fund buckets.',
    'Review insurance and tax optimization yearly.',
    'Allocate surplus for long-term wealth targets.',
  ],
}

function App() {
  const [form, setForm] = useState(initialForm)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const derivedMetrics = useMemo(() => {
    const income = Number(form.monthly_income_usd) || 0
    const expenses = Number(form.monthly_expenses_usd) || 0
    const emi = Number(form.monthly_emi_usd) || 0
    const monthlySavings = Math.max(income - expenses, 0)
    const debtToIncome = income > 0 ? emi / income : 0
    const savingsToIncome = income > 0 ? monthlySavings / income : 0

    return {
      monthlySavings,
      debtToIncome,
      savingsToIncome,
    }
  }, [form])

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: Number(value) }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await axios.post(`${API_BASE_URL}/predict`, form)
      setResult(response.data)
    } catch (requestError) {
      const fallback = 'Unable to predict right now. Please check backend is running.'
      setError(requestError?.response?.data?.detail || fallback)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  const gaugeData = [
    { name: 'Savings', value: derivedMetrics.monthlySavings },
    {
      name: 'Spent',
      value: Math.max(form.monthly_income_usd - derivedMetrics.monthlySavings, 0),
    },
  ]

  const ratioData = [
    {
      metric: 'Debt/Income',
      value: (result?.debt_to_income_ratio ?? derivedMetrics.debtToIncome) * 100,
    },
    {
      metric: 'Savings/Income',
      value: (result?.savings_to_income_ratio ?? derivedMetrics.savingsToIncome) * 100,
    },
  ]

  const level = result?.savings_level
  const insights = level ? recommendationByLevel[level] ?? [] : []

  return (
    <main className="app-shell">
      <header className="top-banner">
        <div>
          <p className="eyebrow">Finance Intelligence Dashboard</p>
          <h1>FinBot Advisor</h1>
          <p className="subtitle">
            Enter core financial values only. Ratios are auto-calculated for a cleaner and faster prediction flow.
          </p>
        </div>
        <div className="badge-card">
          <span>Model</span>
          <strong>Decision Tree</strong>
        </div>
      </header>

      <section className="dashboard-grid">
        <form className="panel form-panel" onSubmit={handleSubmit}>
          <h2>Profile & Cash Flow</h2>
          <div className="field-grid">
            <label>
              Age
              <input type="number" min="18" max="100" value={form.age} onChange={(e) => updateField('age', e.target.value)} />
            </label>
            <label>
              Credit Score
              <input
                type="number"
                min="300"
                max="900"
                value={form.credit_score}
                onChange={(e) => updateField('credit_score', e.target.value)}
              />
            </label>
            <label>
              Monthly Income (USD)
              <input
                type="number"
                min="1"
                value={form.monthly_income_usd}
                onChange={(e) => updateField('monthly_income_usd', e.target.value)}
              />
            </label>
            <label>
              Monthly Expenses (USD)
              <input
                type="number"
                min="0"
                value={form.monthly_expenses_usd}
                onChange={(e) => updateField('monthly_expenses_usd', e.target.value)}
              />
            </label>
          </div>

          <h2>Debt & Loan Snapshot</h2>
          <div className="field-grid">
            <label>
              Loan Amount (USD)
              <input
                type="number"
                min="0"
                value={form.loan_amount_usd}
                onChange={(e) => updateField('loan_amount_usd', e.target.value)}
              />
            </label>
            <label>
              Loan Term (Months)
              <input
                type="number"
                min="1"
                value={form.loan_term_months}
                onChange={(e) => updateField('loan_term_months', e.target.value)}
              />
            </label>
            <label>
              Monthly EMI (USD)
              <input
                type="number"
                min="0"
                value={form.monthly_emi_usd}
                onChange={(e) => updateField('monthly_emi_usd', e.target.value)}
              />
            </label>
            <label>
              Interest Rate (%)
              <input
                type="number"
                min="0"
                max="100"
                value={form.loan_interest_rate_pct}
                onChange={(e) => updateField('loan_interest_rate_pct', e.target.value)}
              />
            </label>
          </div>

          <button type="submit" disabled={loading}>
            {loading ? 'Running prediction...' : 'Generate Savings Forecast'}
          </button>
          {error && <p className="error-text">{error}</p>}
        </form>

        <div className="panel metrics-panel">
          <h2>Live Financial Ratios</h2>
          <div className="kpi-row">
            <article className="kpi-card">
              <span>Debt / Income</span>
              <strong>{(derivedMetrics.debtToIncome * 100).toFixed(1)}%</strong>
            </article>
            <article className="kpi-card">
              <span>Savings / Income</span>
              <strong>{(derivedMetrics.savingsToIncome * 100).toFixed(1)}%</strong>
            </article>
            <article className="kpi-card">
              <span>Monthly Savings</span>
              <strong>${derivedMetrics.monthlySavings.toFixed(0)}</strong>
            </article>
          </div>

          <div className="chart-block">
            <h3>Income Allocation</h3>
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie data={gaugeData} dataKey="value" innerRadius={55} outerRadius={85}>
                  <Cell fill="#3ddc97" />
                  <Cell fill="#2a2f42" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-block">
            <h3>Ratio Comparison (%)</h3>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={ratioData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2f3854" />
                <XAxis dataKey="metric" stroke="#8ea0ca" />
                <YAxis stroke="#8ea0ca" />
                <Tooltip />
                <Bar dataKey="value" fill="#5b8cff" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="panel output-panel">
        <h2>Prediction & Advice</h2>
        {!result && <p>Run a forecast to see predicted savings level and advisor insights.</p>}
        {result && (
          <>
            <div className="result-headline">
              <p>Predicted Savings Level</p>
              <strong>{result.savings_level}</strong>
              {result.confidence !== null && (
                <span>Confidence: {(result.confidence * 100).toFixed(1)}%</span>
              )}
            </div>
            <p className="model-recommendation">{result.recommendation}</p>
            <div className="insight-grid">
              {insights.map((item) => (
                <article key={item}>
                  <h4>Action</h4>
                  <p>{item}</p>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  )
}

export default App
