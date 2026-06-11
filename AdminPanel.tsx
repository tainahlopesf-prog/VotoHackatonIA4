@import url('https://fonts.googleapis.com/css2?family=Anton&family=Ubuntu:ital,wght@0,300;0,400;0,500;0,700;1,300;1,400&family=JetBrains+Mono:wght@300;400;500;700&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Ubuntu", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Anton", Impact, 'Arial Black', sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  --color-navy: #050B2E;
  --color-orange: #D46900;
  --color-brand-purple: #6A38B3;
  --color-brand-white: #FFFFFF;
  --color-brand-grey: #E0E0E0;
}

body {
  font-family: var(--font-sans);
  background-color: var(--color-navy);
  color: var(--color-brand-white);
  overflow-x: hidden;
  margin: 0;
  padding: 0;
  position: relative;
  min-height: 100vh;
}

/* Editorial aesthetic background glowing orbs */
body::before {
  content: '';
  position: absolute;
  top: -100px;
  left: -100px;
  width: 400px;
  height: 400px;
  background: var(--color-brand-purple);
  filter: blur(100px);
  opacity: 0.4;
  z-index: 0;
  border-radius: 50%;
  pointer-events: none;
}

body::after {
  content: '';
  position: absolute;
  bottom: -100px;
  right: -100px;
  width: 400px;
  height: 400px;
  background: var(--color-orange);
  filter: blur(100px);
  opacity: 0.3;
  z-index: 0;
  border-radius: 50%;
  pointer-events: none;
}

/* Custom scrollbar matching V360 theme */
::-webkit-scrollbar {
  width: 8px;
}
::-webkit-scrollbar-track {
  background: #050B2E;
}
::-webkit-scrollbar-thumb {
  background: #6A38B3;
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: #D46900;
}

/* Soft pulse neon background glow styles */
.neon-glow-purple {
  box-shadow: 0 0 40px rgba(106, 56, 179, 0.4);
}
.neon-glow-orange {
  box-shadow: 0 0 40px rgba(212, 105, 0, 0.4);
}

/* Base custom font style for displays */
.font-display {
  font-family: var(--font-display);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* Editorial Aesthetic layout patterns & interactive active state */
.vote-card {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 15px;
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease, background 0.3s ease;
}

.vote-card.active {
  border: 2px solid var(--color-brand-purple);
  background: rgba(106, 56, 179, 0.12);
  box-shadow: 0 0 30px rgba(106, 56, 179, 0.25);
}

/* PopIn stamp animation for live vote badges */
@keyframes popIn {
  from {
    transform: scale(0) rotate(-20deg);
    opacity: 0;
  }
  to {
    transform: scale(1) rotate(var(--rotate-degree, 0deg));
    opacity: 1;
  }
}

.avatar-stamp {
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
  animation: popIn 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
}

/* Elegant button pill styling from design guidelines */
.btn-pill {
  background: var(--color-orange);
  color: var(--color-brand-white);
  border: none;
  border-radius: 25px;
  cursor: pointer;
  text-transform: uppercase;
  box-shadow: 0 0 20px rgba(212, 105, 0, 0.4);
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.btn-pill:hover {
  transform: scale(1.03);
  box-shadow: 0 0 30px rgba(212, 105, 0, 0.6);
}

