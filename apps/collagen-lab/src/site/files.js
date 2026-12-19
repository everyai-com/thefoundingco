// Browser downloads never pass through the Worker or storage.
function downloadLocal(name, data) {
  const csv = name.endsWith('.csv')
  const body = csv ? data : JSON.stringify(data, null, 2)
  const blob = new Blob([body], {type:csv ? 'text/csv;charset=utf-8' : 'application/json'})
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
