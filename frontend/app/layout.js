import './globals.css';
import Nav from './Nav';

export const metadata = { title: 'Haat: buy, bid and chat', description: 'A local marketplace with live bidding.' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
