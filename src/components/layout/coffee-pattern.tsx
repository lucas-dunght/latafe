export function CoffeePattern() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.10]">
      <svg
        className="absolute inset-0 w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="coffee-artline"
            x="0"
            y="0"
            width="400"
            height="400"
            patternUnits="userSpaceOnUse"
          >
            {/* Coffee cup with steam */}
            <g
              transform="translate(40,30)"
              fill="none"
              stroke="#92400E"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Cup body */}
              <path d="M0,20 L0,50 Q0,65 15,65 L45,65 Q60,65 60,50 L60,20 Z" />
              {/* Cup handle */}
              <path d="M60,28 Q78,28 78,43 Q78,58 60,58" />
              {/* Saucer */}
              <ellipse cx="30" cy="70" rx="38" ry="6" />
              {/* Steam lines */}
              <path d="M18,15 Q18,5 22,0 Q26,-5 22,-12" />
              <path d="M30,12 Q30,2 34,-5 Q38,-12 34,-20" />
              <path d="M42,15 Q42,5 38,0 Q34,-5 38,-12" />
              {/* Latte art in cup */}
              <path d="M20,35 Q30,28 40,35" />
              <path d="M25,42 Q30,38 35,42" />
            </g>

            {/* Coffee beans cluster */}
            <g
              transform="translate(250,60)"
              fill="none"
              stroke="#92400E"
              strokeWidth="1.3"
              strokeLinecap="round"
            >
              {/* Bean 1 */}
              <ellipse cx="0" cy="0" rx="10" ry="14" transform="rotate(-20)" />
              <path d="M-2,-12 Q2,-2 -2,12" transform="rotate(-20)" />
              {/* Bean 2 */}
              <ellipse cx="22" cy="5" rx="9" ry="13" transform="rotate(15,22,5)" />
              <path d="M20,-7 Q24,3 20,17" transform="rotate(15,22,5)" />
              {/* Bean 3 */}
              <ellipse cx="8" cy="28" rx="9" ry="12" transform="rotate(-5,8,28)" />
              <path d="M6,17 Q10,26 6,39" transform="rotate(-5,8,28)" />
            </g>

            {/* Smoke swirl - large decorative */}
            <g
              transform="translate(160,200)"
              fill="none"
              stroke="#92400E"
              strokeWidth="1.2"
              strokeLinecap="round"
            >
              <path d="M0,0 Q-15,-30 5,-50 Q25,-70 10,-95 Q-5,-120 15,-140" />
              <path d="M8,5 Q-8,-25 12,-48 Q32,-70 18,-92 Q4,-115 22,-135" />
            </g>

            {/* Pour over / drip */}
            <g
              transform="translate(310,230)"
              fill="none"
              stroke="#92400E"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* V60 cone */}
              <path d="M-25,0 L0,40 L25,0" />
              <path d="M-20,5 L20,5" />
              {/* Filter lines */}
              <path d="M-12,12 L0,32" />
              <path d="M12,12 L0,32" />
              {/* Drip */}
              <path d="M0,42 L0,55" />
              <circle cx="0" cy="58" r="2" />
              {/* Stand */}
              <path d="M-18,-5 L18,-5" />
              <path d="M-15,-5 L-15,-20" />
              <path d="M15,-5 L15,-20" />
              <path d="M-20,-20 L20,-20" />
            </g>

            {/* Leaf / latte art motif */}
            <g
              transform="translate(60,260)"
              fill="none"
              stroke="#92400E"
              strokeWidth="1.3"
              strokeLinecap="round"
            >
              {/* Stem */}
              <path d="M25,50 Q25,25 25,0" />
              {/* Left leaves */}
              <path d="M25,10 Q10,5 5,15 Q0,25 25,20" />
              <path d="M25,25 Q8,22 3,32 Q-2,42 25,35" />
              <path d="M25,38 Q12,37 8,45 Q4,53 25,48" />
              {/* Right leaves */}
              <path d="M25,10 Q40,5 45,15 Q50,25 25,20" />
              <path d="M25,25 Q42,22 47,32 Q52,42 25,35" />
              <path d="M25,38 Q38,37 42,45 Q46,53 25,48" />
            </g>

            {/* Espresso machine portafilter */}
            <g
              transform="translate(220,330)"
              fill="none"
              stroke="#92400E"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Handle */}
              <path d="M-30,0 L-15,0" />
              {/* Filter basket */}
              <path d="M-15,-12 L-15,12 Q-15,18 0,20 L30,20 Q45,18 45,12 L45,-12 Q45,-18 30,-20 L0,-20 Q-15,-18 -15,-12 Z" />
              {/* Spout */}
              <path d="M10,20 L10,30" />
              <path d="M20,20 L20,30" />
              {/* Drips */}
              <path d="M10,32 Q10,38 12,40" />
              <path d="M20,32 Q20,38 18,40" />
            </g>

            {/* Small coffee ring stain */}
            <g
              transform="translate(350,120)"
              fill="none"
              stroke="#92400E"
              strokeWidth="1"
            >
              <circle cx="0" cy="0" r="22" opacity="0.5" />
              <circle cx="0" cy="0" r="20" opacity="0.3" />
            </g>

            {/* Scattered small beans */}
            <g fill="none" stroke="#92400E" strokeWidth="1" strokeLinecap="round">
              <ellipse cx="180" cy="100" rx="6" ry="9" transform="rotate(30,180,100)" />
              <path d="M178,92 Q181,99 178,108" transform="rotate(30,180,100)" />

              <ellipse cx="130" cy="360" rx="6" ry="9" transform="rotate(-15,130,360)" />
              <path d="M128,352 Q131,359 128,368" transform="rotate(-15,130,360)" />

              <ellipse cx="370" cy="290" rx="5" ry="8" transform="rotate(45,370,290)" />
              <path d="M368,283 Q371,289 368,297" transform="rotate(45,370,290)" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#coffee-artline)" />
      </svg>
    </div>
  );
}
