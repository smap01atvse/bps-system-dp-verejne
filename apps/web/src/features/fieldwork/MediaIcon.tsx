export function MediaIcon({ name }: { name: "camera" | "folder" | "photo" }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "camera" ? (
        <>
          <path d="M4 9h7l2-4h6l2 4h7v18H4z" />
          <circle cx="16" cy="18" r="6" />
          <path d="M24 12h1" />
        </>
      ) : name === "folder" ? (
        <path d="M3 8h10l3 4h13v15H3zM3 8V5h10l3 3h10v4" />
      ) : (
        <>
          <rect x="3" y="4" width="26" height="24" rx="2" />
          <circle cx="11" cy="12" r="3" />
          <path d="m4 26 9-9 5 5 5-7 6 8" />
        </>
      )}
    </svg>
  );
}
