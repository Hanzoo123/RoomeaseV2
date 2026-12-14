(() => {
  const queue = document.getElementById('review-queue')
  const search = queue.querySelector('#queue-search')
  const filters = queue.querySelectorAll('[data-filter]')
  const reset = queue.querySelector('#queue-reset')
  const normalize = value => value.trim().toLowerCase().replace(/\s+/g, ' ')
  const rows = Array.from(queue.querySelectorAll('.queue-item'), item => ({
    item, text: normalize(item.querySelector('.queue-property').textContent)
  }))

  function show(filter) {
    const words = normalize(search.value).split(' ')
    let count = 0
    for (const { item, text } of rows) {
      const matches = filter === 'all' || filter === item.dataset.check ||
        (filter === 'late' && item.dataset.late === '1')
      item.hidden = !matches || !words.every(word => text.includes(word))
      if (!item.hidden) count++
    }
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === filter))
    queue.querySelector('#queue-count').textContent = `Showing ${count} of ${rows.length} pending`
    queue.querySelector('#queue-empty').hidden = count !== 0
    reset.hidden = filter === 'all' && !search.value
  }

  function update(filter) {
    show(filter)
    // Keep each history entry's filters private to this tab, out of shareable URLs.
    history.replaceState({ ...history.state, review: { filter, search: search.value } }, '')
  }

  function restore() {
    const { filter = 'all', search: query = '' } = history.state?.review ?? {}
    search.value = query
    show(filter)
  }

  filters.forEach(button => button.addEventListener('click', () => update(button.dataset.filter)))
  search.addEventListener('input', () => update(queue.querySelector('[aria-pressed=true]').dataset.filter))
  reset.addEventListener('click', () => {
    search.value = ''
    update('all')
    search.focus()
  })
  restore()
  queue.querySelector('.queue-tools').hidden = false
  window.addEventListener('pageshow', restore)
})()
