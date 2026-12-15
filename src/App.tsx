import { useEffect, useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { parseCsv } from "./csv"

type Member = {
  member_id: string
  full_name: string
  city: string
  tier: string
  days_to_anniversary: number
  qualifying_spend_12m: number
  retain_floor: number
  points_expiring_30d: number
  days_since_purchase: number
  drop_risk: string
  expire_risk: string
  action: string
}

const inr = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value)

export default function App() {
  const [rows, setRows] = useState<Member[]>([])
  const [tier, setTier] = useState("All")
  const [city, setCity] = useState("All")
  const [risk, setRisk] = useState("Needs a call")
  const [query, setQuery] = useState("")
  const [pick, setPick] = useState<string>("")
  const [sortKey, setSortKey] = useState<keyof Member>("qualifying_spend_12m")
  const [sortDir, setSortDir] = useState<-1 | 1>(-1)

  useEffect(() => {
    fetch("/members.csv")
      .then((response) => response.text())
      .then((text) => {
        const [head, ...body] = parseCsv(text)
        const index = Object.fromEntries(head.map((name, place) => [name, place]))
        setRows(body.map((cols) => ({
          member_id: cols[index.member_id],
          full_name: cols[index.full_name],
          city: cols[index.city],
          tier: cols[index.tier],
          days_to_anniversary: Number(cols[index.days_to_anniversary]),
          qualifying_spend_12m: Number(cols[index.qualifying_spend_12m]),
          retain_floor: Number(cols[index.retain_floor]),
          points_expiring_30d: Number(cols[index.points_expiring_30d]),
          days_since_purchase: Number(cols[index.days_since_purchase]),
          drop_risk: cols[index.drop_risk],
          expire_risk: cols[index.expire_risk],
          action: cols[index.action],
        })))
      })
  }, [])

  const cities = useMemo(() => ["All", ...Array.from(new Set(rows.map((row) => row.city))).sort()], [rows])
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter((row) => {
      if (tier !== "All" && row.tier !== tier) return false
      if (city !== "All" && row.city !== city) return false
      if (risk === "Tier drop" && row.drop_risk !== "Yes") return false
      if (risk === "Points expiry" && row.expire_risk !== "Yes") return false
      if (risk === "Both" && !(row.drop_risk === "Yes" && row.expire_risk === "Yes")) return false
      if (risk === "Needs a call" && row.action === "No action") return false
      if (needle && !`${row.full_name} ${row.member_id}`.toLowerCase().includes(needle)) return false
      return true
    }).sort((a, b) => {
      const rank = (row: Member) => (row.drop_risk === "Yes" ? 0 : 2) + (row.expire_risk === "Yes" ? 0 : 1)
      const byRisk = rank(a) - rank(b)
      if (byRisk !== 0) return byRisk
      const left = a[sortKey]
      const right = b[sortKey]
      if (left < right) return -1 * sortDir
      if (left > right) return 1 * sortDir
      return 0
    })
  }, [rows, tier, city, risk, query, sortKey, sortDir])

  const drop = rows.filter((row) => row.drop_risk === "Yes")
  const expire = rows.filter((row) => row.expire_risk === "Yes")
  const both = drop.filter((row) => row.expire_risk === "Yes")
  const tiers = ["Silver", "Gold", "Platinum"].map((name) => ({
    name,
    count: drop.filter((row) => row.tier === name).length,
  }))
  const cityChart = cities.filter((name) => name !== "All").map((name) => ({
    city: name,
    Drop: drop.filter((row) => row.city === name).length,
    Reminder: expire.filter((row) => row.city === name).length,
  }))
  const pie = [
    { name: "Tier call only", value: drop.filter((row) => row.expire_risk !== "Yes").length },
    { name: "Reminder only", value: expire.filter((row) => row.drop_risk !== "Yes").length },
    { name: "Both", value: both.length },
  ]
  const chosen = rows.find((row) => row.member_id === pick) ?? filtered[0]

  function sortBy(key: keyof Member) {
    setSortDir(sortKey === key ? (sortDir === 1 ? -1 : 1) : -1)
    setSortKey(key)
  }

  return (
    <main className="app">
      <p className="eyebrow">Northline Circle · 31 March 2026</p>
      <h1>Who loses a tier in the next 30 days</h1>
      <p className="lede">
        Fictional specialty retailer, 2,400 members. A tier stays only if trailing 12-month spend clears the floor: Silver ₹25,000, Gold ₹75,000, Platinum ₹2,00,000. The same rules are formulas in the workbook.
      </p>
      <a className="excel" href="/Northline-Circle-Tier-Watch.xlsx">
        <strong>Download Excel</strong>
        <span>Northline-Circle-Tier-Watch.xlsx · formulas on the Dashboard sheet</span>
      </a>
      <section className="kpis">
        <article className="card"><span>About to drop</span><strong>{drop.length}</strong></article>
        <article className="card"><span>Spend in that group</span><strong>{inr(drop.reduce((sum, row) => sum + row.qualifying_spend_12m, 0))}</strong></article>
        <article className="card"><span>Redeem reminders</span><strong>{expire.length}</strong></article>
        <article className="card"><span>On both lists</span><strong>{both.length}</strong></article>
      </section>
      <section className="charts">
        <div className="panel">
          <h2>Members about to drop, by city</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityChart}>
                <CartesianGrid stroke="#efe8dc" vertical={false} />
                <XAxis dataKey="city" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Drop" fill="#1f4d3a" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Reminder" fill="#c4a574" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel">
          <h2>What to do with them</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius={58} outerRadius={90} paddingAngle={3}>
                  {pie.map((entry) => (
                    <Cell key={entry.name} fill={entry.name === "Both" ? "#9a3412" : entry.name.startsWith("Tier") ? "#1f4d3a" : "#8a6a32"} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
      <section className="charts">
        <div className="panel">
          <h2>Drop risk by tier</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tiers.map((item) => ({ tier: item.name, members: item.count }))}>
                <CartesianGrid stroke="#efe8dc" vertical={false} />
                <XAxis dataKey="tier" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="members" radius={[8, 8, 0, 0]}>
                  {tiers.map((item) => (
                    <Cell key={item.name} fill={item.name === "Gold" ? "#8a6a32" : "#1f4d3a"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel call">
          <h2>The rule</h2>
          <p>Send a redeem reminder when points expiring in 30 days are 500 or more and the last purchase was 45 or more days ago.</p>
          <p>Call Gold and Platinum members inside the anniversary window. Say the rupee gap, not a generic offer.</p>
        </div>
      </section>
      <div className="filters">
        <select value={tier} onChange={(event) => setTier(event.target.value)} aria-label="Tier">
          {["All", "Silver", "Gold", "Platinum"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={city} onChange={(event) => setCity(event.target.value)} aria-label="City">
          {cities.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={risk} onChange={(event) => setRisk(event.target.value)} aria-label="Risk">
          {["Needs a call", "Tier drop", "Points expiry", "Both", "All"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <input type="search" placeholder="Search member" value={query} onChange={(event) => setQuery(event.target.value)} />
        <span className="quiet">{filtered.length} shown</span>
      </div>
      <div className="layout">
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Member</th>
                <th><button onClick={() => sortBy("tier")}>Tier</button></th>
                <th><button onClick={() => sortBy("days_to_anniversary")}>Days</button></th>
                <th><button onClick={() => sortBy("qualifying_spend_12m")}>Spend</button></th>
                <th>Gap</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.member_id} className={chosen?.member_id === row.member_id ? "pick" : ""} onClick={() => setPick(row.member_id)}>
                  <td>{row.full_name}<div className="quiet">{row.member_id} · {row.city}</div></td>
                  <td>{row.tier}</td>
                  <td>{row.days_to_anniversary}</td>
                  <td>{inr(row.qualifying_spend_12m)}</td>
                  <td>{row.retain_floor > row.qualifying_spend_12m ? inr(row.retain_floor - row.qualifying_spend_12m) : "Above floor"}</td>
                  <td>{row.action === "No action" ? <span className="quiet">Clear</span> : <span className="tag">{row.action}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {chosen && (
          <aside className="panel">
            <h2>{chosen.full_name}</h2>
            <p>{chosen.tier} review in {chosen.days_to_anniversary} days. Spend {inr(chosen.qualifying_spend_12m)} against a floor of {inr(chosen.retain_floor)}.</p>
            <p>{chosen.points_expiring_30d.toLocaleString("en-IN")} points expire within 30 days. Last purchase was {chosen.days_since_purchase} days ago.</p>
            <p><strong>{chosen.action}</strong></p>
            <p className="quiet">Put the anniversary, the rupee gap, and points expiring on the CRM member record. The reminder should fire from those fields.</p>
          </aside>
        )}
      </div>
    </main>
  )
}
