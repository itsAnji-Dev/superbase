// Device owner only. Review before running locally on the original origin.
// This snippet has no network calls, writes no storage and never infers a UID.
;(() => {
  if (
    !confirm(
      'Export unverified legacy records from this browser? Continue only if you own all of this device profile’s LifeHub records. The download is unencrypted.',
    )
  )
    return
  const keys = [
    'myhub_tasks_v1',
    'myhub_money_v1',
    'myhub_invest_earnings_v1',
    'myhub_assets_v1',
    'myhub_collections_v1',
    'myhub_portfolio_v1',
    'myhub_money',
    'money_txs',
    'transactions',
    'myhub_assets_total_inr',
    'myhub_market_pnl_inr',
    'myhub_money_balance_inr',
    'myhub_balance_inr',
  ]
  const raw = {}
  for (const key of keys) {
    const value = localStorage.getItem(key)
    if (value !== null) raw[key] = value
  }
  if (!Object.keys(raw).length)
    return alert('No legacy keys found on this origin.')
  const file = {
    version: 1,
    ownership: 'unverified',
    exportedAt: new Date().toISOString(),
    raw,
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(file)], { type: 'application/json' }),
  )
  a.download = 'lifehub-unverified-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
})()
