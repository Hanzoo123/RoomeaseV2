import './account.css'

export default function AccountHeading({ icon: Icon, children }) {
  return (
    <h2 className="account-heading">
      <Icon size={20} strokeWidth={1.65} aria-hidden="true" />
      {children}
    </h2>
  )
}
