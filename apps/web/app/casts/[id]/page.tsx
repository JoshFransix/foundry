import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CastDetail } from '@/ui/CastDetail'
import { Header } from '@/ui/Header'

interface CastPageProps {
  params: Promise<{ id: string }>
}

const TOKEN_ID = /^[1-9]\d{0,17}$/

export async function generateMetadata({ params }: CastPageProps): Promise<Metadata> {
  const { id } = await params
  const title = `Cast #${id} · Foundry`
  const description = `Bronze cast #${id}, poured and stamped on Base Sepolia.`
  return { title, description, openGraph: { title, description, type: 'website' } }
}

export default async function CastPage({ params }: CastPageProps) {
  const { id } = await params
  if (!TOKEN_ID.test(id)) notFound()
  return (
    <>
      <Header />
      <CastDetail id={id} />
    </>
  )
}
