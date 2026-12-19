import { Experience } from '@/ui/Experience'
import { Header } from '@/ui/Header'
import { Loader } from '@/ui/Loader'
import { SmoothScroll } from '@/ui/SmoothScroll'
import { Story } from '@/ui/Story'

export default function Home() {
  return (
    <>
      <Experience />
      <Header />
      <Story />
      <Loader />
      <SmoothScroll />
    </>
  )
}
