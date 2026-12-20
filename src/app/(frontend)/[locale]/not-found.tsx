import Link from 'next/link'
import React from 'react'

import { Button } from '@/components/ui/button'

// not-found pages don't receive the URL's language, so this one speaks all three.
export default function NotFound() {
  return (
    <div className="container py-28">
      <h1 className="text-5xl font-bold">404</h1>
      <ul className="mt-4 space-y-1 text-muted-foreground">
        <li lang="hr">Stranica nije pronađena.</li>
        <li lang="en">This page could not be found.</li>
        <li lang="de">Diese Seite wurde nicht gefunden.</li>
      </ul>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/hr/properties" lang="hr">
            Nekretnine
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/en/properties" lang="en">
            Properties
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/de/properties" lang="de">
            Immobilien
          </Link>
        </Button>
      </div>
    </div>
  )
}
