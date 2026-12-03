import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import AppFrame from '../components/layout/AppFrame'
import AccountCard from '../components/account/AccountCard'

export default function AccountPage() {
  return (
    <AppFrame>
      <Link to="/catalog" className="mb-7 inline-flex items-center gap-2 text-sm text-brand">
        <ArrowLeft className="size-4" />К каталогу
      </Link>
      <AccountCard />
    </AppFrame>
  )
}
