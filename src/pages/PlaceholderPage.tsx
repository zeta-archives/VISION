type PlaceholderPageProps = {
  title: string
  route: string
}

export default function PlaceholderPage({ title, route }: PlaceholderPageProps) {
  return (
    <main>
      <h1>{title}</h1>
      <p>Route: {route}</p>
    </main>
  )
}