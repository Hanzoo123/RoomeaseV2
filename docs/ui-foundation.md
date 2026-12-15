# RoomEase type and spacing

Use the same reading order on the public site and in both dashboards. Keep the illustrated hero as the display treatment. Use one page heading followed by section headings, then card headings. Relative units respect the reader’s font size.

| Use | CSS | Default size |
| --- | --- | --- |
| Page or welcome heading | `.ui-page-title`, `.page-head h1` | 26–40 px |
| Section, search count or home block | `--ui-section-size` | 22–32 px |
| Card heading | `.ui-card-title` | 18 px |
| Body | `--ui-body-size` | 16 px |
| Form label | `.ui-label` | 14 px, 8 px below |
| Price | `.ui-price` | 20 px, tabular figures |
| Card inset | `.ui-panel-body`, `--ui-card-padding` | 16 px, then 20 px from 768 px |

Use increments of 4 px. Leave 8 px between related controls, 16 px between groups and 24 px before a new section. Let action rows wrap and use `tw:min-w-0` for flexible text. Preserve a visible keyboard outline. The default ring and offset are both 3 px. On photo overlays use a contrasting ring.

## Heading, card and form examples

```jsx
<header className="page-head">
  <h1 className="ui-page-title">Browse rooms</h1>
</header>
<section className="ui-panel">
  <div className="ui-panel-body">
    <h2 className="ui-card-title">Garden House · Room 2</h2>
    <p><strong className="ui-price">₱3,000</strong> / month</p>
    <label className="ui-label" htmlFor="arrival">Move-in date</label>
    <input id="arrival" className="ui-field" type="date" />
  </div>
</section>
```

The numbers here are examples. Render the advertised room’s actual rent with `formatPeso`. Keep the interval separate from the number so it can wrap. Explain unknown amounts in words. Use `aria-describedby` to associate field errors with their inputs.
