import './globals.css'

export const metadata = {
  title: 'Kerala PSC Excise Inspector Quiz App',
  description: 'Practice app for Kerala PSC Excise Inspector examination',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}