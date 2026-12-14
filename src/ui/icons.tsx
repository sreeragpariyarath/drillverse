export function Icon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      className={"icon " + name}
      viewBox="0 0 48 48"
      fill="currentColor"
    >
      {name === "ore" ? (
        <>
          <path fill="#f58509" d="M3 19 15 5 34 9 45 25 34 40 14 43 3 34Z" />
          <path fill="#ffca10" d="m3 19 12-14 12 14-13 24Z" />
          <path fill="#fff885" d="m15 5 19 4 11 16-18-6Z" />
          <path fill="#ffaf00" d="m27 19 18 6-11 15-20 3Z" />
          <path fill="#ffe95b" d="m3 19 12-14-4 12 16 2Z" />
        </>
      ) : name === "gems" ? (
        <>
          <path
            fill="#9013ff"
            d="m17 40-8-16 5-14 5 12 7-13 13-7-1 21-14 22Z"
          />
          <path fill="#f984ff" d="M19 37 26 9 39 2 31 19Z" />
          <path fill="#ce42ff" d="M24 45 31 19 39 2 38 23ZM17 40 9 24 14 10Z" />
          <path fill="white" d="m26 9 5 10 8-17-6 19-13 16 10-17Z" />
        </>
      ) : name === "Shield" || name === "Hull" ? (
        <>
          <path d="M24 3Q15 10 5 10C5 32 10 37 24 45 38 37 43 32 43 10Q33 10 24 3Z" />
          <path fill="#10244c" d="M24 9 11 15Q11 31 24 39 37 31 37 15Z" />
          <path d="M24 13 15 17Q15 29 24 34 33 29 33 17Z" />
          <path fill="white" opacity=".6" d="M24 13 15 17Q15 29 24 34Z" />
        </>
      ) : name === "Magnet" ? (
        <g transform="rotate(43 24 24)">
          <path d="M6 16H17V27A7 7 0 0 0 31 27V16H42V27A18 18 0 0 1 6 27Z" />
          <path fill="white" d="M6 5H17V13H6ZM31 5H42V13H31Z" />
        </g>
      ) : name === "pause" ? (
        <path d="M12 9H20V39H12ZM28 9H36V39H28Z" />
      ) : name === "settings" ? (
        <path
          fillRule="evenodd"
          d="M20 3H28L30 9L35 11L40 9L45 17L40 21V27L45 31L40 39L34 37L30 39L28 45H20L18 39L13 37L8 39L3 31L8 27V21L3 17L8 9L13 11L18 9ZM24 15a9 9 0 1 0 .01 0"
        />
      ) : name === "Cooling" ? (
        <path d="M24 2 4 29H19L15 46 43 16H27L34 2Z" />
      ) : (
        <g transform="rotate(43 24 24)">
          <path d="M24 2 30 12H18ZM17 14H31L34 19H14ZM13 21H35L38 27H10ZM9 29H39V36H9ZM15 38H33V43H15Z" />
          <path fill="white" d="M21 14 26 14 20 27H15Z" />
        </g>
      )}
    </svg>
  );
}
export function Logo() {
  return (
    <div className="logo" aria-label="DRILLVERSE">
      <span>DRILL</span>
      <strong>
        <Icon name="Drill" />
        VERSE
      </strong>
    </div>
  );
}
