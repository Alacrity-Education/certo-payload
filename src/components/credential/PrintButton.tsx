'use client'
export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="btn btn-outline btn-sm gap-2 no-print"
    >
      🖨️ Print / Save PDF
    </button>
  )
}
