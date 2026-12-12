/** The DOM wordmark: NUVE with the accent as a falling drop (as in the WebGL type). */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark d ${className}`} aria-hidden="true">
      NUV<span className="acc">E</span>
    </span>
  );
}
