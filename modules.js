export const categories = [
  'Food',
  'Travel',
  'Bills',
  'Shopping',
  'Home',
  'Other',
]
export const groups = {
  Budgets: ['Budget'],
  Accounts: ['Bank balance', 'Cash balance'],
  Lending: ['Money lent', 'Principal repaid', 'Interest received'],
  Family: ['Family income', 'Family expense'],
  Digital: ['Monthly subscription', 'Annual subscription', 'Warranty'],
  Construction: ['Project budget', 'Materials', 'Labour', 'Other payment'],
  Learning: ['Study session', 'Exam', 'Security lab', 'Certification'],
  Career: ['Application', 'Interview'],
  Habits: ['Check-in'],
}
export const stages = ['Saved', 'Applied', 'Interviewing', 'Offer', 'Closed']
export const types = {
  Goal: ['Goal', 'Target date', 'Progress (%)'],
  Event: ['Event', 'Event date'],
  Liability: ['Lender or loan', 'Payment deadline', 'Outstanding balance (₹)'],
  Budget: ['Expense category', 'Budget month', 'Allocation (₹)'],
  'Bank balance': ['Bank account nickname', 'Balance date', 'Balance (₹)'],
  'Cash balance': ['Cash location nickname', 'Balance date', 'Balance (₹)'],
  'Money lent': ['Borrower and loan reference', 'Lent on', 'Principal (₹)'],
  'Principal repaid': [
    'Borrower and loan reference',
    'Payment date',
    'Principal received (₹)',
  ],
  'Interest received': [
    'Borrower and loan reference',
    'Payment date',
    'Interest received (₹)',
  ],
  'Family income': ['Income source', 'Received on', 'Income (₹)'],
  'Family expense': ['Expense', 'Paid on', 'Cost (₹)'],
  'Monthly subscription': [
    'Service',
    'First billing date',
    'Monthly price (₹)',
  ],
  'Annual subscription': ['Service', 'First billing date', 'Annual price (₹)'],
  Warranty: ['Device or product', 'Warranty expiry'],
  'Project budget': ['Project', 'Allocation date', 'Budget allocation (₹)'],
  Materials: ['Project', 'Purchase date', 'Material cost (₹)'],
  Labour: ['Project', 'Payment date', 'Labour cost (₹)'],
  'Other payment': ['Project', 'Payment date', 'Other cost (₹)'],
  'Study session': ['Subject or course', 'Study date', 'Minutes'],
  Exam: ['Subject', 'Exam date'],
  'Security lab': ['Lab or challenge', 'Practice date', 'Minutes'],
  Certification: ['Certificate', 'Award date'],
  Application: ['Company and role', 'Updated on', 'Stage'],
  Interview: ['Company and role', 'Interview date'],
  'Check-in': ['Habit', 'Completed on'],
}
export const money = (n) =>
  n == null
    ? 'Unavailable'
    : n.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
        minimumFractionDigits: 0,
      })
export const minuteKinds = ['Study session', 'Security lab']
export const appointments = ['Event', 'Exam', 'Interview', 'Warranty']
export const recorded = [
  'Bank balance',
  'Cash balance',
  'Money lent',
  'Principal repaid',
  'Interest received',
  'Check-in',
  'Study session',
  'Security lab',
  'Certification',
  'Family income',
  'Family expense',
  'Labour',
  'Materials',
  'Other payment',
]
export function validValue(r) {
  if (!Object.hasOwn(types, r.kind)) return false
  if (!types[r.kind][2]) return r.value === 0
  if (r.kind === 'Goal') return r.value <= 100
  if (r.kind === 'Application')
    return Number.isInteger(r.value) && r.value < stages.length
  if (minuteKinds.includes(r.kind))
    return Number.isInteger(r.value) && r.value > 0 && r.value <= 1440
  if (r.kind === 'Budget' && !categories.includes(r.title)) return false
  return (
    ['Liability', 'Bank balance', 'Cash balance'].includes(r.kind) ||
    r.value > 0
  )
}
export function displayValue(r) {
  if (!types[r.kind][2]) return '↗'
  if (r.kind === 'Goal') return r.value + '%'
  if (r.kind === 'Application') return stages[r.value]
  if (minuteKinds.includes(r.kind)) return r.value + ' min'
  return money(r.value)
}
export function renewal(r, today) {
  if (!r.kind.endsWith('subscription') || r.date >= today) return r.date
  const yearly = r.kind === 'Annual subscription'
  const [year, month] = today.split('-').map(Number)
  const [, start, day] = r.date.split('-').map(Number)
  const at = (offset) => {
    const date = new Date(
      Date.UTC(
        year + (yearly ? offset : 0),
        yearly ? start : month + offset,
        0,
      ),
    )
    date.setUTCDate(Math.min(day, date.getUTCDate()))
    return date.toISOString().slice(0, 10)
  }
  return at(0) >= today ? at(0) : at(1)
}
const sum = (rows, kind) =>
  rows.reduce((n, r) => n + (!kind || r.kind === kind ? r.value : 0), 0)
const norm = (s) => s.trim().toLowerCase()
export function monthlyBudget(data, month) {
  const result = new Map()
  const get = (key) => {
    if (!result.has(key)) result.set(key, { title: key, budget: 0, spent: 0 })
    return result.get(key)
  }
  for (const r of data.records || [])
    if (r.kind === 'Budget' && r.date.startsWith(month))
      get(r.title).budget += r.value
  for (const e of data.money?.entries || []) {
    if (e.type !== 'expense') continue
    const date = new Date(e.ts)
    if (
      date.getFullYear() +
        '-' +
        String(date.getMonth() + 1).padStart(2, '0') ===
      month
    )
      get(e.category || 'Other').spent += Number(e.amount)
  }
  return [...result.values()]
}
export function activity(rows, today) {
  const byHabit = new Map()
  for (const r of rows) {
    const key = norm(r.title)
    if (!byHabit.has(key)) byHabit.set(key, { title: r.title, days: new Set() })
    byHabit.get(key).days.add(r.date)
  }
  return [...byHabit.values()].map(({ title, days }) => {
    let streak = 0
    const cursor = new Date(today + 'T00:00:00Z')
    const previous = () => cursor.setUTCDate(cursor.getUTCDate() - 1)
    if (!days.has(today)) previous()
    while (days.has(cursor.toISOString().slice(0, 10))) {
      streak++
      previous()
    }
    return { title, streak, done: days.has(today) }
  })
}
export function report(group, data, today, month) {
  const all = data.records.filter((r) => groups[group].includes(r.kind))
  const rows = all.filter((r) => r.date.startsWith(month))
  const values = (k) => sum(rows, k)
  const upcoming = all.filter(
    (r) => appointments.includes(r.kind) && r.date >= today,
  )
  switch (group) {
    case 'Budgets': {
      const limits = monthlyBudget(data, month)
      const spent = limits.reduce((n, r) => n + r.spent, 0)
      return {
        metrics: [
          ['Allocated', money(values('Budget'))],
          ['Ledger expenses', money(spent)],
          ['Remaining', money(values('Budget') - spent)],
        ],
        limits,
        caption:
          'Monthly allocations add up by category. Spending includes all Money expenses, including unbudgeted categories.',
      }
    }
    case 'Accounts': {
      const latest = new Map()
      for (const r of all) {
        const key = r.kind + ':' + norm(r.title)
        if (!latest.has(key) || latest.get(key).date < r.date)
          latest.set(key, r)
      }
      const current = [...latest.values()],
        bank = sum(current, 'Bank balance'),
        cash = sum(current, 'Cash balance')
      return {
        metrics: [
          ['Bank', money(bank)],
          ['Cash', money(cash)],
          ['Reported total', money(bank + cash)],
        ],
        caption:
          'Latest balance for each nickname. Use nicknames only. These snapshots stay separate from the ledger to avoid double counting.',
        breakdown: current.map((r) => [
          r.title + ' · ' + r.date,
          money(r.value),
        ]),
      }
    }
    case 'Lending': {
      const loans = new Map()
      for (const r of all) {
        const key = norm(r.title)
        if (!loans.has(key))
          loans.set(key, { title: r.title, lent: 0, repaid: 0 })
        const item = loans.get(key)
        if (r.kind === 'Money lent') item.lent += r.value
        if (r.kind === 'Principal repaid') item.repaid += r.value
      }
      const balances = [...loans.values()]
      const due = balances.reduce(
        (n, r) => n + Math.max(0, r.lent - r.repaid),
        0,
      )
      return {
        metrics: [
          ['Lent', money(sum(all, 'Money lent'))],
          ['Outstanding', money(due)],
          ['Interest received', money(sum(all, 'Interest received'))],
        ],
        caption:
          'Use the same borrower and reference on each payment. Interest is recorded separately. These amounts do not adjust your ledger.',
        breakdown: balances.map((r) => [
          r.title,
          r.repaid > r.lent
            ? 'Review excess ' + money(r.repaid - r.lent)
            : money(r.lent - r.repaid) + ' due',
        ]),
      }
    }
    case 'Family': {
      const income = values('Family income'),
        cost = values('Family expense')
      return {
        metrics: [
          ['Income', money(income)],
          ['Expenses', money(cost)],
          ['Family balance', money(income - cost)],
        ],
        caption:
          'Family entries are separate from your personal ledger and net worth.',
      }
    }
    case 'Digital': {
      const active = all.filter((r) => r.date <= today)
      const yearly =
        sum(active, 'Annual subscription') +
        12 * sum(active, 'Monthly subscription')
      const next = all
        .filter((r) => r.kind !== 'Warranty')
        .map((r) => renewal(r, today))
        .sort()[0]
      return {
        metrics: [
          ['Monthly equivalent', money(yearly / 12)],
          ['Annual run rate', money(yearly)],
          ['Next bill', next || '—'],
        ],
        caption:
          'Forecast for subscriptions started by today. No charges are posted to Money. Delete a subscription to stop forecasts.',
      }
    }
    case 'Construction': {
      const project = new Map()
      for (const r of all) {
        const key = norm(r.title)
        if (!project.has(key))
          project.set(key, { title: r.title, budget: 0, spent: 0 })
        project.get(key)[r.kind === 'Project budget' ? 'budget' : 'spent'] +=
          r.value
      }
      const total = sum(all, 'Project budget'),
        spent = sum(all) - total
      return {
        metrics: [
          ['Allocated', money(total)],
          ['Paid', money(spent)],
          ['Remaining', money(total - spent)],
        ],
        limits: [...project.values()],
        caption:
          'All project payments through the recorded dates. Use the same project name to link payments and allocations. Personal cash flow is unchanged.',
      }
    }
    case 'Learning':
      return {
        metrics: [
          ['Study', values('Study session') + ' min'],
          ['Lab time', values('Security lab') + ' min'],
          ['Exams ahead', upcoming.length],
        ],
        caption:
          'Study and security practice totals use the selected month. Upcoming exams include all future dates.',
      }
    case 'Career': {
      const jobs = all.filter((r) => r.kind === 'Application')
      return {
        metrics: [
          [
            'Open applications',
            jobs.filter((r) => r.value > 0 && r.value < 3).length,
          ],
          ['Interviews ahead', upcoming.length],
          ['Offers', jobs.filter((r) => r.value === 3).length],
        ],
        caption:
          'Edit each application as it progresses. Log scheduled interviews separately.',
      }
    }
    case 'Habits': {
      const habits = activity(all, today)
      return {
        metrics: [
          ['Habits', habits.length],
          ['Completed today', habits.filter((h) => h.done).length],
          [
            'Best current streak',
            Math.max(0, ...habits.map((h) => h.streak)) + ' days',
          ],
        ],
        habits,
        caption:
          'Streaks count consecutive days through today or yesterday. Repeat a name to track the same habit.',
      }
    }
  }
}
