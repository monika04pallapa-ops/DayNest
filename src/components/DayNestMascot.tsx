type MascotKind = "cat" | "capybara";

interface MascotProps {
  kind?: MascotKind;
  className?: string;
  animated?: boolean;
  sparkles?: boolean;
}

export default function DayNestMascot({
  kind = "cat",
  className = "",
  animated = true,
  sparkles = true,
}: MascotProps) {
  return (
    <span
      className={`dn-mascot ${animated ? "dn-mascot-animated" : ""} ${className}`}
      aria-hidden="true"
    >
      {sparkles && (
        <span className="dn-mascot-sparkles">
          <span>✦</span>
          <span>✧</span>
          <span>♡</span>
        </span>
      )}

      <svg
        viewBox="0 0 120 112"
        xmlns="http://www.w3.org/2000/svg"
        className="dn-mascot-svg"
        focusable="false"
      >
        <ellipse
          cx="60"
          cy="99"
          rx="35"
          ry="6"
          fill="var(--accent, #a78bfa)"
          opacity=".12"
        />

        {kind === "cat" ? (
          <>
            <g className="dn-mascot-tail">
              <path
                d="M84 77C101 75 104 59 95 53C90 49 85 54 88 60"
                fill="none"
                stroke="#5D4230"
                strokeWidth="13"
                strokeLinecap="round"
              />
              <path
                d="M84 77C101 75 104 59 95 53C90 49 85 54 88 60"
                fill="none"
                stroke="#F4C7A1"
                strokeWidth="9"
                strokeLinecap="round"
              />
            </g>

            <path
              d="M31 39L32 22L47 32C54 29.5 62 29.5 69 32L84 22L85 39C90 48 90 65 86 75C81 85 70 89 58 89C46 89 35 85 30 75C26 65 26 48 31 39Z"
              fill="#FFF5E6"
              stroke="#5D4230"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />

            <path d="M32 23L46 32C41 36 36 40 31 41Z" fill="#F6B89E" />

            <path
              d="M84 23L70 32C75 36 80 40 85 41Z"
              fill="var(--accent, #a78bfa)"
              opacity=".55"
            />

            <path d="M35 28L43 33L36 37Z M81 28L73 33L80 37Z" fill="#F9B5C4" />

            <g className="dn-mascot-eyes">
              <ellipse cx="46" cy="50" rx="3.4" ry="4" fill="#5D4230" />
              <ellipse cx="70" cy="50" rx="3.4" ry="4" fill="#5D4230" />
              <circle cx="45" cy="49" r="1.1" fill="white" />
              <circle cx="69" cy="49" r="1.1" fill="white" />
            </g>

            <ellipse cx="38" cy="57" rx="5" ry="3.2" fill="#F9B5C4" />
            <ellipse cx="78" cy="57" rx="5" ry="3.2" fill="#F9B5C4" />

            <path d="M55 53H61L58 56Z" fill="#F08CA2" />

            <path
              d="M53.5 58Q56 61 58 57Q60 61 62.5 58"
              fill="none"
              stroke="#5D4230"
              strokeWidth="2"
              strokeLinecap="round"
            />

            <path
              d="M27 52H34M26 57H34M82 52H89M82 57H90"
              stroke="#8C6D58"
              strokeWidth="1.7"
              strokeLinecap="round"
            />

            <path
              d="M40 69Q58 78 76 69"
              fill="none"
              stroke="var(--accent, #a78bfa)"
              strokeWidth="5"
              strokeLinecap="round"
            />

            <circle
              cx="58"
              cy="75"
              r="4"
              fill="#FCD34D"
              stroke="#5D4230"
              strokeWidth="1.6"
            />

            <ellipse
              cx="47"
              cy="84"
              rx="6"
              ry="4.5"
              fill="#FFFDF9"
              stroke="#5D4230"
              strokeWidth="2.2"
            />

            <ellipse
              cx="69"
              cy="84"
              rx="6"
              ry="4.5"
              fill="#FFFDF9"
              stroke="#5D4230"
              strokeWidth="2.2"
            />
          </>
        ) : (
          <>
            <ellipse
              cx="42"
              cy="31"
              rx="7.5"
              ry="9"
              fill="#B5835A"
              stroke="#5D4230"
              strokeWidth="2.5"
            />

            <path
              d="M27 63C27 42 40 28 60 28C81 28 94 42 94 63C94 82 81 91 60 91C39 91 27 82 27 63Z"
              fill="#D4A373"
              stroke="#5D4230"
              strokeWidth="2.6"
            />

            <ellipse cx="62" cy="74" rx="22" ry="13" fill="#E9C8A6" />

            <ellipse
              cx="75"
              cy="32"
              rx="7"
              ry="8.5"
              fill="#C69363"
              stroke="#5D4230"
              strokeWidth="2.5"
            />

            <ellipse cx="75" cy="33" rx="3.3" ry="4.5" fill="#F3B8C2" />

            <g className="dn-mascot-eyes">
              <ellipse cx="43" cy="46" rx="3" ry="3.5" fill="#5D4230" />
              <ellipse cx="69" cy="46" rx="3" ry="3.5" fill="#5D4230" />
            </g>

            <ellipse
              cx="55"
              cy="57"
              rx="14"
              ry="10.5"
              fill="#E7C29E"
              stroke="#5D4230"
              strokeWidth="2.2"
            />

            <ellipse cx="55" cy="54" rx="3.4" ry="2.2" fill="#5D4230" />

            <path
              d="M55 56V59M51 60Q53 63 55 59Q57 63 59 60"
              fill="none"
              stroke="#5D4230"
              strokeWidth="2"
              strokeLinecap="round"
            />

            <ellipse cx="37" cy="55" rx="5.2" ry="3.4" fill="#F8A8B8" />
            <ellipse cx="74" cy="55" rx="5.2" ry="3.4" fill="#F8A8B8" />

            <path
              d="M39 72Q60 82 81 72"
              fill="none"
              stroke="var(--accent, #a78bfa)"
              strokeWidth="5"
              strokeLinecap="round"
            />

            <ellipse
              cx="47"
              cy="83"
              rx="5.5"
              ry="4"
              fill="#C69363"
              stroke="#5D4230"
              strokeWidth="2.2"
            />

            <ellipse
              cx="73"
              cy="83"
              rx="5.5"
              ry="4"
              fill="#C69363"
              stroke="#5D4230"
              strokeWidth="2.2"
            />

            <circle
              cx="59"
              cy="21"
              r="8.5"
              fill="#FFB347"
              stroke="#5D4230"
              strokeWidth="2.3"
            />

            <ellipse
              cx="64"
              cy="12"
              rx="4.8"
              ry="2.6"
              fill="#7EC488"
              stroke="#5D4230"
              strokeWidth="1.8"
            />
          </>
        )}
      </svg>
    </span>
  );
}
