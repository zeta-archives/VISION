import { Outlet } from 'react-router-dom'
import { AmbientGlows } from './AmbientGlows'
import { Sidebar } from './Sidebar'

export function AppShell() {
  return (
    <div className="relative min-h-dvh">
      <AmbientGlows />
      <Sidebar />
      <main className="relative z-10 min-h-dvh pb-24 lg:pl-[240px] lg:pb-10">
        <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-6 p-4 sm:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
