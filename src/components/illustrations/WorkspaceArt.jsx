// A line drawing for the navigation panel, inspired by the carved timber balconies of Leyte.
export function Veranda() {
  return (
    <svg
      className="sidebar-etch"
      aria-hidden="true"
      viewBox="0 0 250 206"
      fill="none"
      stroke="currentColor"
      strokeWidth=".8"
    >
      <circle cx="135" cy="82" r="53" strokeDasharray="1 2" />
      <circle cx="135" cy="82" r="47" />
      <path d="M0 170Q52 164 125 170T250 168M0 177H250M32 185H207M58 191H187M90 197H145M59 171V97H211V171M42 100L88 64H185L228 100ZM66 97L134 47L197 97M68 100L134 52L196 100M82 100L134 60L185 100M54 136H218V140H54ZM56 106H215M53 165H221V170H53Z" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} transform={'translate(' + (62 + 25 * i) + ',0)'}>
          <path d="M0 166V101H4V166M6 136V120A8 8 0 0 1 22 120V136M14 112V136M6 122H22M6 165V146H22V165M14 146V165M7 126H22" />
          {[8, 12, 16, 20].map((x) => (
            <path key={x} d={'M' + x + ' 128V136'} />
          ))}
        </g>
      ))}
      <path d="M119 99V88A14 14 0 1 1 147 88V99M133 74V100M119 89H147M39 172Q28 123 44 56M43 172Q31 123 44 56M224 169Q241 136 227 100M221 169Q236 136 227 100" />
      {[
        [44, 56, 1],
        [226, 101, 0.62],
      ].map(([x, y, s]) => (
        <g key={x} transform={'translate(' + x + ',' + y + ') scale(' + s + ')'}>
          {[-110, -66, -28, 13, 43, 88, 124].map((a, i) => (
            <g key={a} transform={'rotate(' + a + ') scale(' + (1 - 0.08 * (i % 3)) + ')'}>
              <path d="M0 0Q20 -28 50 3Q21 -17 0 0M3 -2Q29 -19 50 3" />
              {[8, 14, 21, 27, 32, 37].map((t) => (
                <path key={t} d={'M' + t + ' -9l-2 6'} />
              ))}
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}
