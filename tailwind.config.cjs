/**
 * N&I Transport Punta Cana — "Noah & Ian".
 *
 * A grown-up travel company rather than a cartoon: the deep navy and royal
 * blue of the logo's badge, its gold, a Caribbean teal, on warm ivory and
 * white. Hairline borders and soft, low shadows instead of thick outlines
 * and hard offsets; a refined serif for headlines and a clean sans for
 * everything you read or tap.
 *
 * The nine colour families every branch defines are all here, under the same
 * names, so the shared admin and planner code keeps resolving. Only their
 * values are this site's own.
 */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // The badge's navy: text, dark surfaces.
        ink: {
          DEFAULT: '#0B1F3A',
          soft: '#4A5A72',
          light: '#8C99AD',
        },
        // Ivory, sand and white.
        paper: {
          DEFAULT: '#F7F5F0',
          warm: '#EFEBE3',
          deep: '#DDD6C8',
          card: '#FFFFFF',
        },
        // The gold of the ampersand.
        mango: {
          light: '#F5E3AE',
          DEFAULT: '#D9A92B',
          dark: '#A87F12',
        },
        // A muted coral, for the rare warning.
        hibiscus: {
          light: '#F2C2B8',
          DEFAULT: '#C4553F',
          dark: '#9A3C2A',
        },
        // Caribbean teal.
        lagoon: {
          light: '#CBE8EA',
          DEFAULT: '#2B8A96',
          dark: '#1D6670',
        },
        // The logo's royal blue.
        sky: {
          light: '#CFDCF2',
          DEFAULT: '#1F4E9E',
          dark: '#163A78',
        },
        // Deep green — WhatsApp and confirmations.
        jungle: {
          light: '#D3EADB',
          DEFAULT: '#1F8A4C',
          dark: '#166437',
        },
        // The sunset behind the letters.
        sunset: {
          light: '#F7D6B5',
          DEFAULT: '#D9792B',
          dark: '#A9561A',
        },
        // A quiet plum.
        grape: {
          light: '#E2D7EC',
          DEFAULT: '#6B4E8C',
          dark: '#4D3568',
        },
        // Roles the admin panel is written against.
        coral: {
          deep: '#9A3C2A',
        },
        sea: {
          deep: '#1D6670',
        },
        // Night navy, for the footer and the dark bands.
        abyss: {
          DEFAULT: '#071426',
          light: '#12284A',
        },

        tropicalGreen: '#1F8A4C',
        tropicalBlue: '#1F4E9E',
        sandyBeige: '#EFEBE3',
        sunsetOrange: '#D9792B',
        oceanWave: '#2B8A96',
      },
      // `border-ink` is everywhere in the shared markup. Here it is a hairline,
      // not a painter's contour.
      borderColor: {
        ink: {
          DEFAULT: 'rgb(11 31 58 / 0.14)',
          soft: 'rgb(11 31 58 / 0.22)',
          light: 'rgb(11 31 58 / 0.08)',
        },
      },
      fontFamily: {
        heading: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
        // The hand-written notes of the old design read as small caps now.
        accent: ['Manrope', 'system-ui', 'sans-serif'],
        script: ['Manrope', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'sun-rays': 'radial-gradient(circle at 50% 50%, rgba(217,169,43,0.25) 0%, transparent 60%)',
        'sky-wash': 'linear-gradient(180deg, #163A78 0%, #1F4E9E 100%)',
        'sunset-wash': 'linear-gradient(135deg, #D9A92B 0%, #D9792B 100%)',
        'lagoon-wash': 'linear-gradient(180deg, #CBE8EA 0%, #2B8A96 100%)',
        'jungle-wash': 'linear-gradient(180deg, #D3EADB 0%, #1F8A4C 100%)',
        'paper-wash': 'linear-gradient(180deg, #F7F5F0 0%, #EFEBE3 100%)',
        'abyss-wash': 'linear-gradient(180deg, #12284A 0%, #071426 100%)',
      },
      boxShadow: {
        // Soft, low, navy-tinted. The names are the shared markup's.
        'ink-sm': '0 1px 2px rgba(11, 31, 58, 0.06), 0 2px 8px -2px rgba(11, 31, 58, 0.08)',
        'ink': '0 2px 4px rgba(11, 31, 58, 0.04), 0 10px 24px -8px rgba(11, 31, 58, 0.14)',
        'ink-lg': '0 4px 8px rgba(11, 31, 58, 0.04), 0 18px 40px -12px rgba(11, 31, 58, 0.20)',
        'ink-xl': '0 8px 16px rgba(11, 31, 58, 0.05), 0 30px 70px -20px rgba(11, 31, 58, 0.28)',
        'mango': '0 10px 24px -10px rgba(168, 127, 18, 0.55)',
        'lagoon': '0 10px 24px -10px rgba(29, 102, 112, 0.5)',
        'hibiscus': '0 10px 24px -10px rgba(154, 60, 42, 0.5)',
        'lift': '0 14px 30px -14px rgba(11, 31, 58, 0.35)',
        'glow': '0 0 0 4px rgba(217, 169, 43, 0.28)',
      },
      borderRadius: {
        'sm': '6px',
        'md': '10px',
        'lg': '14px',
        'xl': '16px',
        '2xl': '20px',
        '3xl': '24px',
        // The old hand-cut shapes, squared off.
        'blob': '20px',
        'leaf': '20px',
        'pebble': '20px',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'sway': 'sway 7s ease-in-out infinite',
        'spin-slow': 'spin 60s linear infinite',
        'bob': 'bob 4.8s ease-in-out infinite',
        'fade-in': 'fadeIn 0.7s ease-out forwards',
        'slide-up': 'slideUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'drift': 'drift 70s linear infinite',
        'flutter': 'flutter 0.22s ease-in-out infinite alternate',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        sway: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        bob: {
          '0%, 100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%': { transform: 'translateY(-8px) rotate(2deg)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        drift: {
          from: { transform: 'translate3d(0, 0, 0)' },
          to: { transform: 'translate3d(-50%, 0, 0)' },
        },
        flutter: {
          from: { transform: 'scaleY(1)' },
          to: { transform: 'scaleY(0.4)' },
        },
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
