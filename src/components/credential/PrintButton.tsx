'use client'
export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="btn btn-outline btn-sm bg-base-100 gap-2 md:btn-md no-print border-2"
    >
      Get printed version
    </button>
  )
}
