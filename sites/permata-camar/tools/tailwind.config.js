module.exports = {
  content: [],
  theme: {
    extend: {
      colors: {
        maroon: { 50:'#fff1f2',100:'#ffe4e6',200:'#fecdd3',300:'#fda4af',400:'#fb7185',500:'#f43f5e',600:'#e11d48',700:'#be123c',800:'#800000',900:'#4a000a',950:'#2d0005' },
        gold:   { 50:'#fbf9f1',100:'#f5efcf',200:'#eae09e',300:'#dacb6a',400:'#c8b241',500:'#d4af37',600:'#b08d24',700:'#8c6d1a',800:'#684e13',900:'#4b380f',950:'#2d2007' },
        ivory:  { 50:'#fdfbf7',100:'#faf6ef',200:'#f1e9da' }
      },
      fontFamily: {
        sans: ['var(--font-main)'],
        serif: ['var(--font-head)'],
        body: ['var(--font-main)']
      }
    }
  }
};
