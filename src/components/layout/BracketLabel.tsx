/** Label text with the `[ … ]` ornament, which designs other than Terminal hide. */
export function BracketLabel({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="label-bracket">[ </span>
      {children}
      <span className="label-bracket"> ]</span>
    </>
  )
}
