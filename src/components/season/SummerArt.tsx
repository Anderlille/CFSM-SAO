export function Island() {
  return <g>
    <path d="M0 1Q7 -4 21 -5L35 -11Q41 -10 46 -16Q60 -22 75 -15L83 -12Q99 -10 107 -5L130 1Z" fill="var(--island0)" />
    <path d="M-6 1Q22 -3 34 -8Q47 -11 61 -8Q72 -12 83 -7Q106 -5 118 0L138 2Z" fill="var(--island1)" />
    <path d="M6 1Q24 -3 49 -1L67 -3L107 1Z" fill="var(--island2)" />
    <path d="M-6 2H117" fill="none" stroke="var(--island3)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" />
  </g>;
}

export function Sail() {
  return <g>
    <path d="M-17 -3H19L13 1H-11Z" fill="var(--sail0)" />
    <path d="M0 -3V-35" fill="none" stroke="var(--sail1)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-2 -32L-2 -6H-15Q-6 -18 -2 -32" fill="var(--sail2)" />
    <path d="M2 -28Q15 -16 15 -6H2Z" fill="var(--sail3)" />
    <path d="M0 -35L-8 -33L0 -31Z" fill="var(--sail4)" />
    <path d="M-14 4H12M-5 7H5" fill="none" stroke="var(--sail5)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.54" />
  </g>;
}

export function Hut() {
  return <g>
    <ellipse cx="40" cy="44" rx="57" ry="2" fill="var(--hut0)" opacity="0.63"/>
    <path d="M1 44V33M15 44V33M54 44V33M75 44V33" fill="none" stroke="var(--hut1)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 37V17L23 2L40 18V37Z" fill="var(--hut2)" />
    <path d="M40 18L67 17V37H40Z" fill="var(--hut3)" />
    <path d="M-1 19L22 0H53L75 19H40L22 5L4 20Z" fill="var(--hut4)" />
    <path d="M22 0L44 18H75V21H40L22 5L4 21H-2Z" fill="var(--hut5)" />
    <path d="M33 3L48 15M40 3L55 15M47 3L62 15" fill="none" stroke="var(--hut6)" strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 25H21V37H14ZM25 23H33V31H25ZM45 24H53V31H45ZM56 24H62V31H56Z" fill="var(--hut7)" />
    <path d="M14 25H21V37H14ZM25 23H33V31H25ZM45 24H53V31H45ZM56 24H62V31H56Z" fill="var(--hut8)" />
    <path d="M29 23V31M25 27H33M48 24V31M59 24V31" fill="none" stroke="var(--hut9)" strokeWidth="0.75" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M0 37H80V40H0Z" fill="var(--hut10)" />
    <path d="M40 37V30H79V38M48 31V37M56 31V37M66 31V37M73 30V37" fill="none" stroke="var(--hut11)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 41H24M6 44H22" fill="none" stroke="var(--hut12)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="22" cy="15" r="2" fill="var(--hut13)"/>
  </g>;
}

export function Palm() {
  return <g>
    <path d="M-2 0Q-4 -28 -24 -49Q-3 -34 4 0Z" fill="var(--palm0)" />
    <path d="M-3 -10L1 -11M-6 -19L-2 -20M-9 -26L-6 -27M-14 -34L-11 -35" fill="none" stroke="var(--palm1)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <g transform="translate(-23 -47)" >
    <path d="M0 0Q-18 -18 -36 0L-22 -4L-25 -1L-14 -4L-17 -1Q-9 -3 0 2Q-24 -3 -27 21L-17 12L-20 17L-10 9L-10 13L0 2Q14 7 16 23Q25 9 6 1Q22 -4 33 8Q29 -8 10 -5L0 0Z" fill="var(--palm2)" />
    <path d="M-1 1Q-4 -15 -24 -14L-15 -9L-18 -9L-8 -4ZM0 0Q9 -20 26 -11L15 -7L19 -7L9 -3Z" fill="var(--palm3)" />
    <path d="M0 0Q-16 0 -12 19L-4 10L-5 14L3 1Q18 0 28 14Q25 -2 0 0" fill="var(--palm4)" /></g>
  </g>;
}
