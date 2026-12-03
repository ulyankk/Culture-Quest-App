import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import AppFrame from '../components/layout/AppFrame'

export default function NotFoundPage() {
  return (
    <AppFrame>
      <h1 className="text-3xl font-semibold text-ink">Такой страницы нет</h1>
      <Link to="/catalog" className="button-primary mt-6 w-fit">К каталогу<ArrowRight className="size-4" /></Link>
    </AppFrame>
  )
}
