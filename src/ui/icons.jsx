const Icon = ({ children }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
export const ChevronUp = () => <Icon><path d="M5 15l7-7 7 7" /></Icon>
export const ChevronDown = () => <Icon><path d="M5 9l7 7 7-7" /></Icon>
export const Dots = () => <Icon><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="4.5" /></Icon>
