// Flat illustration of the rover for 2D screens (title screen, loading). The 3D rover lives in player/.
const RoverArt = ({ className }: { className?: string }) => (
  <svg viewBox="500 380 170 160" className={className} aria-hidden="true">
    <ellipse cx="588" cy="490" rx="62" ry="26" fill="#1B1F33" opacity="0.3" />
    <polygon points="530.8,469 592.4,499.8 592.4,461.4 530.8,430.6" fill="#E5732A" />
    <polygon points="645.2,473.4 592.4,499.8 592.4,461.4 645.2,435" fill="#CC6420" />
    <polygon points="583.6,404.2 645.2,435 592.4,461.4 530.8,430.6" fill="#FFA766" />
    <polygon points="636.4,470.6 601.2,488.2 601.2,464.2 636.4,446.6" fill="#1B1F33" />
    <ellipse cx="626" cy="462" rx="3.5" ry="5" fill="#7FF3D4" />
    <ellipse cx="611" cy="469.5" rx="3.5" ry="5" fill="#7FF3D4" />
    <path d="M611 479 Q620 480 628 472" fill="none" stroke="#7FF3D4" strokeWidth="2" strokeLinecap="round" />
    <ellipse cx="640.8" cy="482.8" rx="10" ry="13" fill="#1B1F33" />
    <ellipse cx="596.8" cy="504.8" rx="10" ry="13" fill="#1B1F33" />
    <ellipse cx="541" cy="481" rx="10" ry="13" fill="#1B1F33" />
    <line x1="588" y1="432" x2="588" y2="406" stroke="#1B1F33" strokeWidth="4" strokeLinecap="round" />
    <circle cx="588" cy="402" r="7" fill="#7FF3D4" stroke="#1B1F33" strokeWidth="3" />
  </svg>
);

export default RoverArt;
