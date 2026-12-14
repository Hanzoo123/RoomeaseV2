    if (!document.getElementById('mail-table')) return
    const search = document.getElementById('mail-search')
    const sort = document.getElementById('mail-sort')
    const scroll = document.querySelector('.mail-scroll')
    const menu = document.getElementById('mail-export')
    const table = $('#mail-table').DataTable({
      dom: 't',
      paging: false,
      autoWidth: false,
      order: [],
      columnDefs: [
        { targets: 0, searchable: false, orderable: false },
        { targets: [1, 2, 3, 4, 5, 6], visible: false }
      ],
      language: { zeroRecords: 'No matching messages. Try another search.' },
      buttons: ['copy', 'csv', 'excel', 'pdf', 'print'].map(extend => ({
        extend,
        exportOptions: extend === 'print' ? printExportOptions : textExportOptions
      }))
    })
    table.buttons().container().find('button').removeClass('btn btn-secondary')
      .addClass('dropdown-item').appendTo(menu.querySelector('.dropdown-menu'))
    menu.hidden = sort.hidden = search.parentElement.hidden = false

    function render(oldest) {
      sort.dataset.order = oldest ? 'asc' : 'desc'
      sort.title = oldest ? 'Oldest first' : 'Newest first'
      sort.setAttribute('aria-label', sort.title + (oldest ? ', switch to newest first' : ', switch to oldest first'))
      sort.firstElementChild.className = oldest ? 'fas fa-sort-amount-up' : 'fas fa-sort-amount-down'
      table.search(search.value).order([5, sort.dataset.order]).draw()
      scroll.scrollTop = 0
      menu.querySelector('button').disabled = !table.rows({ search: 'applied' }).count()
    }

    // Carry the list position only between inbox pages in this tab.
    const key = 'roomease.inbox.return'
    let state
    try {
      state = JSON.parse(sessionStorage.getItem(key))
      sessionStorage.removeItem(key)
    } catch {}
    if (state?.url === location.href) {
      search.value = state.query
      render(state.oldest)
      scroll.scrollTop = state.top
    } else {
      const selected = scroll.querySelector('[aria-current]')
      if (selected) scroll.scrollTop = selected.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 100
    }
    search.addEventListener('input', () => render(sort.dataset.order === 'asc'))
    sort.addEventListener('click', () => render(sort.dataset.order !== 'asc'))
    document.querySelector('.mail-layout').addEventListener('click', event => {
      const link = event.target.closest('.mail-entry, .mail-back')
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return
      try {
        sessionStorage.setItem(key, JSON.stringify({
          url: link.href, query: search.value, oldest: sort.dataset.order === 'asc', top: scroll.scrollTop
        }))
      } catch {}
    })
