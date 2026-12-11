import { Menu } from 'lucide-react'
import { useState } from 'react'
import { ThemeSwitch } from '@/components/theme-switch'

interface HeadingProps {
  title?: string
  tinyChildren?: React.ReactNode
  editMode: boolean
  serviceAvailable: boolean
  onSettings: () => void
  onEditMode: () => void
}

export function Heading(props: HeadingProps) {
  const { title, tinyChildren, editMode, serviceAvailable, onSettings, onEditMode } = props
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className='fixed top-0 left-0 right-0 z-20'>
      <div className='relative'>
        {tinyChildren && (
          <div className="absolute flex flex-row gap-1 justify-end items-center p-2 px-3 rounded-2xl bg-background/50
        text-foreground/30 top-1 right-13 w-fit text-xxs md:text-xs">
            {tinyChildren}
          </div>
        )}
        <header className="flex items-center justify-between p-2">
          <div className="relative">
            <button
              type="button"
              aria-label={serviceAvailable ? "Open menu" : "Open settings"}
              aria-expanded={serviceAvailable ? menuOpen : undefined}
              onClick={() => {
                if (serviceAvailable) {
                  setMenuOpen((open) => !open)
                } else {
                  setMenuOpen(false)
                  onSettings()
                }
              }}
              className="p-2 bg-background/50 hover:bg-accent cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Menu className="h-4 w-4" />
            </button>
            {menuOpen && serviceAvailable && (
              <div className="absolute left-0 top-full mt-1 flex min-w-36 flex-col rounded-xl border bg-popover p-1 shadow-lg">
                <button
                  type="button"
                  className="rounded-lg px-3 py-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={() => {
                    setMenuOpen(false)
                    onSettings()
                  }}
                >
                  Settings
                </button>
                <button
                  type="button"
                  className="rounded-lg px-3 py-2 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={() => {
                    setMenuOpen(false)
                    onEditMode()
                  }}
                >
                  {editMode ? "Done editing" : "Edit"}
                </button>
              </div>
            )}
          </div>
          {title && (<div className="font-black tracking-tighter">{title}</div>)}
          <div className="bg-background/50 rounded-full pl-1">
          <ThemeSwitch className="mr-2" />
          </div>
        </header>
      </div>
    </div>
  )
}
